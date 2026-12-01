import { describe, expect, it } from "vitest";
import { SKILLS } from "./content";
import { currentWeek, orderSkills, schedule, selectSkills, skillStatus } from "./roadmap";
import type { Profile, Skill } from "./types";

const base: Profile = { domain: "cybersecurity", level: "beginner", hoursPerWeek: 8, track: "undecided" };
const mk = (id: string, hours: number, prerequisites: string[] = []): Skill => ({
  id, domain: "cybersecurity", title: id, summary: "", hours, phase: "foundations", track: "core", prerequisites, resources: [],
});

describe("selectSkills", () => {
  it("skips foundational skills for intermediate learners", () => {
    const ids = selectSkills(SKILLS, { ...base, level: "intermediate" }).map((s) => s.id);
    expect(ids).not.toContain("networking");
    expect(ids).toContain("web-security");
  });
  it("includes only the chosen track", () => {
    const soc = selectSkills(SKILLS, { ...base, track: "soc" }).map((s) => s.id);
    expect(soc).toContain("logs-siem");
    expect(soc).not.toContain("exploitation");
    expect(soc).not.toContain("explore-tracks");
    const undecided = selectSkills(SKILLS, base).map((s) => s.id);
    expect(undecided).toContain("explore-tracks");
  });
});

describe("domains", () => {
  it("only selects skills from the chosen domain and orders them", () => {
    for (const domain of ["web", "data"] as const) {
      const ordered = orderSkills(selectSkills(SKILLS, { ...base, domain }));
      expect(ordered.length).toBeGreaterThan(0);
      expect(ordered.every((s) => s.domain === domain)).toBe(true);
    }
  });
});

describe("orderSkills", () => {
  it("places prerequisites before dependents for every profile", () => {
    for (const track of ["undecided", "soc", "pentest"] as const) {
      for (const level of ["beginner", "intermediate"] as const) {
        const ordered = orderSkills(selectSkills(SKILLS, { ...base, track, level }));
        const pos = new Map(ordered.map((s, i) => [s.id, i]));
        for (const s of ordered) {
          for (const p of s.prerequisites) {
            if (pos.has(p)) expect(pos.get(p)!).toBeLessThan(pos.get(s.id)!);
          }
        }
      }
    }
  });
  it("throws on dependency cycles", () => {
    expect(() => orderSkills([mk("a", 1, ["b"]), mk("b", 1, ["a"])])).toThrow(/cycle/i);
  });
});

describe("schedule", () => {
  it("fills weekly hours and lets skills span weeks", () => {
    const plan = schedule([mk("a", 10), mk("b", 6)], 8);
    expect(plan.items[0]).toEqual({ skillId: "a", startWeek: 1, endWeek: 2 });
    expect(plan.items[1]).toEqual({ skillId: "b", startWeek: 2, endWeek: 2 });
    expect(plan.totalWeeks).toBe(2);
    expect(plan.totalHours).toBe(16);
  });
  it("starts the next skill in a new week when a week is exactly filled", () => {
    const plan = schedule([mk("a", 8), mk("b", 8)], 8);
    expect(plan.items[1].startWeek).toBe(2);
  });
  it("handles an empty plan and rejects invalid hours", () => {
    expect(schedule([], 8).totalWeeks).toBe(0);
    expect(() => schedule([mk("a", 1)], 0)).toThrow();
  });
});

describe("status and weeks", () => {
  it("computes the current week and skill status", () => {
    const day = 24 * 60 * 60 * 1000;
    expect(currentWeek(0, 0)).toBe(1);
    expect(currentWeek(0, 8 * day)).toBe(2);
    const item = { skillId: "a", startWeek: 1, endWeek: 2 };
    expect(skillStatus(item, true, 5)).toBe("done");
    expect(skillStatus(item, false, 3)).toBe("late");
    expect(skillStatus(item, false, 2)).toBe("current");
    expect(skillStatus({ ...item, startWeek: 4, endWeek: 4 }, false, 2)).toBe("upcoming");
  });
});
