"use client";
import { useEffect, useMemo, useState } from "react";
import { useShallow } from "zustand/react/shallow";
import { currentWeek, schedule, skillStatus } from "./roadmap";
import { useCatalogVersion } from "./catalog-sync";
import { fullPlan, skillsFor, useStore } from "./store";
import type { PlanItem, Skill, SkillStatus } from "./types";

/** True after the first client render. Avoids hydration mismatches with persisted state. */
export function useHydrated(): boolean {
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => setHydrated(true), []);
  return hydrated;
}

export interface PathRow {
  skill: Skill;
  item: PlanItem | undefined;
  status: SkillStatus;
}

export interface PathView {
  rows: PathRow[];
  week: number;
  weeksLeft: number;
  done: number;
  percent: number;
  focus: PathRow[];
  behind: boolean;
}

/** Derives everything the dashboard shows from the persisted store. Returns null until a plan exists. */
export function usePathView(): PathView | null {
  const catalogVersion = useCatalogVersion((s) => s.version);
  const { profile, anchor, planIds, completed } = useStore(
    useShallow((s) => ({ profile: s.profile, anchor: s.anchor, planIds: s.planIds, completed: s.completed })),
  );

  return useMemo(() => {
    void catalogVersion;
    if (!profile) return null;
    const all = fullPlan(profile);
    const plan = schedule(skillsFor(planIds), profile.hoursPerWeek);
    const items = new Map(plan.items.map((i) => [i.skillId, i]));
    const week = currentWeek(anchor);
    const rows: PathRow[] = all.map((skill) => {
      const item = items.get(skill.id);
      return { skill, item, status: skillStatus(item, Boolean(completed[skill.id]), week) };
    });
    const remaining = rows.filter((r) => r.status !== "done");
    const active = remaining.filter((r) => r.status === "late" || r.status === "current").slice(0, 2);
    const done = rows.length - remaining.length;
    return {
      rows,
      week,
      weeksLeft: schedule(remaining.map((r) => r.skill), profile.hoursPerWeek).totalWeeks,
      done,
      percent: rows.length ? Math.round((done / rows.length) * 100) : 0,
      focus: active.length ? active : remaining.slice(0, 1),
      behind: remaining.some((r) => r.status === "late"),
    };
  }, [profile, anchor, planIds, completed, catalogVersion]);
}
