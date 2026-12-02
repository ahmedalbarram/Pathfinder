import type { DomainId, PhaseId } from "./types";

export type PlanId = "free" | "plus" | "pro" | "career_plus";
export type PaidPlanId = Exclude<PlanId, "free">;
export type BillingCycle = "monthly" | "quarterly";
export type PaymentMethod = "vodafone_cash" | "instapay";

export interface PricingSettings {
  plusMonthly: number;
  plusQuarterly: number;
  proMonthly: number;
  proQuarterly: number;
  careerPlusMonthly: number;
  careerPlusQuarterly: number;
  singleTrackFirst: number;
  singleTrackExtra: number;
  vodafoneCashNumber: string;
  instapayHandle: string;
}

export const DEFAULT_PRICING: PricingSettings = {
  plusMonthly: 149,
  plusQuarterly: 349,
  proMonthly: 299,
  proQuarterly: 699,
  careerPlusMonthly: 599,
  careerPlusQuarterly: 1499,
  singleTrackFirst: 249,
  singleTrackExtra: 199,
  vodafoneCashNumber: "01007703413",
  instapayHandle: "ahmed7mahmoud7@instapay",
};

export interface UserEntitlements {
  planId: PlanId;
  active: boolean;
  isUnlimited?: boolean;
  expiresAt: string | null;
  unlockedTracks: DomainId[];
  trackLimit: number;
  aiDailyLimit: number;
  canAccessAllPhases: boolean;
  canUseStudyRooms: boolean;
  canUsePeerReview: boolean;
  canUseVoiceAI: boolean;
  canUsePublicPortfolio: boolean;
  hasHumanReview: boolean;
  hasVerifiedBadge: boolean;
}

export function computePlanPrice(pricing: PricingSettings, planId: PaidPlanId, cycle: BillingCycle): number {
  if (planId === "plus") return cycle === "quarterly" ? pricing.plusQuarterly : pricing.plusMonthly;
  if (planId === "pro") return cycle === "quarterly" ? pricing.proQuarterly : pricing.proMonthly;
  return cycle === "quarterly" ? pricing.careerPlusQuarterly : pricing.careerPlusMonthly;
}

export function computeSingleTrackPrice(pricing: PricingSettings, trackCount: number): number {
  if (trackCount <= 0) return 0;
  return pricing.singleTrackFirst + (trackCount - 1) * pricing.singleTrackExtra;
}

export function planTrackLimit(planId: PlanId): number {
  if (planId === "free") return 1;
  if (planId === "plus") return 10;
  if (planId === "pro") return 20;
  return 30;
}

export const FREE_ENTITLEMENTS: UserEntitlements = {
  planId: "free",
  active: false,
  isUnlimited: false,
  expiresAt: null,
  unlockedTracks: [],
  trackLimit: 1,
  aiDailyLimit: 5,
  canAccessAllPhases: false,
  canUseStudyRooms: false,
  canUsePeerReview: false,
  canUseVoiceAI: false,
  canUsePublicPortfolio: false,
  hasHumanReview: false,
  hasVerifiedBadge: false,
};

/** Free users can access Foundations, Practice, and Specialization; Portfolio is locked. */
export function isPhaseOpenForFree(phase: PhaseId): boolean {
  return phase !== "portfolio";
}

export type AccessLockReason = "auth_required" | "track_limit" | "portfolio_locked";

export function evaluateAccess(opts: {
  isSignedIn: boolean;
  entitlements: UserEntitlements;
  activeDomains: DomainId[];
  domain: DomainId;
  phase?: PhaseId;
}): { allowed: boolean; reason?: AccessLockReason } {
  const { isSignedIn, entitlements, activeDomains, domain, phase } = opts;
  if (!isSignedIn) return { allowed: false, reason: "auth_required" };
  if (entitlements.isUnlimited || entitlements.planId === "career_plus") return { allowed: true };
  if (entitlements.unlockedTracks.includes(domain)) return { allowed: true };

  const allowedActive = activeDomains.slice(0, entitlements.trackLimit);
  const hasTrackAccess = allowedActive.includes(domain) || allowedActive.length < entitlements.trackLimit;
  if (!hasTrackAccess) return { allowed: false, reason: "track_limit" };

  if (phase && !entitlements.canAccessAllPhases && !isPhaseOpenForFree(phase)) {
    return { allowed: false, reason: "portfolio_locked" };
  }

  return { allowed: true };
}
