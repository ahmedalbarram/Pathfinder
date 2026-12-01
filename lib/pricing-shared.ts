import type { DomainId } from "./types";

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
