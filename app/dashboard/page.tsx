"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLang } from "@/lib/i18n";
import { FocusPanel, PhaseSection, StatCard } from "@/components/dashboard";
import { DomainBadge } from "@/components/DomainIcon";
import { ProgressBar } from "@/components/ProgressBar";
import { PageSkeleton } from "@/components/Skeleton";
import { firstName } from "@/lib/auth";
import { useAuth } from "@/lib/use-auth";
import { DOMAINS } from "@/lib/config";
import { useHydrated, usePathView } from "@/lib/hooks";
import { fullPlan, useStore } from "@/lib/store";
import { getSkill } from "@/lib/content";
import { PHASES } from "@/lib/types";
import { activePhases, phaseUnlocked } from "@/lib/course-progress";
import { QUIZ_QUESTION_COUNT } from "@/lib/content/quizzes";
import { TrackCompletionCelebration } from "@/components/TrackCompletionCelebration";
import { pathKey } from "@/lib/store";
import { WeeklyMomentum } from "@/components/WeeklyMomentum";
import { ResumeLearningAssistant } from "@/components/ResumeLearningAssistant";
import { VisualProgressMap } from "@/components/VisualProgressMap";

export default function DashboardPage() {
  const hydrated = useHydrated();
  const router = useRouter();
  const profile = useStore((s) => s.profile);
  const paths = useStore((s) => s.paths);
  const activePathKey = useStore((s) => s.activePathKey);
  const selectPath = useStore((s) => s.selectPath);
  const reschedule = useStore((s) => s.reschedule);
  const resetCurrent = useStore((s) => s.resetCurrent);
  const quizResults = useStore((s) => s.quizResults);
  const view = usePathView();
  const user = useAuth((s) => s.user);
  const { t, lang } = useLang();
  const savedSkillIds = useStore((s) => s.savedSkillIds);
  const activity = useStore((s) => s.activity);
  const completed = useStore((s) => s.completed);

  useEffect(() => {
    if (hydrated && !profile) router.replace("/onboarding");
  }, [hydrated, profile, router]);

  if (!hydrated || !profile || !view) return <PageSkeleton label={t.dashboard.loading} />;

  const domain = DOMAINS[profile.domain];
  const passedQuizzes = Object.values(quizResults).filter((result) => result?.passed && result.total === QUIZ_QUESTION_COUNT).length;
  const projectRows = view.rows.filter(({ skill }) => skill.project);
  const projectsComplete = projectRows.length > 0 && projectRows.every(({ skill }) => {
    const evidence = useStore.getState().completed[skill.id];
    return Boolean(evidence && evidence.checklist?.length === skill.project?.checklist.length && evidence.checklist?.every(Boolean) && (evidence.githubUrl || evidence.demoUrl));
  });
  const trackComplete = view.done === view.rows.length && projectsComplete;
  const latestCompletion = Math.max(...view.rows.map(({ skill }) => useStore.getState().completed[skill.id]?.at ?? 0));

  return (
    <div className="fade-up space-y-10">
      <TrackCompletionCelebration track={domain.title} completionKey={`${pathKey(profile)}:${latestCompletion}`} complete={trackComplete} />
      <section aria-labelledby="my-paths-title" className="space-y-4">
        <div className="dashboard-paths-heading flex flex-wrap items-end justify-between gap-4 rounded-[28px] border border-line bg-surface px-5 py-5 sm:px-7 sm:py-6"><div className="relative z-10"><p className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.16em] text-accent"><span className="dashboard-heading-spark" aria-hidden>✦</span>{t.dashboard.pathsEyebrow}</p><h1 id="my-paths-title" className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">{t.dashboard.title}</h1><p className="mt-2 max-w-xl text-sm leading-6 text-mute">{t.dashboard.pathsDescription}</p></div><Link href="/onboarding" className="dashboard-add-path btn-outline relative z-10">+ {t.dashboard.addPath}</Link><span aria-hidden className="dashboard-heading-orb" /></div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{Object.entries(paths).map(([key, path], pathIndex) => {
          const skills = fullPlan(path.profile);
          const done = skills.filter((skill) => Boolean(path.completed[skill.id])).length;
          const percent = skills.length ? Math.round((done / skills.length) * 100) : 0;
          const info = DOMAINS[path.profile.domain];
          const selected = key === activePathKey;
          return <article key={key} style={{ "--path-from": info.from, "--path-to": info.to, animationDelay: `${pathIndex * 90}ms` } as React.CSSProperties} className={`dashboard-path-card card group relative overflow-hidden rounded-3xl p-5 ${selected ? "dashboard-path-card-active" : ""}`}>
            <span aria-hidden className="dashboard-path-glow" />
            <div className="relative flex items-start justify-between gap-3"><div className="flex min-w-0 items-center gap-3"><span className="dashboard-domain-icon grid size-12 shrink-0 place-items-center rounded-2xl text-white shadow-lg"><DomainBadge id={path.profile.domain} size="size-9" /></span><div className="min-w-0"><h2 className="truncate text-base font-extrabold tracking-tight">{info.title}</h2><p className="mt-1 text-xs text-mute">{path.profile.level === "beginner" ? t.dashboard.level.beginner : t.dashboard.level.intermediate} · {t.dashboard.hoursPerWeek(path.profile.hoursPerWeek)}</p></div></div>{selected && <span className="dashboard-active-badge shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold">{t.dashboard.activePath}</span>}</div>
            <div className="relative mt-5 flex items-end justify-between text-xs"><span className="font-semibold text-mute">{t.dashboard.pathSkills(done, skills.length)}</span><span className="text-2xl font-extrabold tracking-tight text-accent">{percent}<span className="text-sm">%</span></span></div><div className="dashboard-path-progress relative mt-2 h-2 overflow-hidden rounded-full bg-tint"><div className="h-full rounded-full transition-[width] duration-1000 ease-out" style={{ width: `${percent}%` }} /></div>
            <button type="button" disabled={selected} onClick={() => selectPath(key)} className="dashboard-path-action relative mt-5 flex w-full items-center justify-between rounded-2xl px-4 py-3 text-sm font-bold transition disabled:cursor-default">{selected ? t.dashboard.viewingPath : t.dashboard.continuePath}<span aria-hidden className="transition-transform group-hover:translate-x-1">→</span></button>
          </article>;
        })}</div>
      </section>

      <header>
        <div className="flex items-center gap-4">
          <DomainBadge id={profile.domain} />
          <div>
            {user && <p className="text-sm font-semibold text-accent">{t.dashboard.welcomeBack(firstName(user.name))}</p>}
            <h2 className="text-2xl font-extrabold tracking-tight">{t.dashboard.yourPath(domain.title)}</h2>
            <p className="text-sm text-mute">
              {profile.level === "beginner" ? t.dashboard.level.beginner : t.dashboard.level.intermediate}
              {" · "}
              {t.dashboard.hoursPerWeek(profile.hoursPerWeek)}
            </p>
            <Link href={`/study/${profile.domain}?track=${profile.track}`} className="btn-outline mt-3 inline-flex items-center gap-2"><span aria-hidden>✦</span>{lang === "ar" ? "ذاكر مع طلاب نفس المسار" : "Study with track learners"}</Link>
            <Link href="/peer-review" className="btn-outline ms-2 mt-3 inline-flex items-center gap-2"><span aria-hidden>✎</span>{lang === "ar" ? "راجع مشاريع وتلقَّ ملاحظات" : "Peer project reviews"}</Link>
            <Link href="/challenges" className="btn-outline ms-2 mt-3 inline-flex items-center gap-2"><span aria-hidden>⚡</span>{lang === "ar" ? "التحدي الأسبوعي" : "Weekly challenge"}</Link>
            <Link href="/circles" className="btn-outline ms-2 mt-3 inline-flex items-center gap-2"><span aria-hidden>◉</span>{lang === "ar" ? "دوائر المذاكرة" : "Study circles"}</Link>
          </div>
        </div>
        <div className="card mt-6 grid gap-5 p-5 sm:grid-cols-4">
          <StatCard icon="check" value={view.percent} suffix="%" label={t.dashboard.skillsComplete(view.done, view.rows.length)}>
            <ProgressBar percent={view.percent} label="Path progress" />
          </StatCard>
          <StatCard icon="clock" value={view.weeksLeft} label={t.dashboard.weeksLeft} />
          <StatCard icon="layers" value={view.week} label={t.dashboard.currentWeek} />
          <StatCard icon="check" value={passedQuizzes} label={t.dashboard.assessmentsPassed(passedQuizzes, activePhases(profile).length)} />
        </div>
      </header>

      <WeeklyMomentum userId={user?.id ?? "guest"} targetHours={profile.hoursPerWeek} activities={Object.values(paths).flatMap((path) => path.activity)} arabic={lang === "ar"} />

      <ResumeLearningAssistant paths={paths} activePathKey={activePathKey} onSelectPath={selectPath} arabic={lang === "ar"} />

      <FocusPanel view={view} onReschedule={reschedule} />

      <VisualProgressMap rows={view.rows} completed={completed} arabic={lang === "ar"} />

      {(savedSkillIds.length > 0 || activity.length > 0) && <section className="grid gap-4 lg:grid-cols-[1fr_1fr]">
        {savedSkillIds.length > 0 && <div className="dashboard-learning-panel card rounded-3xl p-5 sm:p-6"><div className="flex items-center justify-between gap-3"><div><p className="text-xs font-extrabold uppercase tracking-[0.15em] text-accent">{lang === "ar" ? "للرجوع لاحقًا" : "PICK UP ANYTIME"}</p><h2 className="mt-1 text-lg font-extrabold">{lang === "ar" ? "خطوات محفوظة" : "Saved steps"}</h2></div><span className="rounded-full bg-accent/10 px-2.5 py-1 text-xs font-bold text-accent">{savedSkillIds.length}</span></div><ul className="mt-4 space-y-2">{savedSkillIds.slice(0, 5).map((id) => { const skill = getSkill(id); return skill ? <li key={id}><Link href={`/skills/${id}`} className="dashboard-saved-link flex items-center justify-between gap-3 rounded-xl border border-line px-3.5 py-3 text-sm font-semibold transition hover:border-accent/40 hover:bg-tint"><span className="min-w-0 truncate">{skill.title}</span><span aria-hidden className="text-accent">→</span></Link></li> : null; })}</ul></div>}
        {activity.length > 0 && <div className="dashboard-learning-panel card rounded-3xl p-5 sm:p-6"><div><p className="text-xs font-extrabold uppercase tracking-[0.15em] text-accent">{lang === "ar" ? "تقدمك" : "YOUR MOMENTUM"}</p><h2 className="mt-1 text-lg font-extrabold">{lang === "ar" ? "النشاط الأخير" : "Recent activity"}</h2></div><ol className="mt-4 space-y-3">{activity.slice(0, 4).map((item) => <li key={`${item.kind}-${item.id}`} className="flex items-start gap-3"><span className={`mt-1 grid size-7 shrink-0 place-items-center rounded-lg text-xs ${item.kind === "quiz" ? "bg-violet-500/10 text-violet-600" : item.kind === "lab" ? "bg-sky-500/10 text-sky-600" : item.kind === "mission" ? "bg-amber-500/10 text-amber-600" : "bg-emerald-500/10 text-emerald-600"}`}>{item.kind === "quiz" ? "✓" : item.kind === "lab" ? "⚡" : item.kind === "mission" ? "✦" : "↗"}</span><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{item.title}</p><p className="mt-0.5 text-xs text-mute">{new Date(item.at).toLocaleDateString(lang === "ar" ? "ar-EG" : "en-US", { month: "short", day: "numeric" })}</p></div></li>)}</ol></div>}
      </section>}

      {PHASES.map((phase) => (
        <PhaseSection key={phase.id} phase={phase} rows={view.rows.filter((r) => r.skill.phase === phase.id)} locked={!phaseUnlocked(profile, phase.id, quizResults)} quizHref={`/tracks/${profile.domain}/quiz/${phase.id}`} quizPassed={quizResults[phase.id]?.passed === true} attempts={quizResults[phase.id]?.attempts} score={quizResults[phase.id]?.score} />
      ))}

      <footer className="border-t border-line pt-5 text-sm text-mute">
        <p>{t.dashboard.disclaimer}</p>
        <button
          onClick={() => { if (confirm(t.dashboard.confirmReset)) resetCurrent(); }}
          className="mt-3 font-semibold text-accent underline underline-offset-4"
        >
          {t.dashboard.startOver}
        </button>
      </footer>
    </div>
  );
}
