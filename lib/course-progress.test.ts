import { describe, expect, it } from "vitest";
import { phaseUnlocked, quizPasses } from "./course-progress";
import type { Profile } from "./types";

const profile: Profile = { domain: "web", level: "beginner", hoursPerWeek: 6, track: "undecided" };

describe("course-progress", () => {
  it("passes quizzes at 2/3 or higher", () => {
    expect(quizPasses(9, 15)).toBe(false);
    expect(quizPasses(10, 15)).toBe(true);
  });

  it("unlocks foundations by default and locks practice until foundations quiz passes", () => {
    expect(phaseUnlocked(profile, "foundations", {})).toBe(true);
    expect(phaseUnlocked(profile, "practice", {})).toBe(false);
    expect(
      phaseUnlocked(profile, "practice", {
        foundations: { score: 12, total: 15, passed: true, attempts: 1, at: Date.now() },
      }),
    ).toBe(true);
  });
});
