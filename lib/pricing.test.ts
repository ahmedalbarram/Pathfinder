import { describe, expect, it } from "vitest";
import { DEFAULT_PRICING, computePlanPrice, computeSingleTrackPrice, planTrackLimit } from "./pricing-shared";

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
});
