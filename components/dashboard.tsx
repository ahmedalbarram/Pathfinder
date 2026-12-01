"use client";

import Link from "next/link";
import { useLang } from "@/lib/i18n";
import { Icon, type IconName } from "./icons";
import { CountUp } from "./motion/CountUp";
import { Reveal } from "./motion/Reveal";
import { SkillCard } from "./SkillCard";
import type { PathRow, PathView } from "@/lib/hooks";
import type { PHASES } from "@/lib/types";

export function StatCard({ icon, value, suffix = "", label, children }: { icon: IconName; value: number; suffix?: string; label: string; children?: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-tint text-accent"><Icon name={icon} className="size-5" /></span>
      <div className="min-w-0 flex-1">
        <p className="text-2xl font-extrabold leading-none"><CountUp value={value} suffix={suffix} /></p>
        <p className="mt-1 text-sm text-mute">{label}</p>
        {children}
      </div>
    </div>
  );
}

export function FocusPanel({ view, onReschedule }: { view: PathView; onReschedule: () => void }) {
  const { t } = useLang();
  return (
    <Reveal as="section" aria-labelledby="focus" className="card border-accent/30 bg-tint p-5">
      <h2 id="focus" className="flex items-center gap-2 text-lg font-extrabold">
        <Icon name="flag" className="size-5 text-accent" /> {t.dashboard.focusWeek(view.week)}
      </h2>
      {view.focus.length === 0 ? (
        <p className="mt-2">{t.dashboard.allDone}</p>
      ) : (
        <ul className="mt-3 space-y-2">
          {view.focus.map((f) => (
            <li key={f.skill.id}>
              <Link href={`/skills/${f.skill.id}`} className="card group flex items-center justify-between gap-3 px-4 py-3 transition duration-200 hover:-translate-y-0.5 hover:border-accent hover:shadow-md">
                <span className="font-semibold">{f.skill.title}</span>
                <span className="flex items-center gap-1 text-xs font-semibold text-mute">
                  {f.skill.hours}h <Icon name="arrow" className="size-4 text-accent transition group-hover:translate-x-1" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {view.behind && (
        <div className="mt-4">
          <p className="text-sm text-mute">{t.dashboard.behind}</p>
          <button onClick={onReschedule} className="btn mt-2">{t.dashboard.reschedule}</button>
        </div>
      )}
    </Reveal>
  );
}

const weeksLabel = (r: PathRow) =>
  r.item ? (r.item.startWeek === r.item.endWeek ? `Week ${r.item.startWeek}` : `Weeks ${r.item.startWeek}–${r.item.endWeek}`) : undefined;

export function PhaseSection({ phase, rows, locked = false, quizHref, quizPassed, attempts, score }: { phase: (typeof PHASES)[number]; rows: PathRow[]; locked?: boolean; quizHref: string; quizPassed: boolean; attempts?: number; score?: number }) {
  const { t } = useLang();
  if (rows.length === 0) return null;
  const done = rows.filter((r) => r.status === "done").length;
  return (
    <section aria-labelledby={phase.id}>
      <Reveal>
        <div className="flex items-baseline justify-between gap-3">
          <h2 id={phase.id} className="text-xl font-extrabold">{phase.title}</h2>
          <span className="text-xs font-semibold text-mute">{t.dashboard.complete(done, rows.length)}</span>
        </div>
        <p className="mb-4 text-sm text-mute">{phase.blurb}</p>
      </Reveal>
      <ol className="dashboard-timeline ms-3 space-y-3 border-s-[3px] border-line ps-6">
        {rows.map((r, i) => <SkillCard key={r.skill.id} skill={r.skill} status={r.status} weeks={weeksLabel(r)} delay={Math.min(i, 4) * 60} locked={locked} />)}
      </ol>
      <div className="ms-3 mt-4 rounded-xl border border-line p-4">
        <p className="text-sm font-semibold">{quizPassed ? `✓ ${t.quiz.passedScore(score ?? 0, attempts ?? 1)}` : locked ? t.quiz.lockedPhase : done < rows.length ? t.quiz.finishPhase : t.quiz.takeQuiz}</p>
        {!locked && !quizPassed && done === rows.length && <Link href={quizHref} className="btn mt-3 inline-flex">{t.quiz.takeAction} <Icon name="arrow" className="ms-2 size-4" /></Link>}
      </div>
    </section>
  );
}
