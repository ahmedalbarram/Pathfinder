import { auth } from "@/auth";
import { json } from "@/lib/api";
import { prisma } from "@/lib/db";
import { getUserEntitlements } from "@/lib/pricing";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) return json({ message: "Sign in to view billing." }, 401);

  const [entitlements, requests] = await Promise.all([
    getUserEntitlements(session.user.id),
    prisma.paymentRequest.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: "desc" },
      take: 20,
      select: {
        id: true,
        kind: true,
        planId: true,
        billingCycle: true,
        selectedTracks: true,
        amountEgp: true,
        method: true,
        senderPhone: true,
        referenceCode: true,
        status: true,
        adminNote: true,
        createdAt: true,
        reviewedAt: true,
      },
    }),
  ]);

  return json({
    entitlements,
    requests: requests.map((r) => ({
      ...r,
      selectedTracks: (() => {
        try { return JSON.parse(r.selectedTracks) as string[]; } catch { return []; }
      })(),
      createdAt: r.createdAt.toISOString(),
      reviewedAt: r.reviewedAt?.toISOString() ?? null,
    })),
  });
}
