"use client";

import Link from "next/link";
import clsx from "clsx";
import { useLang } from "@/lib/i18n";
import { Icon, STATUS_ICON } from "./icons";
import { Reveal } from "./motion/Reveal";
import type { Skill, SkillStatus } from "@/lib/types";

const TEXT: Record<SkillStatus, string> = {
  done: "text-done", late: "text-late", current: "text-accent", upcoming: "text-mute",
};

const DOT: Record<SkillStatus, string> = {
  done: "border-done bg-done", current: "border-accent bg-accent", late: "border-late bg-late", upcoming: "border-line bg-bg",
};

export function SkillCard({ skill, status, weeks, delay = 0, locked = false }: { skill: Skill; status: SkillStatus; weeks?: string; delay?: number; locked?: boolean }) {
  const { t } = useLang();

  const LABEL: Record<SkillStatus, string> = {
    done: t.skill.done,
    late: t.skill.late,
    current: t.skill.current,
    upcoming: t.skill.upcoming,
  };

  return (
    <Reveal as="li" className="relative" delay={delay}>
      <span aria-hidden className={clsx("absolute -start-[34px] top-6 size-4 rounded-full border-[3px] transition-colors duration-500", DOT[status], status === "current" && "pulse-dot")} />
      {locked ? <div aria-disabled="true" className="dashboard-step-card dashboard-step-locked card block cursor-not-allowed px-4 py-3 opacity-55">
        <div className="flex items-start justify-between gap-3"><span className="font-semibold">{skill.title}</span><span className="flex shrink-0 items-center gap-1 text-xs font-semibold text-mute"><Icon name="lock" className="size-3.5" /> Locked</span></div>
        {skill.outcome && <p className="mt-1 text-sm text-mute">{skill.outcome}</p>}
      </div> : <Link
        href={`/skills/${skill.id}`}
        className={clsx("dashboard-step-card card block px-4 py-3 transition duration-300 hover:-translate-y-1 hover:border-accent hover:shadow-lg", status === "current" && "dashboard-step-current", status === "done" && "dashboard-step-done")}
      >
        <div className="flex items-start justify-between gap-3">
          <span className="font-semibold">{skill.title}</span>
          <span className={clsx("flex shrink-0 items-center gap-1 text-xs font-semibold", TEXT[status])}>
            <Icon name={STATUS_ICON[status]} className="size-3.5" />
            {LABEL[status]}
          </span>
        </div>
        {skill.outcome && <p className="mt-1 text-sm text-mute">{skill.outcome}</p>}
        <p className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-mute">
          <Icon name="clock" className="size-3.5" />
          {skill.hours} {t.skill.hours(skill.hours).replace(String(skill.hours), "").trim()}{weeks ? ` · ${weeks}` : ""}
        </p>
      </Link>}
    </Reveal>
  );
}
