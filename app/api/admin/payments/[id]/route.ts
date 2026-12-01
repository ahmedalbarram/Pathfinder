import { z } from "zod";
import { getAdminSession } from "@/lib/admin";
import { firstIssue, json, readJson } from "@/lib/api";
import { prisma } from "@/lib/db";

export const runtime = "nodejs";

const actionSchema = z.object({
  action: z.enum(["approve", "reject"]),
  adminNote: z.string().trim().max(500).optional(),
});

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const admin = await getAdminSession();
  if (!admin?.user?.id) return json({ message: "Admin access required." }, 403);

  const parsed = actionSchema.safeParse(await readJson(req));
  if (!parsed.success) return json(firstIssue(parsed.error), 400);

  const payment = await prisma.paymentRequest.findUnique({ where: { id: params.id } });
  if (!payment) return json({ message: "Payment request not found." }, 404);
  if (payment.status !== "pending") return json({ message: "This payment request was already reviewed." }, 409);

  const now = new Date();
  const { action, adminNote } = parsed.data;

  if (action === "reject") {
    await prisma.paymentRequest.update({
      where: { id: payment.id },
      data: { status: "rejected", adminNote: adminNote || null, reviewedById: admin.user.id, reviewedAt: now },
    });
    return json({ ok: true, status: "rejected" });
  }

  const days = payment.billingCycle === "quarterly" ? 90 : payment.billingCycle === "six_months" ? 180 : 30;
  const durationMs = days * 86_400_000;

  await prisma.$transaction(async (tx) => {
    const existingSub = await tx.subscription.findUnique({ where: { userId: payment.userId } });
    const baseTime = existingSub?.expiresAt && existingSub.expiresAt.getTime() > now.getTime()
      ? existingSub.expiresAt.getTime()
      : now.getTime();

    if (payment.kind === "single_track") {
      let existingTracks: string[] = [];
      try {
        const parsedTracks = JSON.parse(existingSub?.unlockedTracks ?? "[]");
        if (Array.isArray(parsedTracks)) existingTracks = parsedTracks;
      } catch {}
      let newTracks: string[] = [];
      try {
        const parsedNew = JSON.parse(payment.selectedTracks);
        if (Array.isArray(parsedNew)) newTracks = parsedNew;
      } catch {}
      const mergedTracks = [...new Set([...existingTracks, ...newTracks])];
      const nextExpires = new Date(Math.max(baseTime, now.getTime() + durationMs));

      await tx.subscription.upsert({
        where: { userId: payment.userId },
        create: {
          userId: payment.userId,
          planId: existingSub?.planId ?? "free",
          status: "active",
          expiresAt: nextExpires,
          unlockedTracks: JSON.stringify(mergedTracks),
        },
        update: {
          status: "active",
          expiresAt: nextExpires,
          unlockedTracks: JSON.stringify(mergedTracks),
        },
      });
    } else {
      const nextExpires = new Date(baseTime + durationMs);
      await tx.subscription.upsert({
        where: { userId: payment.userId },
        create: {
          userId: payment.userId,
          planId: payment.planId ?? "plus",
          status: "active",
          expiresAt: nextExpires,
          unlockedTracks: existingSub?.unlockedTracks ?? "[]",
        },
        update: {
          planId: payment.planId ?? "plus",
          status: "active",
          expiresAt: nextExpires,
        },
      });
    }

    await tx.paymentRequest.update({
      where: { id: payment.id },
      data: { status: "approved", adminNote: adminNote || null, reviewedById: admin.user.id, reviewedAt: now },
    });
  });

  return json({ ok: true, status: "approved" });
}
