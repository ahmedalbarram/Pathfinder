import { prisma } from "./db";
import { DEFAULT_PRICING, planTrackLimit, type PlanId, type PricingSettings, type UserEntitlements } from "./pricing-shared";
import type { DomainId } from "./types";

export * from "./pricing-shared";

let cachedPricing: PricingSettings | null = null;
let cachedAt = 0;

export function invalidatePricingCache() {
  cachedPricing = null;
  cachedAt = 0;
}

export async function getEffectivePricing(): Promise<PricingSettings> {
  if (cachedPricing && Date.now() - cachedAt < 30_000) return cachedPricing;
  try {
    const row = await prisma.pricingConfig.findUnique({ where: { id: "default" } });
    if (row) {
      cachedPricing = {
        plusMonthly: row.plusMonthly,
        plusQuarterly: row.plusQuarterly,
        proMonthly: row.proMonthly,
        proQuarterly: row.proQuarterly,
        careerPlusMonthly: row.careerPlusMonthly,
        careerPlusQuarterly: row.careerPlusQuarterly,
        singleTrackFirst: row.singleTrackFirst,
        singleTrackExtra: row.singleTrackExtra,
        vodafoneCashNumber: row.vodafoneCashNumber,
        instapayHandle: row.instapayHandle,
      };
      cachedAt = Date.now();
      return cachedPricing;
    }
  } catch {
    // Fallback to default pricing if DB table isn't initialized yet.
  }
  return DEFAULT_PRICING;
}

export async function getUserEntitlements(userId: string): Promise<UserEntitlements> {
  const sub = await prisma.subscription.findUnique({ where: { userId } });
  const now = Date.now();
  const isExpired = Boolean(sub?.expiresAt && sub.expiresAt.getTime() <= now);
  const effectivePlan: PlanId =
    sub && sub.status === "active" && !isExpired && (sub.planId === "plus" || sub.planId === "pro" || sub.planId === "career_plus")
      ? sub.planId
      : "free";

  let unlockedTracks: DomainId[] = [];
  if (sub && sub.status === "active" && !isExpired) {
    try {
      const parsed = JSON.parse(sub.unlockedTracks);
      if (Array.isArray(parsed)) unlockedTracks = parsed as DomainId[];
    } catch {
      unlockedTracks = [];
    }
  }

  const hasAnyPaid = effectivePlan !== "free" || unlockedTracks.length > 0;
  return {
    planId: effectivePlan,
    active: hasAnyPaid,
    expiresAt: sub?.expiresAt && !isExpired ? sub.expiresAt.toISOString() : null,
    unlockedTracks,
    trackLimit: planTrackLimit(effectivePlan),
    aiDailyLimit: effectivePlan === "career_plus" ? 120 : effectivePlan === "pro" ? 60 : effectivePlan === "plus" ? 30 : 5,
    canAccessAllPhases: hasAnyPaid,
    canUseStudyRooms: hasAnyPaid,
    canUsePeerReview: effectivePlan === "pro" || effectivePlan === "career_plus",
    canUseVoiceAI: effectivePlan === "pro" || effectivePlan === "career_plus",
    canUsePublicPortfolio: effectivePlan === "pro" || effectivePlan === "career_plus",
    hasHumanReview: effectivePlan === "career_plus",
    hasVerifiedBadge: effectivePlan === "career_plus",
  };
}
