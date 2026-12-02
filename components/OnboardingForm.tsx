"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import clsx from "clsx";
import { useLang } from "@/lib/i18n";
import { DomainBadge } from "./DomainIcon";
import { Icon } from "./icons";
import { CountUp } from "./motion/CountUp";
import { DOMAINS } from "@/lib/config";
import { SKILLS } from "@/lib/content";
import type { Skill } from "@/lib/types";
import { QUIZZES, type QuizQuestion } from "@/lib/content/quizzes";
import { TRACK_VIDEOS } from "@/lib/content/track-videos";
import { cssVars } from "@/lib/css";
import { orderSkills, schedule, selectSkills } from "@/lib/roadmap";
import { useStore } from "@/lib/store";
import { DOMAIN_IDS, type DomainId, type Level, type Profile, type TrackChoice } from "@/lib/types";

interface Option<T> {
  value: T;
  label: string;
  hint?: string;
  leading?: React.ReactNode;
}

function OptionGroup<T extends string | number>({
  legend, description, name, value, onChange, options, columns = "sm:grid-cols-2",
}: {
  legend: string;
  description: string;
  name: string;
  value: T;
  onChange: (v: T) => void;
  options: readonly Option<T>[];
  columns?: string;
}) {
  return (
    <fieldset>
      <legend className="text-xl font-extrabold">{legend}</legend>
      <p className="mb-5 mt-1 text-sm text-mute">{description}</p>
      <div className={clsx("grid gap-3", columns)}>
        {options.map((o, i) => {
          const selected = value === o.value;
          return (
            <label
              key={String(o.value)}
              style={cssVars({ "--i": i })}
              className={clsx(
                "card rise relative flex cursor-pointer items-center gap-3 border-2 p-4 transition duration-200 active:scale-[.985] has-[:focus-visible]:outline has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-accent",
                selected ? "border-accent bg-tint shadow-md" : "hover:-translate-y-0.5 hover:border-accent",
              )}
            >
              <input type="radio" name={name} className="sr-only" checked={selected} onChange={() => onChange(o.value)} />
              {o.leading}
              <span className="min-w-0 flex-1">
                <span className="block font-bold">{o.label}</span>
                {o.hint && <span className="block text-sm text-mute">{o.hint}</span>}
              </span>
              <span
                aria-hidden
                className={clsx("grid size-6 shrink-0 place-items-center rounded-full border-2 transition-colors duration-200", selected ? "border-transparent bg-brand text-on-brand" : "border-line")}
              >
                {selected && <Icon name="check" className="pop size-3.5" />}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

function Stepper({ steps, current, onJump }: { steps: readonly string[]; current: number; onJump: (i: number) => void }) {
  return (
    <ol className="flex items-center gap-2" aria-label="Progress">
      {steps.map((label, i) => (
        <li key={label} aria-current={i === current ? "step" : undefined} className="flex flex-1 items-center gap-2 last:flex-none">
          <button
            type="button"
            disabled={i >= current}
            onClick={() => onJump(i)}
            className="flex items-center gap-2 disabled:cursor-default"
          >
            <span
              className={clsx(
                "grid size-8 place-items-center rounded-full text-xs font-bold",
                "transition-colors duration-300",
                i <= current ? "bg-brand text-on-brand" : "border border-line bg-surface text-mute",
                i === current && "ring-4 ring-tint",
              )}
            >
              {i < current ? <Icon name="check" className="pop size-4" /> : i + 1}
            </span>
            <span className={clsx("hidden text-sm font-semibold sm:block", i === current ? "text-ink" : "text-mute")}>{label}</span>
          </button>
          {i < steps.length - 1 && (
            <span aria-hidden className="relative h-0.5 flex-1 overflow-hidden rounded bg-line">
              <span className={clsx("absolute inset-0 origin-left rounded bg-brand transition-transform duration-500 ease-out", i < current ? "scale-x-100" : "scale-x-0")} />
            </span>
          )}
        </li>
      ))}
    </ol>
  );
}

function PlanPreview({ profile }: { profile: Profile }) {
  const info = DOMAINS[profile.domain];
  const { t, lang } = useLang();
  const [catalogSkills, setCatalogSkills] = useState<Skill[]>(SKILLS);
  useEffect(() => { let active = true; fetch("/api/catalog").then((response) => response.ok ? response.json() : null).then((payload) => { if (active && payload?.skills) setCatalogSkills(payload.skills as Skill[]); }).catch(() => {}); return () => { active = false; }; }, []);
  const { ordered, plan } = useMemo(() => {
    const list = orderSkills(selectSkills(catalogSkills, profile));
    return { ordered: list, plan: schedule(list, profile.hoursPerWeek) };
  }, [profile, catalogSkills]);

  return (
    <aside aria-label={t.onboarding.yourPlan} className="card h-fit p-6 lg:sticky lg:top-24">
      <div className="flex items-center gap-3">
        <DomainBadge id={profile.domain} size="size-11" />
        <div>
          <p className="text-xs font-bold uppercase tracking-wide text-accent">{t.onboarding.yourPlan}</p>
          <h2 className="font-extrabold leading-tight">{info.title}</h2>
        </div>
      </div>
      {profile.placement && <p className="mt-4 rounded-xl border border-accent/15 bg-accent/5 px-3 py-2 text-xs font-semibold text-mute">{lang === "ar" ? `التقييم: ${profile.placement.correct}/${profile.placement.total}` : `Placement score: ${profile.placement.correct}/${profile.placement.total}`} · {profile.level === profile.placement.recommendedLevel ? (lang === "ar" ? "الخطة مطابقة للمقترح" : "Plan matches recommendation") : (lang === "ar" ? "الخطة حسب اختيارك" : "Plan follows your choice")}</p>}
      <dl className="mt-5 grid grid-cols-3 gap-2 text-center">
        {([[ordered.length, "", t.onboarding.skills], [plan.totalHours, "h", t.onboarding.total], [plan.totalWeeks, "", t.onboarding.weeks]] as const).map(([v, suffix, l]) => (
          <div key={l} className="rounded-xl bg-tint px-2 py-3">
            <dd className="text-xl font-extrabold"><CountUp value={v} suffix={suffix} duration={600} /></dd>
            <dt className="text-xs text-mute">{l}</dt>
          </div>
        ))}
      </dl>
      <h3 className="mt-6 text-sm font-bold">{t.onboarding.startsWith}</h3>
      <ol key={`${profile.domain}-${profile.level}-${profile.track}`} className="mt-3 space-y-2">
        {ordered.slice(0, 4).map((s, i) => (
          <li key={s.id} className="rise flex items-center gap-3 text-sm" style={cssVars({ "--i": i })}>
            <span className="grid size-6 shrink-0 place-items-center rounded-full bg-brand text-xs font-bold text-on-brand">{i + 1}</span>
            <span className="min-w-0 flex-1 truncate font-medium">{s.title}</span>
            <span className="text-xs text-mute">{s.hours}h</span>
          </li>
        ))}
      </ol>
      {ordered.length > 4 && <p className="mt-3 text-xs text-mute">{t.onboarding.moreSkills(ordered.length - 4)}</p>}
    </aside>
  );
}

type PlacementResult = NonNullable<Profile["placement"]>;

function PlacementCheck({ domain, result, selectedLevel, onResult, onApplyLevel, onRetake, arabic }: {
  domain: DomainId;
  result: PlacementResult | null;
  selectedLevel: Level;
  onResult: (result: PlacementResult) => void;
  onApplyLevel: (level: Level) => void;
  onRetake: () => void;
  arabic: boolean;
}) {
  const questions: QuizQuestion[] = QUIZZES[domain].foundations;
  const [questionIndex, setQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const current = questions[questionIndex];

  if (result) {
    const intermediate = result.recommendedLevel === "intermediate";
    return <section className="placement-result rounded-3xl border border-accent/20 bg-surface p-5 sm:p-7" aria-live="polite">
      <span className="grid size-12 place-items-center rounded-2xl bg-accent/10 text-xl text-accent">{intermediate ? "↗" : "✦"}</span>
      <p className="mt-4 text-xs font-extrabold uppercase tracking-[.16em] text-accent">{arabic ? "نتيجة تحديد المستوى" : "YOUR PLACEMENT RESULT"}</p>
      <h2 className="mt-1 text-2xl font-black">{arabic ? `إجابتك الصحيحة: ${result.correct} من ${result.total}` : `You got ${result.correct} out of ${result.total} right`}</h2>
      <p className="mt-2 text-sm leading-6 text-mute">{intermediate
        ? (arabic ? "أجبت صح على الأسئلة الثلاثة؛ تقدر تبدأ من التطبيق العملي وتتخطى المهارات التأسيسية." : "You answered all three correctly, so you can start with practical skills and skip introductory lessons.")
        : (arabic ? "نوصي بالأساسيات كبداية؛ التقييم قصير، وتقدر تختار المستوى المتوسط بنفسك لو شايفه مناسب." : "We recommend starting with the foundations. This is a short check, and you can still choose intermediate if it suits you.")}</p>
      <div className="mt-5 flex flex-wrap items-center gap-3"><button type="button" onClick={() => onApplyLevel(result.recommendedLevel)} disabled={selectedLevel === result.recommendedLevel} className="btn disabled:cursor-default disabled:opacity-70">{selectedLevel === result.recommendedLevel ? (arabic ? "تم اختيار المستوى المقترح" : "Recommended level selected") : (arabic ? `استخدم المستوى المقترح: ${intermediate ? "متوسط" : "مبتدئ"}` : `Use recommended level: ${intermediate ? "Intermediate" : "Beginner"}`)}</button><button type="button" onClick={onRetake} className="text-xs font-bold text-accent underline underline-offset-4">{arabic ? "أعد التقييم" : "Retake check"}</button><span className="text-xs text-mute">{arabic ? `اختيارك الحالي: ${selectedLevel === "beginner" ? "مبتدئ" : "متوسط"}` : `Current selection: ${selectedLevel}`}</span></div>
      <p className="mt-4 text-[11px] leading-5 text-mute">{arabic ? "ده تقييم مبدئي قصير، وتقدر تغير مستواك لاحقاً. نتيجة الاختبار بتساعدنا نختار بداية مناسبة، مش حكم نهائي على مستواك." : "This is a short starting estimate, not a permanent label. You can change your level later."}</p>
    </section>;
  }

  const selectedAnswer = answers[questionIndex];
  return <section className="placement-check card rounded-3xl p-5 sm:p-7" aria-labelledby="placement-question-title">
    <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-extrabold uppercase tracking-[.16em] text-accent">{arabic ? "خطوة أخيرة · تقييم سريع" : "FINAL STEP · QUICK CHECK"}</p><h2 className="mt-1 text-xl font-extrabold">{arabic ? "خلّينا نختار نقطة بداية مناسبة" : "Find the right starting point"}</h2></div><span className="rounded-full bg-tint px-3 py-1.5 text-xs font-bold text-mute">{arabic ? `السؤال ${questionIndex + 1} من ${questions.length}` : `Question ${questionIndex + 1} of ${questions.length}`}</span></div>
    <p className="mt-2 text-sm leading-6 text-mute">{arabic ? "٣ أسئلة من أساسيات التراك. إجاباتك هتساعدنا نوصي بمستوى وبداية مناسبة." : "Three reviewed questions from this track’s fundamentals will guide your level recommendation."}</p>
    <div className="mt-5 h-1.5 overflow-hidden rounded-full bg-tint"><div className="h-full rounded-full bg-gradient-to-r from-accent to-cyan-400 transition-[width] duration-500" style={{ width: `${((questionIndex + 1) / questions.length) * 100}%` }} /></div>
    <h3 id="placement-question-title" className="mt-6 text-lg font-extrabold leading-7">{current.prompt}</h3>
    <fieldset className="mt-4 grid gap-2"><legend className="sr-only">{arabic ? "اختر إجابة" : "Choose an answer"}</legend>{current.options.map((option) => <label key={option} className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 text-sm leading-6 transition ${selectedAnswer === option ? "border-accent bg-accent/5 ring-1 ring-accent/20" : "border-line hover:border-accent/40 hover:bg-tint/60"}`}><input type="radio" name={`placement-${domain}-${questionIndex}`} value={option} checked={selectedAnswer === option} onChange={() => setAnswers((previous) => ({ ...previous, [questionIndex]: option }))} className="mt-1 size-4 shrink-0 accent-[var(--accent)]"/><span>{option}</span></label>)}</fieldset>
    <div className="mt-5 flex items-center justify-between border-t border-line pt-4"><button type="button" disabled={questionIndex === 0} onClick={() => setQuestionIndex((value) => Math.max(0, value - 1))} className="btn-outline px-4 py-2.5 text-sm disabled:invisible">{arabic ? "السابق" : "Previous"}</button><button type="button" disabled={!selectedAnswer} onClick={() => {
      if (questionIndex < questions.length - 1) { setQuestionIndex((value) => value + 1); return; }
      const correct = questions.reduce((score, question, index) => score + (answers[index] === question.answer ? 1 : 0), 0);
      const recommendedLevel: Level = correct === questions.length ? "intermediate" : "beginner";
      onResult({ correct, total: questions.length, recommendedLevel, completedAt: Date.now() });
    }} className="btn inline-flex items-center gap-2 disabled:cursor-not-allowed disabled:opacity-50">{questionIndex === questions.length - 1 ? (arabic ? "اعرض النتيجة" : "See my result") : (arabic ? "السؤال التالي" : "Next question")}<Icon name="arrow" className="size-4"/></button></div>
  </section>;
}

export function OnboardingForm({
  initialDomain,
  domainChosen,
  lockedDomains = [],
}: {
  initialDomain: DomainId;
  domainChosen: boolean;
  lockedDomains?: DomainId[];
}) {
  const router = useRouter();
  const startPlan = useStore((s) => s.startPlan);
  const { t, lang } = useLang();
  const [domain, setDomain] = useState<DomainId>(initialDomain);
  const [level, setLevel] = useState<Level>("beginner");
  const [hoursPerWeek, setHours] = useState(8);
  const [track, setTrack] = useState<TrackChoice>("undecided");
  const [step, setStep] = useState(domainChosen ? 1 : 0);
  const [direction, setDirection] = useState<"next" | "prev">("next");
  const [placement, setPlacement] = useState<PlacementResult | null>(null);
  const [placementError, setPlacementError] = useState("");

  const hasFocusStep = DOMAINS[domain].hasSpecializations;
  const steps = [...(hasFocusStep ? t.onboarding.steps : t.onboarding.steps.slice(0, 3)), lang === "ar" ? "تحديد المستوى" : "Placement"];
  const last = steps.length - 1;
  const current = Math.min(step, last);

  const profile: Profile = { domain, level, hoursPerWeek, track: hasFocusStep ? track : "undecided", ...(placement ? { placement } : {}) };

  function go(to: number) {
    setDirection(to > current ? "next" : "prev");
    setStep(to);
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (current === 0) {
      router.push(`/tracks/${domain}`);
      return;
    }
    if (lockedDomains.includes(domain)) {
      router.push("/pricing");
      return;
    }
    if (current < last) {
      go(current + 1);
      return;
    }
    if (!placement) { setPlacementError(lang === "ar" ? "أكمل التقييم القصير الأول عشان نوصي ببداية مناسبة." : "Complete the quick placement check to get a starting recommendation."); return; }
    startPlan(profile);
    router.push("/dashboard");
  }

  return (
    <div className="fade-up">
      <header className="mb-8">
        <h1 className="text-3xl font-extrabold tracking-tight md:text-4xl">
          {t.onboarding.title} <span className="text-brand">{t.onboarding.titleHighlight}</span>
        </h1>
        <p className="mt-2 text-mute">{t.onboarding.subtitle}</p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <form onSubmit={submit} className="card p-6 md:p-8">
          <Stepper steps={steps} current={current} onJump={go} />

          <div className={clsx("mt-8 min-h-[22rem]", direction === "next" ? "step-next" : "step-prev")} key={current}>
            {current === 0 && (
              <OptionGroup<DomainId>
                legend={t.onboarding.fieldLegend} description={t.onboarding.fieldDesc}
                name="domain" value={domain} onChange={(value) => { setDomain(value); setPlacement(null); setPlacementError(""); }}
                options={DOMAIN_IDS.map((id) => ({
                  value: id,
                  label: DOMAINS[id].title,
                  hint: lockedDomains.includes(id)
                    ? `${DOMAINS[id].roles[0]} · ${lang === "ar" ? "مقفول (Plus / Pro)" : "Locked · Plus / Pro"}`
                    : DOMAINS[id].roles[0],
                  leading: <DomainBadge id={id} size="size-10" />,
                }))}
              />
            )}
            {current === 1 && (
              <div className="space-y-6">
                {TRACK_VIDEOS[domain] && (
                  <details className="rounded-2xl border border-line bg-tint/40 p-4">
                    <summary className="flex cursor-pointer items-center justify-between gap-3 text-sm font-bold">
                      <span>{lang === "ar" ? `فيديو مقدمة التراك: ${TRACK_VIDEOS[domain].titleAr}` : `Track intro video: ${TRACK_VIDEOS[domain].title}`}</span>
                      <span className="rounded-lg bg-accent/10 px-2.5 py-1 text-xs font-extrabold text-accent">{lang === "ar" ? "شاهد المقدمة" : "Watch intro"}</span>
                    </summary>
                    <div className="mt-4 overflow-hidden rounded-xl border border-line bg-ink">
                      <div className="aspect-video">
                        <iframe
                          className="size-full"
                          src={`https://www.youtube-nocookie.com/embed/${TRACK_VIDEOS[domain].id}?hl=${lang}&rel=0`}
                          title={lang === "ar" ? TRACK_VIDEOS[domain].titleAr : TRACK_VIDEOS[domain].title}
                          loading="lazy"
                          referrerPolicy="strict-origin-when-cross-origin"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                          allowFullScreen
                        />
                      </div>
                    </div>
                  </details>
                )}
                <OptionGroup<Level>
                  legend={t.onboarding.levelLegend} description={t.onboarding.levelDesc}
                  name="level" value={level} onChange={setLevel}
                  options={t.onboarding.levels}
                />
              </div>
            )}
            {current === 2 && (
              <OptionGroup<number>
                legend={t.onboarding.paceLegend} description={t.onboarding.paceDesc}
                name="hours" value={hoursPerWeek} onChange={setHours}
                options={t.onboarding.paces}
              />
            )}
            {current === 3 && hasFocusStep && (
              <OptionGroup<TrackChoice>
                legend={t.onboarding.focusLegend} description={t.onboarding.focusDesc}
                name="track" value={track} onChange={setTrack} columns="sm:grid-cols-1"
                options={t.onboarding.tracks}
              />
            )}
            {current === last && <div className="space-y-3"><PlacementCheck key={`${domain}-${placement ? "result" : "quiz"}`} domain={domain} result={placement} selectedLevel={level} onResult={(result) => { setPlacement(result); setPlacementError(""); }} onApplyLevel={setLevel} onRetake={() => { setPlacement(null); setPlacementError(""); }} arabic={lang === "ar"}/>{placementError && <p role="alert" className="text-sm font-semibold text-danger">{placementError}</p>}</div>}
          </div>

          <div className="mt-6 flex items-center justify-between border-t border-line pt-6">
            <button
              type="button"
              onClick={() => go(Math.max(0, current - 1))}
              disabled={current === 0}
              className="rounded-xl px-4 py-2.5 text-sm font-semibold text-mute transition hover:bg-tint hover:text-ink disabled:invisible"
            >
              {t.onboarding.back}
            </button>
            <button className="btn inline-flex items-center gap-2">
              {current < last ? t.onboarding.continue : placement ? (lang === "ar" ? "أنشئ مساري" : "Create my path") : (lang === "ar" ? "أكمل التقييم" : "Complete placement")}
              <Icon name="arrow" className="size-4" />
            </button>
          </div>
        </form>

        <PlanPreview profile={profile} />
      </div>
    </div>
  );
}
