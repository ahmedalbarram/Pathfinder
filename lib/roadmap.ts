import { PHASE_ORDER } from "./types";
import type { Plan, PlanItem, Profile, Skill, SkillStatus } from "./types";

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

/** Pick the skills that apply to a learner's field, level and specialization. */
export function selectSkills(all: Skill[], profile: Profile): Skill[] {
  return all.filter((s) => {
    if (s.domain !== profile.domain) return false;
    if (profile.level === "intermediate" && s.foundational) return false;
    if (s.track === "core") return true;
    if (s.track === "explore") return profile.track === "undecided";
    return s.track === profile.track;
  });
}

/**
 * Order skills so every prerequisite comes first (stable topological sort).
 * Ties are broken by phase, then by position in the catalog.
 * Prerequisites that were filtered out of the selection are ignored.
 */
export function orderSkills(skills: Skill[]): Skill[] {
  const ids = new Set(skills.map((s) => s.id));
  const rank = new Map(skills.map((s, i) => [s.id, PHASE_ORDER.indexOf(s.phase) * 1000 + i]));
  const placed = new Set<string>();
  const out: Skill[] = [];
  let rest = [...skills];

  while (rest.length > 0) {
    const ready = rest.filter((s) => s.prerequisites.every((p) => !ids.has(p) || placed.has(p)));
    if (ready.length === 0) {
      throw new Error(`Dependency cycle among: ${rest.map((s) => s.id).join(", ")}`);
    }
    ready.sort((a, b) => (rank.get(a.id) ?? 0) - (rank.get(b.id) ?? 0));
    const next = ready[0];
    out.push(next);
    placed.add(next.id);
    rest = rest.filter((s) => s !== next);
  }
  return out;
}

/** Lay ordered skills onto weeks, filling each week's hour budget. A skill can span weeks. */
export function schedule(ordered: Skill[], hoursPerWeek: number): Plan {
  if (hoursPerWeek <= 0) throw new Error("hoursPerWeek must be positive");
  const items: PlanItem[] = [];
  let week = 1;
  let left = hoursPerWeek;
  let totalHours = 0;

  for (const skill of ordered) {
    let remaining = skill.hours;
    const startWeek = week;
    let endWeek = week;
    totalHours += skill.hours;
    while (remaining > 0) {
      const chunk = Math.min(remaining, left);
      remaining -= chunk;
      left -= chunk;
      endWeek = week;
      if (left <= 0) {
        week += 1;
        left = hoursPerWeek;
      }
    }
    items.push({ skillId: skill.id, startWeek, endWeek });
  }

  const totalWeeks = ordered.length === 0 ? 0 : items[items.length - 1].endWeek;
  return { items, totalWeeks, totalHours };
}

/** 1-based week number since the plan was anchored. */
export function currentWeek(anchorMs: number, nowMs: number = Date.now()): number {
  return Math.max(1, Math.floor((nowMs - anchorMs) / WEEK_MS) + 1);
}

export function skillStatus(
  item: PlanItem | undefined,
  completed: boolean,
  week: number,
): SkillStatus {
  if (completed) return "done";
  if (!item) return "upcoming";
  if (item.endWeek < week) return "late";
  if (item.startWeek <= week) return "current";
  return "upcoming";
}
