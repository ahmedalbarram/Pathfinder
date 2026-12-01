"use client";

import Link from "next/link";
import { PHASES } from "@/lib/types";
import type { Completion, PhaseId } from "@/lib/types";
import type { PathRow } from "@/lib/hooks";

export function VisualProgressMap({ rows, completed, arabic }: { rows: PathRow[]; completed: Record<string, Completion>; arabic: boolean }) {
  const nextId = (rows.find((row) => row.status === "late" || row.status === "current") ?? rows.find((row) => row.status !== "done"))?.skill.id;
  const labels = arabic
    ? { title: "خريطة تقدمك", subtitle: "شوف المهارات اللي خلصتها، الخطوة الحالية، والدليل اللي بنيته على طول المسار.", done: "مكتملة", current: "خطوتك التالية", late: "تحتاج متابعة", upcoming: "قادمة", proof: "دليل محفوظ", noProof: "أضف دليلًا", skills: "مهارة" }
    : { title: "Your visual progress map", subtitle: "See completed skills, your next step, and the proof you have built across the path.", done: "Completed", current: "Your next step", late: "Needs attention", upcoming: "Upcoming", proof: "Evidence saved", noProof: "Add evidence", skills: "skills" };
  const groups = PHASES.map((phase) => ({ phase, rows: rows.filter((row) => row.skill.phase === phase.id) })).filter((group) => group.rows.length);

  return <section aria-labelledby="visual-progress-title" className="visual-progress card overflow-hidden rounded-3xl p-5 sm:p-7">
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div><p className="text-xs font-extrabold uppercase tracking-[.15em] text-accent">{arabic ? "رحلتك في باثفايندر" : "PATHFINDER · YOUR JOURNEY"}</p><h2 id="visual-progress-title" className="mt-1 text-2xl font-black">{labels.title}</h2><p className="mt-2 max-w-2xl text-sm leading-6 text-mute">{labels.subtitle}</p></div>
      <div className="flex flex-wrap gap-2 text-[10px] font-bold"><span className="rounded-full bg-emerald-500/10 px-3 py-1.5 text-emerald-700 dark:text-emerald-300">✓ {labels.done}</span><span className="rounded-full bg-accent/10 px-3 py-1.5 text-accent">● {labels.current}</span><span className="rounded-full bg-tint px-3 py-1.5 text-mute">○ {labels.upcoming}</span></div>
    </div>
    <div className="mt-6 grid gap-3 xl:grid-cols-4">
      {groups.map(({ phase, rows: phaseRows }, phaseIndex) => {
        const phaseDone = phaseRows.filter((row) => row.status === "done").length;
        return <article key={phase.id} className="visual-progress-phase relative rounded-2xl border border-line bg-surface/70 p-4" style={{ animationDelay: `${phaseIndex * 70}ms` }}>
          <div className="flex items-start justify-between gap-2"><div><p className="text-[10px] font-extrabold uppercase tracking-wider text-accent">0{phaseIndex + 1}</p><h3 className="mt-1 text-sm font-extrabold">{phase.title}</h3></div><span className="rounded-full bg-tint px-2 py-1 text-[10px] font-bold text-mute">{phaseDone}/{phaseRows.length} {labels.skills}</span></div>
          <ol className="mt-4 space-y-2.5">
            {phaseRows.map(({ skill, status }) => {
              const isDone = status === "done";
              const isNext = skill.id === nextId;
              const evidence = completed[skill.id];
              const hasProof = Boolean(evidence && (evidence.note?.trim() || evidence.githubUrl || evidence.demoUrl || evidence.checklist?.some(Boolean)));
              const label = isDone ? labels.done : status === "late" ? labels.late : isNext ? labels.current : labels.upcoming;
              return <li key={skill.id} className="relative">
                <Link href={`/skills/${skill.id}`} className={`visual-progress-skill flex items-start gap-3 rounded-xl border p-3 transition hover:-translate-y-0.5 hover:border-accent/40 hover:shadow-sm ${isDone ? "border-emerald-500/15 bg-emerald-500/[.035]" : isNext ? "border-accent/30 bg-accent/[.045]" : "border-transparent bg-tint/40"}`}>
                  <span aria-hidden className={`mt-0.5 grid size-6 shrink-0 place-items-center rounded-full text-[11px] font-black ${isDone ? "bg-emerald-500 text-white" : isNext ? "bg-accent text-white" : "bg-surface text-mute ring-1 ring-line"}`}>{isDone ? "✓" : isNext ? "→" : "·"}</span>
                  <span className="min-w-0 flex-1"><span className="block text-xs font-bold leading-5">{skill.title}</span><span className={`mt-1 block text-[10px] font-semibold ${isDone ? "text-emerald-700 dark:text-emerald-300" : isNext ? "text-accent" : "text-mute"}`}>{label}</span></span>
                  {isDone && <span title={hasProof ? labels.proof : labels.noProof} aria-label={hasProof ? labels.proof : labels.noProof} className={`mt-1 shrink-0 text-[10px] ${hasProof ? "text-emerald-600" : "text-mute"}`}>{hasProof ? "◆" : "◇"}</span>}
                </Link>
              </li>;
            })}
          </ol>
        </article>;
      })}
    </div>
    <p className="mt-4 flex items-center gap-2 text-[11px] text-mute"><span className="text-emerald-600">◆</span>{arabic ? "علامة الدليل تعني إن عندك ملخصًا أو مشروعًا محفوظًا لهذه المهارة." : "The evidence marker means a summary or project proof is saved for that skill."}</p>
  </section>;
}
