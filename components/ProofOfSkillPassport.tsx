"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { DOMAINS } from "@/lib/config";
import { fullPlan, type PathProgress } from "@/lib/store";
import { PHASES } from "@/lib/types";

type Review = { ratings: number[]; feedback: string; createdAt: string };
type PeerResponse = { mine?: { domain: string; skillId: string; reviews: Review[]; receivedCount: number; reviewsUnderModeration: number }[] };

export function ProofOfSkillPassport({ paths, onVisibilityChange, arabic = false }: { paths: Record<string, PathProgress>; onVisibilityChange: (pathKey: string, skillId: string, visible: boolean) => void; arabic?: boolean }) {
  const [peerReviews, setPeerReviews] = useState<Record<string, PeerResponse["mine"]>>({});
  const entries = useMemo(() => Object.entries(paths).flatMap(([key, path]) => fullPlan(path.profile).flatMap((skill) => {
    const completion = path.completed[skill.id];
    if (!completion) return [];
    const option = skill.project?.options.find((item) => item.id === completion.projectOptionId) ?? skill.project?.options[0];
    const reviewKey = `${path.profile.domain}:${skill.id}`;
    return [{ key, path, skill, completion, option, phaseTitle: PHASES.find((phase) => phase.id === skill.phase)?.title ?? skill.phase, reviewKey }];
  })).sort((a, b) => b.completion.at - a.completion.at), [paths]);

  useEffect(() => {
    let active = true;
    void fetch("/api/peer-review/projects", { cache: "no-store" }).then(async (response) => {
      if (!response.ok) return;
      const result = await response.json() as PeerResponse;
      if (!active) return;
      const map: Record<string, NonNullable<PeerResponse["mine"]>> = {};
      for (const item of result.mine ?? []) map[`${item.domain}:${item.skillId}`] = [...(map[`${item.domain}:${item.skillId}`] ?? []), item];
      setPeerReviews(map);
    }).catch(() => {});
    return () => { active = false; };
  }, []);

  const publicCount = entries.filter((item) => item.completion.portfolioVisible).length;
  return <section className="space-y-4" aria-labelledby="skill-passport-title">
    <div className="relative overflow-hidden rounded-3xl border border-accent/15 bg-gradient-to-br from-accent/10 via-surface to-surface p-5 sm:p-7">
      <div className="absolute -end-12 -top-20 size-56 rounded-full bg-sky-400/10 blur-3xl" aria-hidden />
      <div className="relative flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-extrabold uppercase tracking-[.16em] text-accent">{arabic ? "دليل عملي على مهاراتك" : "EVIDENCE OF WHAT YOU CAN DO"}</p><h2 id="skill-passport-title" className="mt-1 text-2xl font-black tracking-tight sm:text-3xl">{arabic ? "جواز إثبات المهارات" : "Proof-of-Skill Passport"}</h2><p className="mt-2 max-w-2xl text-sm leading-6 text-mute">{arabic ? "سجل واحد يجمع خطواتك المكتملة، ومشاريعك وأدلتها، ونتائج التطبيق والملاحظات المتاحة. أنت تختار ما يظهر في محفظتك العامة." : "One record of completed skills, project evidence, practice results, and available feedback. You choose which achievements appear on your public portfolio."}</p></div><div className="flex gap-2"><span className="rounded-xl border border-line bg-surface/80 px-3 py-2 text-center"><strong className="block text-xl">{entries.length}</strong><span className="text-[10px] font-bold text-mute">{arabic ? "إنجاز" : "achievements"}</span></span><span className="rounded-xl border border-line bg-surface/80 px-3 py-2 text-center"><strong className="block text-xl">{publicCount}</strong><span className="text-[10px] font-bold text-mute">{arabic ? "ظاهر للعامة" : "shared"}</span></span></div></div>
    </div>
    {entries.length === 0 ? <div className="card rounded-2xl p-6 text-sm leading-6 text-mute">{arabic ? "أكمل أول خطوة في مسارك عشان يبدأ جواز المهارات يجمع أدلتك هنا." : "Complete your first learning step and its evidence will appear here."}<div><Link href="/dashboard" className="btn-outline mt-4 inline-flex">{arabic ? "افتح مساراتي" : "Open my paths"}</Link></div></div> : <div className="grid gap-3 lg:grid-cols-2">{entries.map(({ key, path, skill, completion, option, phaseTitle, reviewKey }, index) => {
      const pathReviews = (peerReviews[reviewKey] ?? []).flatMap((item) => item.reviews);
      const pendingReviews = (peerReviews[reviewKey] ?? []).reduce((count, item) => count + item.reviewsUnderModeration, 0);
      const lab = path.labResults[skill.id];
      const mission = path.missionResults?.[skill.id];
      return <article key={`${key}:${skill.id}`} className="passport-entry card relative overflow-hidden rounded-2xl p-5" style={{ animationDelay: `${Math.min(index, 8) * 45}ms` }}><div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="text-[10px] font-extrabold uppercase tracking-[.13em] text-accent">{DOMAINS[path.profile.domain]?.title ?? path.profile.domain} · {phaseTitle}</p><h3 className="mt-1 text-base font-extrabold">{skill.title}</h3><p className="mt-1 text-xs text-mute">{skill.hours}h · {new Date(completion.at).toLocaleDateString(arabic ? "ar-EG" : "en-US", { year: "numeric", month: "short", day: "numeric" })}</p></div><span className="rounded-full bg-emerald-500/10 px-2.5 py-1 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">{arabic ? "مكتملة" : "Completed"}</span></div>
        <p className="mt-3 text-sm leading-6 text-mute">{skill.outcome ?? skill.summary}</p>
        {completion.note && <div className="mt-3 rounded-xl bg-tint/60 p-3"><p className="text-[10px] font-extrabold uppercase tracking-wide text-accent">{arabic ? "ماذا أنجزت أو تعلمت" : "LEARNER SUMMARY"}</p><p className="mt-1 whitespace-pre-wrap text-xs leading-5">{completion.note}</p></div>}
        {option && <div className="mt-3 rounded-xl border border-line p-3"><p className="text-[10px] font-extrabold uppercase tracking-wide text-accent">{arabic ? "معايير المشروع" : "PROJECT CRITERIA"} · {option.title}</p><ul className="mt-2 grid gap-1.5">{option.checklist.map((criterion, criterionIndex) => <li key={criterion} className="flex gap-2 text-xs leading-5"><span className={completion.checklist?.[criterionIndex] ? "text-emerald-600" : "text-mute"}>{completion.checklist?.[criterionIndex] ? "✓" : "○"}</span><span>{criterion}</span></li>)}</ul></div>}
        <div className="mt-3 flex flex-wrap items-center gap-2">{completion.githubUrl && <a href={completion.githubUrl} target="_blank" rel="noreferrer" className="btn-outline px-3 py-1.5 text-xs">GitHub ↗</a>}{completion.demoUrl && <a href={completion.demoUrl} target="_blank" rel="noreferrer" className="btn-outline px-3 py-1.5 text-xs">Demo ↗</a>}{path.quizResults[skill.phase]?.passed && <span className="rounded-lg bg-violet-500/10 px-2.5 py-1.5 text-[10px] font-bold text-violet-700 dark:text-violet-300">{arabic ? "اجتاز اختبار المرحلة" : "Phase quiz passed"} · {path.quizResults[skill.phase]?.score}/{path.quizResults[skill.phase]?.total}</span>}{lab && <span className="rounded-lg bg-sky-500/10 px-2.5 py-1.5 text-[10px] font-bold text-sky-700 dark:text-sky-300">{arabic ? "تطبيق عملي" : "Practice"} · {lab.bestScore}/{lab.total}</span>}{mission && <span className={`rounded-lg px-2.5 py-1.5 text-[10px] font-bold ${mission.passed ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300" : "bg-amber-500/10 text-amber-800 dark:text-amber-200"}`}>{arabic ? "مهمة المسار" : "Track mission"} · {mission.passed ? (arabic ? "اجتاز" : "passed") : (arabic ? "حاول مرة أخرى" : "retry recommended")} · {mission.attempts}×</span>}</div>
        {completion.humanReview && <div className="mt-3 rounded-xl border border-indigo-500/15 bg-indigo-500/5 p-3"><p className="text-[10px] font-extrabold text-indigo-600">{arabic ? "مراجعة فريق Pathfinder" : "PATHFINDER TEAM REVIEW"}</p><p className="mt-1 whitespace-pre-wrap text-xs leading-5">{completion.humanReview}</p></div>}
        {pathReviews.map((review, reviewIndex) => <div key={`${review.createdAt}:${reviewIndex}`} className="mt-3 rounded-xl border border-sky-500/15 bg-sky-500/5 p-3"><p className="text-[10px] font-extrabold text-sky-700 dark:text-sky-300">{arabic ? "مراجعة زميل مجهول" : "ANONYMOUS PEER REVIEW"} · {review.ratings.map((score) => `${score}/5`).join(" · ")}</p><p className="mt-1 whitespace-pre-wrap text-xs leading-5">{review.feedback}</p></div>)}
        {pendingReviews > 0 && <p className="mt-2 text-[11px] text-mute">{arabic ? "هناك مراجعة قيد التحقق من فريق المنصة." : "A peer review is waiting for a platform report check."}</p>}
        <label className="mt-4 flex cursor-pointer items-center gap-2 border-t border-line pt-3 text-xs font-semibold"><input type="checkbox" checked={Boolean(completion.portfolioVisible)} onChange={(event) => onVisibilityChange(key, skill.id, event.target.checked)} className="size-4 accent-[var(--accent)]"/><span>{arabic ? "أظهر هذا الإنجاز في محفظتي العامة" : "Include this achievement in my public portfolio"}</span></label>
      </article>;
    })}</div>}
    <p className="text-[11px] leading-5 text-mute">{arabic ? "الملاحظات من الزملاء وفريق المنصة تظهر لك فقط ولا تُنشر في المحفظة العامة." : "Peer and Pathfinder team feedback is private to you and is never published on the public portfolio."}</p>
  </section>;
}
