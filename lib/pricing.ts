import { prisma } from "./db";
import {
  DEFAULT_PRICING,
  FREE_ENTITLEMENTS,
  planTrackLimit,
  type PlanId,
  type PricingSettings,
  type UserEntitlements,
} from "./pricing-shared";
import { DOMAIN_IDS, type DomainId } from "./types";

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

function isUnlimitedEmail(email?: string | null): boolean {
  if (!email) return false;
  const allowlist = (process.env.PATHFINDER_UNLIMITED_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return allowlist.includes(email.trim().toLowerCase());
}

export async function getUserEntitlements(userId: string): Promise<UserEntitlements> {
  const [user, sub] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId }, select: { email: true, role: true } }),
    prisma.subscription.findUnique({ where: { userId } }),
  ]);

  if (user?.role === "ADMIN" || isUnlimitedEmail(user?.email)) {
    return {
      planId: "career_plus",
      active: true,
      isUnlimited: true,
      expiresAt: null,
      unlockedTracks: [],
      trackLimit: 30,
      aiDailyLimit: 120,
      canAccessAllPhases: true,
      canUseStudyRooms: true,
      canUsePeerReview: true,
      canUseVoiceAI: true,
      canUsePublicPortfolio: true,
      hasHumanReview: true,
      hasVerifiedBadge: true,
    };
  }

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
    isUnlimited: false,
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

export function extractActiveDomains(rawJson: string | null | undefined): DomainId[] {
  if (!rawJson) return [];
  try {
    const parsed = JSON.parse(rawJson) as {
      profile?: { domain?: unknown } | null;
      input?: { domain?: unknown } | null;
      paths?: Record<string, { profile?: { domain?: unknown } | null } | unknown>;
    };
    const seen = new Set<DomainId>();
    const add = (candidate: unknown) => {
      if (typeof candidate === "string" && (DOMAIN_IDS as readonly string[]).includes(candidate)) {
        seen.add(candidate as DomainId);
      }
    };
    if (parsed.paths && typeof parsed.paths === "object") {
      for (const [key, val] of Object.entries(parsed.paths)) {
        if (val && typeof val === "object" && "profile" in val) {
          add((val as { profile?: { domain?: unknown } | null }).profile?.domain);
        }
        add(key.split(":")[0]);
      }
    }
    add(parsed.profile?.domain);
    add(parsed.input?.domain);
    return Array.from(seen);
  } catch {
    return [];
  }
}

export async function getUserAccessContext(userId?: string | null): Promise<{
  isSignedIn: boolean;
  entitlements: UserEntitlements;
  activeDomains: DomainId[];
}> {
  if (!userId) {
    return { isSignedIn: false, entitlements: FREE_ENTITLEMENTS, activeDomains: [] };
  }
  const [entitlements, userData] = await Promise.all([
    getUserEntitlements(userId),
    prisma.userData.findUnique({ where: { userId }, select: { json: true } }),
  ]);
  return {
    isSignedIn: true,
    entitlements,
    activeDomains: extractActiveDomains(userData?.json),
  };
}
