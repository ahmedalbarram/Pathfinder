import { getAdminSession } from "@/lib/admin";
import { json } from "@/lib/api";
import { prisma } from "@/lib/db";
import { getEffectivePricing } from "@/lib/pricing";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await getAdminSession())) return json({ message: "Admin access required." }, 403);

  const [requests, pricing] = await Promise.all([
    prisma.paymentRequest.findMany({
      orderBy: [{ status: "asc" }, { createdAt: "desc" }],
      take: 100,
      include: {
        user: { select: { id: true, name: true, email: true } },
      },
    }),
    getEffectivePricing(),
  ]);

  return json({
    pricing,
    requests: requests.map((r) => ({
      id: r.id,
      userId: r.userId,
      user: r.user,
      kind: r.kind,
      planId: r.planId,
      billingCycle: r.billingCycle,
      selectedTracks: (() => {
        try { return JSON.parse(r.selectedTracks) as string[]; } catch { return []; }
      })(),
      amountEgp: r.amountEgp,
      method: r.method,
      senderPhone: r.senderPhone,
      referenceCode: r.referenceCode,
      receiptData: r.receiptData,
      status: r.status,
      adminNote: r.adminNote,
      createdAt: r.createdAt.toISOString(),
      reviewedAt: r.reviewedAt?.toISOString() ?? null,
    })),
  });
}
