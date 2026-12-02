import { describe, expect, it } from "vitest";
import { extractActiveDomains } from "./pricing";
import {
  DEFAULT_PRICING,
  FREE_ENTITLEMENTS,
  computePlanPrice,
  computeSingleTrackPrice,
  evaluateAccess,
  isPhaseOpenForFree,
  planTrackLimit,
} from "./pricing-shared";

describe("pricing & entitlements", () => {
  it("computes monthly and quarterly plan prices accurately", () => {
    expect(computePlanPrice(DEFAULT_PRICING, "plus", "monthly")).toBe(149);
    expect(computePlanPrice(DEFAULT_PRICING, "plus", "quarterly")).toBe(349);
    expect(computePlanPrice(DEFAULT_PRICING, "pro", "monthly")).toBe(299);
    expect(computePlanPrice(DEFAULT_PRICING, "career_plus", "quarterly")).toBe(1499);
  });

  it("computes single track pass pricing for 1 or multiple tracks", () => {
    expect(computeSingleTrackPrice(DEFAULT_PRICING, 0)).toBe(0);
    expect(computeSingleTrackPrice(DEFAULT_PRICING, 1)).toBe(249);
    expect(computeSingleTrackPrice(DEFAULT_PRICING, 3)).toBe(249 + 2 * 199);
  });

  it("maps plan track limits (1, 10, 20, 30)", () => {
    expect(planTrackLimit("free")).toBe(1);
    expect(planTrackLimit("plus")).toBe(10);
    expect(planTrackLimit("pro")).toBe(20);
    expect(planTrackLimit("career_plus")).toBe(30);
  });

  it("allows Foundations, Practice, and Specialization on Free, but locks Portfolio", () => {
    expect(isPhaseOpenForFree("foundations")).toBe(true);
    expect(isPhaseOpenForFree("practice")).toBe(true);
    expect(isPhaseOpenForFree("specialization")).toBe(true);
    expect(isPhaseOpenForFree("portfolio")).toBe(false);

    expect(
      evaluateAccess({
        isSignedIn: true,
        entitlements: FREE_ENTITLEMENTS,
        activeDomains: ["cybersecurity"],
        domain: "cybersecurity",
        phase: "specialization",
      }),
    ).toEqual({ allowed: true });

    expect(
      evaluateAccess({
        isSignedIn: true,
        entitlements: FREE_ENTITLEMENTS,
        activeDomains: ["cybersecurity"],
        domain: "cybersecurity",
        phase: "portfolio",
      }),
    ).toEqual({ allowed: false, reason: "portfolio_locked" });
  });

  it("locks a 2nd track on Free and unauthenticated users, while granting unlimited users full access", () => {
    expect(
      evaluateAccess({
        isSignedIn: false,
        entitlements: FREE_ENTITLEMENTS,
        activeDomains: [],
        domain: "cybersecurity",
        phase: "foundations",
      }),
    ).toEqual({ allowed: false, reason: "auth_required" });

    expect(
      evaluateAccess({
        isSignedIn: true,
        entitlements: FREE_ENTITLEMENTS,
        activeDomains: ["cybersecurity", "web"],
        domain: "web",
        phase: "foundations",
      }),
    ).toEqual({ allowed: false, reason: "track_limit" });

    expect(
      evaluateAccess({
        isSignedIn: true,
        entitlements: { ...FREE_ENTITLEMENTS, isUnlimited: true, planId: "career_plus", trackLimit: 30, canAccessAllPhases: true },
        activeDomains: ["cybersecurity"],
        domain: "web",
        phase: "portfolio",
      }),
    ).toEqual({ allowed: true });
  });

  it("extracts active domains from pathKey-formatted UserData JSON", () => {
    const raw = JSON.stringify({
      profile: { domain: "cybersecurity", level: "beginner", track: "undecided", hoursPerWeek: 8 },
      paths: {
        "cybersecurity:beginner:undecided": { profile: { domain: "cybersecurity" } },
        "web:intermediate:core": { profile: { domain: "web" } },
      },
    });
    expect(extractActiveDomains(raw)).toEqual(["cybersecurity", "web"]);
  });
});
