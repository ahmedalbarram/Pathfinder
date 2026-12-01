"use client";

import { useMemo, useState } from "react";
import { useLang } from "@/lib/i18n";
import { getPracticeLab } from "@/lib/content/practice-labs";
import { useStore } from "@/lib/store";
import { setProgressVersion } from "@/lib/progress-version";
import type { Skill } from "@/lib/types";

export function PracticeLab({ skill }: { skill: Skill }) {
  const { lang } = useLang();
  const ar = lang === "ar";
  const lab = useMemo(() => getPracticeLab(skill), [skill]);
  const savedResult = useStore((state) => state.labResults[skill.id]);
  const recordResult = useStore((state) => state.recordPracticeResult);
  const [choice, setChoice] = useState<number | null>(null);
  const [sequence, setSequence] = useState<string[]>(lab.kind === "sequence" ? [...lab.steps].reverse() : []);
  const [sequenceScore, setSequenceScore] = useState<number | null>(null);
  const [qaCases, setQaCases] = useState([{ scenario: "", expected: "" }, { scenario: "", expected: "" }, { scenario: "", expected: "" }]);
  const [qaScore, setQaScore] = useState<number | null>(null);
  const [hintOpen, setHintOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const choiceCorrect = lab.kind === "choice" && choice === lab.answer;
  const isPassed = lab.kind === "choice" ? choiceCorrect : lab.kind === "sequence" ? sequenceScore === lab.steps.length : qaScore === 3;

  const recordAttempt = (score: number, total: number, payload: { choice?: number; sequence?: string[]; qaCases?: Array<{ scenario: string; expected: string }> }) => {
    recordResult(skill.id, score, total);
    setNotice(ar ? "اتحفظت محاولتك في تقدم المسار." : "Attempt saved to your learning progress.");
    void fetch("/api/assessments/submit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "lab", skillId: skill.id, ...payload }),
    }).then(async (res) => {
      if (!res.ok) return;
      const body = (await res.json()) as { version?: string };
      if (body.version) setProgressVersion(body.version);
    }).catch(() => {});
  };

  const moveStep = (index: number, direction: -1 | 1) => {
    setSequence((current) => {
      const next = [...current];
      const target = index + direction;
      if (target < 0 || target >= next.length) return current;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
    setSequenceScore(null);
  };

  const checkSequence = () => {
    if (lab.kind !== "sequence") return;
    const correct = sequence.filter((step, index) => step === lab.steps[index]).length;
    setSequenceScore(correct);
    recordAttempt(correct, lab.steps.length, { sequence });
  };

  const checkQa = (event: React.FormEvent) => {
    event.preventDefault();
    const score = qaCases.filter((item) => item.scenario.trim().length >= 15 && item.expected.trim().length >= 10).length;
    setQaScore(score);
    recordAttempt(score, 3, { qaCases });
  };

  return <section className="practice-lab card overflow-hidden rounded-3xl border-accent/25" aria-labelledby={`practice-lab-${skill.id}`}>
    <div className="practice-lab-header relative overflow-hidden border-b border-line p-5 sm:p-6"><span aria-hidden className="practice-lab-glow"/><div className="relative flex flex-wrap items-start justify-between gap-4"><div className="max-w-2xl"><p className="text-xs font-extrabold uppercase tracking-[.16em] text-accent">{ar ? "تدريب عملي تفاعلي · ٥ دقائق" : "INTERACTIVE PRACTICE · 5 MIN"}</p><h2 id={`practice-lab-${skill.id}`} className="mt-1 text-xl font-black sm:text-2xl">{lab.title}</h2><p className="mt-2 text-sm leading-6 text-mute">{ar ? "جرّب بنفسك، خذ تلميح لو احتجت، وشوف نتيجة المحاولة فورًا." : "Try it yourself, reveal a hint when you need one, and get immediate feedback."}</p></div>{savedResult && <span className="rounded-xl border border-line bg-surface/80 px-3 py-2 text-xs font-bold text-mute">{ar ? `أفضل نتيجة ${savedResult.bestScore}/${savedResult.total} · ${savedResult.attempts} محاولات` : `Best ${savedResult.bestScore}/${savedResult.total} · ${savedResult.attempts} attempts`}</span>}</div></div>
    <div className="space-y-5 p-5 sm:p-6"><div className="rounded-2xl border border-accent/10 bg-tint/60 p-4"><p className="text-[10px] font-extrabold uppercase tracking-wide text-accent">{ar ? "مرتبط بالمهارة" : "CONNECTED TO THIS SKILL"}</p><p className="mt-1 text-sm font-semibold">{skill.title}<span className="font-normal text-mute"> · {lab.context}</span></p><p className="mt-3 text-sm leading-6">{lab.prompt}</p></div>

      {lab.kind === "choice" && <div className="space-y-3" role="radiogroup" aria-label={lab.title}>{lab.options.map((option, index) => <button key={option} type="button" onClick={() => { setChoice(index); setHintOpen(false); recordAttempt(index === lab.answer ? 1 : 0, 1, { choice: index }); }} aria-pressed={choice === index} className={`practice-lab-option w-full rounded-xl border p-3.5 text-start text-sm leading-6 transition ${choice === index ? index === lab.answer ? "border-emerald-500 bg-emerald-500/10" : "border-amber-500 bg-amber-500/10" : choice !== null && index === lab.answer ? "border-emerald-500/40 bg-emerald-500/5" : "border-line bg-surface hover:-translate-y-0.5 hover:border-accent/50 hover:bg-tint"}`}><span className="me-2 font-extrabold text-accent">{String.fromCharCode(65 + index)}.</span>{option}</button>)}</div>}

      {lab.kind === "sequence" && <div className="space-y-2"><p className="text-xs text-mute">{ar ? "استخدم الأسهم لترتيب الخطوات، ثم افحص إجابتك." : "Use the arrows to arrange the steps, then check your order."}</p><ol className="space-y-2">{sequence.map((step, index) => <li key={step} className="practice-lab-step flex items-center gap-3 rounded-xl border border-line bg-surface p-3"><span className="grid size-8 shrink-0 place-items-center rounded-lg bg-accent/10 text-xs font-black text-accent">{index + 1}</span><span className="min-w-0 flex-1 text-sm leading-5">{step}</span><div className="flex shrink-0 gap-1"><button type="button" disabled={index === 0} onClick={() => moveStep(index, -1)} aria-label={ar ? "حرّك لأعلى" : "Move up"} className="grid size-8 place-items-center rounded-lg border border-line text-sm hover:border-accent disabled:opacity-30">↑</button><button type="button" disabled={index === sequence.length - 1} onClick={() => moveStep(index, 1)} aria-label={ar ? "حرّك لأسفل" : "Move down"} className="grid size-8 place-items-center rounded-lg border border-line text-sm hover:border-accent disabled:opacity-30">↓</button></div></li>)}</ol><button type="button" onClick={checkSequence} className="btn mt-2">{ar ? "افحص الترتيب" : "Check my order"}</button></div>}

      {lab.kind === "qa" && <form onSubmit={checkQa} className="space-y-3"><p className="text-xs leading-5 text-mute">{ar ? "لكل نوع اختبار، اكتب سيناريو ومدخلًا ونتيجة متوقعة واضحة." : "For each test type, write a scenario/input and a specific expected result."}</p>{["Normal path", "Invalid input", "Boundary condition"].map((label, index) => <fieldset key={label} className="grid gap-2 rounded-xl border border-line bg-surface p-3 sm:grid-cols-[130px_1fr_1fr]"><legend className="sr-only">{label}</legend><span className="self-center text-xs font-extrabold text-accent">{label}</span><label className="text-[10px] font-bold text-mute">{ar ? "السيناريو / المدخل" : "Scenario / input"}<input maxLength={300} value={qaCases[index].scenario} onChange={(event) => { setQaScore(null); setQaCases((items) => items.map((item, i) => i === index ? { ...item, scenario: event.target.value } : item)); }} placeholder={ar ? "مثال محدد للاختبار" : "A specific test example"} className="mt-1 w-full rounded-lg border border-line bg-bg px-3 py-2 text-xs font-normal text-ink"/></label><label className="text-[10px] font-bold text-mute">{ar ? "النتيجة المتوقعة" : "Expected result"}<input maxLength={300} value={qaCases[index].expected} onChange={(event) => { setQaScore(null); setQaCases((items) => items.map((item, i) => i === index ? { ...item, expected: event.target.value } : item)); }} placeholder={ar ? "نتيجة يمكن ملاحظتها" : "An observable outcome"} className="mt-1 w-full rounded-lg border border-line bg-bg px-3 py-2 text-xs font-normal text-ink"/></label></fieldset>)}<button className="btn">{ar ? "راجع تغطية الاختبارات" : "Review test coverage"}</button></form>}

      <button type="button" onClick={() => setHintOpen((open) => !open)} aria-expanded={hintOpen} className="text-xs font-bold text-accent underline underline-offset-4">{hintOpen ? (ar ? "إخفاء التلميح" : "Hide hint") : (ar ? "اعرض تلميح" : "Show a hint")}</button>
      {hintOpen && <p className="rounded-xl border border-sky-500/20 bg-sky-500/5 p-3 text-xs leading-5">{lab.hint}</p>}

      {lab.kind === "choice" && choice !== null && <div role="status" className={`practice-lab-feedback rounded-xl p-4 text-sm leading-6 ${choiceCorrect ? "bg-emerald-500/10 text-emerald-800 dark:text-emerald-200" : "bg-amber-500/10 text-amber-900 dark:text-amber-100"}`}><strong>{choiceCorrect ? (ar ? "إجابة موفقة." : "Nice work.") : (ar ? "جرّب تفكر فيها تاني." : "Take another look.")}</strong> {lab.explanation}<button type="button" onClick={() => { setChoice(null); setHintOpen(false); }} className="ms-3 font-bold underline underline-offset-4">{ar ? "حاول تاني" : "Try again"}</button></div>}
      {lab.kind === "sequence" && sequenceScore !== null && <div role="status" className={`practice-lab-feedback rounded-xl p-4 text-sm leading-6 ${sequenceScore === lab.steps.length ? "bg-emerald-500/10 text-emerald-800 dark:text-emerald-200" : "bg-amber-500/10 text-amber-900 dark:text-amber-100"}`}><strong>{sequenceScore === lab.steps.length ? (ar ? "ترتيب صحيح." : "Correct order.") : (ar ? `${sequenceScore} من ${lab.steps.length} خطوات في مكانها.` : `${sequenceScore} of ${lab.steps.length} steps are in the right position.`)}</strong> {sequenceScore === lab.steps.length ? lab.explanation : lab.hint}</div>}
      {lab.kind === "qa" && qaScore !== null && <div role="status" className={`practice-lab-feedback rounded-xl p-4 text-sm leading-6 ${qaScore === 3 ? "bg-emerald-500/10 text-emerald-800 dark:text-emerald-200" : "bg-amber-500/10 text-amber-900 dark:text-amber-100"}`}><strong>{ar ? `غطيت ${qaScore} من 3 أنواع.` : `Coverage check: ${qaScore} of 3 test types.`}</strong> {lab.explanation} <span className="block mt-1 text-xs">{ar ? "الفحص يراجع اكتمال السيناريو والنتيجة المتوقعة، مش صحة منطق الاختبار نفسه." : "This checks that scenarios and expected results are present; it does not judge whether each test is logically correct."}</span></div>}
      {isPassed && <p className="practice-lab-success rounded-xl border border-emerald-500/20 bg-emerald-500/5 px-4 py-3 text-xs font-bold text-emerald-700 dark:text-emerald-300">{ar ? "أحسنت! اكتمل التدريب واتحفظ تقدمك." : "Practice complete. Your progress has been saved."}</p>}
      <p role="status" className="min-h-4 text-[11px] text-mute">{notice || (savedResult ? (ar ? `أفضل نتيجة محفوظة: ${savedResult.bestScore}/${savedResult.total}` : `Saved best score: ${savedResult.bestScore}/${savedResult.total}`) : "")}</p>
    </div>
  </section>;
}
