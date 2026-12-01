"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useLang } from "@/lib/i18n";
import { useHydrated } from "@/lib/hooks";
import { fullPlan, useStore } from "@/lib/store";
import { setProgressVersion } from "@/lib/progress-version";
import { activePhases, phaseSkillsComplete, phaseUnlocked, quizPasses } from "@/lib/course-progress";
import { DOMAINS } from "@/lib/config";
import { QUIZ_QUESTION_COUNT, formatPhaseQuiz, type QuizMode } from "@/lib/content/quizzes";
import type { DomainId, PhaseId } from "@/lib/types";
import type { QuizQuestion } from "@/lib/content/quizzes";

function shuffle<T>(items: T[]): T[] {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index--) {
    const swap = Math.floor(Math.random() * (index + 1));
    [result[index], result[swap]] = [result[swap], result[index]];
  }
  return result;
}

export function QuizRunner({ domain, phase, questions }: { domain: DomainId; phase: PhaseId; questions: QuizQuestion[] }) {
  const hydrated = useHydrated(); const { t, lang } = useLang();
  const profile = useStore((state) => state.profile); const completed = useStore((state) => state.completed);
  const results = useStore((state) => state.quizResults); const record = useStore((state) => state.recordQuizResult);
  const [started, setStarted] = useState(false); const [questionIndex, setQuestionIndex] = useState(0);
  const [selectedMode, setSelectedMode] = useState<QuizMode>("mixed");
  const [answers, setAnswers] = useState<Record<number, string>>({}); const [score, setScore] = useState<number | null>(null); const [passed, setPassed] = useState(false);
  const [grading, setGrading] = useState(false); const [gradeError, setGradeError] = useState(""); const [feedback, setFeedback] = useState<Record<number, string>>({}); const [essayScores, setEssayScores] = useState<Record<number, number>>({});
  const quiz = useMemo(() => formatPhaseQuiz(questions, selectedMode).map((question) => question.mode === "mcq" ? { ...question, options: shuffle(question.options) as QuizQuestion["options"] } : question), [questions, selectedMode]);
  if (!hydrated) return null;

  const back = <Link href="/dashboard" className="btn-outline mt-5">{t.quiz.back}</Link>;
  let message = "";
  if (!profile) message = t.quiz.noPath;
  else if (profile.domain !== domain) message = t.quiz.wrongPath;
  else if (!phaseUnlocked(profile, phase, results)) message = t.quiz.lockedBody;
  else if (!phaseSkillsComplete(profile, phase, completed)) message = t.quiz.finishSkills;
  if (message) return <section className="card mx-auto max-w-2xl rounded-3xl p-7 sm:p-10"><span className="grid size-12 place-items-center rounded-2xl bg-accent/10 text-xl text-accent">⌑</span><h1 className="mt-5 text-2xl font-extrabold">{t.quiz.lockedTitle}</h1><p className="mt-2 leading-7 text-mute">{message}</p>{back}</section>;
  if (!profile) return null;

  const result = results[phase];
  const currentResult = result?.total === QUIZ_QUESTION_COUNT ? result : undefined;
  const phases = activePhases(profile);
  const phaseIndex = phases.findIndex((item) => item.id === phase);
  const nextSkill = fullPlan(profile).find((skill) => phases.slice(phaseIndex + 1).some((nextPhase) => nextPhase.id === skill.phase) && !completed[skill.id]);
  const continueLink = <Link href={nextSkill ? `/skills/${nextSkill.id}` : "/portfolio"} className="btn inline-flex">{nextSkill ? t.quiz.continue : t.quiz.finishTrack}<span aria-hidden="true">→</span></Link>;

  if (currentResult?.passed && score === null) return <main className="mx-auto max-w-3xl"><section className="card overflow-hidden rounded-3xl"><div className="h-2 bg-gradient-to-r from-emerald-400 to-teal-500"/><div className="p-7 sm:p-10"><span className="grid size-14 place-items-center rounded-2xl bg-emerald-500/10 text-2xl text-emerald-600">✓</span><p className="mt-5 text-xs font-extrabold uppercase tracking-[0.18em] text-emerald-600">{t.quiz.label}</p><h1 className="mt-2 text-3xl font-extrabold">{t.quiz.passedTitle}</h1><p className="mt-2 text-mute">{t.quiz.passedBody(currentResult.score, currentResult.total)}</p><div className="mt-5 inline-flex rounded-xl bg-tint px-4 py-2 text-sm font-bold">{t.quiz.scoreLabel}: {currentResult.score}/{currentResult.total} · {t.quiz.attempts(currentResult.attempts)}</div><div>{continueLink}</div>{back}</div></section></main>;

  const currentQuestion = quiz[questionIndex];
  const answeredCount = quiz.reduce((count, question, index) => count + (question.mode === "essay" ? (answers[index]?.trim().length >= 10 ? 1 : 0) : (answers[index] ? 1 : 0)), 0);
  const progress = score === null ? (started ? ((questionIndex + 1) / quiz.length) * 100 : 0) : 100;
  const oldResultLabel = currentResult ? <p className="mt-3 text-sm font-semibold text-indigo-100/75">{t.quiz.scoreLabel}: {currentResult.score}/{currentResult.total} · {t.quiz.attempts(currentResult.attempts)}</p> : null;

  async function submit() {
    setGrading(true); setGradeError("");
    try {
      const essays = quiz.flatMap((question, index) => question.mode === "essay" ? [{ index, prompt: question.prompt, answer: answers[index], reference: question.answer, explanation: question.explanation }] : []);
      let grades: { index: number; score: number; feedback: string }[] = [];
      let essayToken: { payload: string; sig: string } | undefined;
      if (essays.length) {
        const response = await fetch("/api/quiz/grade", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ answers: essays, language: lang }) });
        const data = await response.json() as { grades?: typeof grades; token?: { payload: string; sig: string }; message?: string };
        if (!response.ok || !data.grades || data.grades.length !== essays.length) throw new Error(data.message ?? (lang === "ar" ? "تعذر تصحيح الأسئلة المقالية. حاول مرة أخرى." : "The written answers could not be graded. Please try again."));
        grades = data.grades;
        essayToken = data.token;
      }
      const gradeMap = Object.fromEntries(grades.map((grade) => [grade.index, grade]));
      const nextScore = quiz.reduce((sum, question, index) => sum + (question.mode === "essay" ? (gradeMap[index]?.score ?? 0) : answers[index] === question.answer ? 1 : 0), 0);
      setFeedback(Object.fromEntries(Object.entries(gradeMap).map(([index, grade]) => [index, grade.feedback])));
      setEssayScores(Object.fromEntries(Object.entries(gradeMap).map(([index, grade]) => [index, grade.score])));
      setPassed(record(phase, nextScore, quiz.length)); setScore(nextScore);
      void fetch("/api/assessments/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "quiz", domain, phase, mode: selectedMode, answers: Object.fromEntries(Object.entries(answers).map(([k, v]) => [String(k), v])), ...(essayToken ? { essayToken } : {}) }),
      }).then(async (res) => {
        if (!res.ok) return;
        const body = (await res.json()) as { version?: string };
        if (body.version) setProgressVersion(body.version);
      }).catch(() => {});
    } catch (error) {
      setGradeError(error instanceof Error ? error.message : "Could not grade this quiz.");
    } finally { setGrading(false); }
  }
  function retry() { setAnswers({}); setQuestionIndex(0); setScore(null); setPassed(false); setFeedback({}); setEssayScores({}); setSelectedMode("mixed"); setStarted(false); }

  return <main className="mx-auto max-w-4xl space-y-5 pb-10">
    <header className="relative overflow-hidden rounded-3xl p-6 text-white shadow-xl sm:p-8" style={{ backgroundImage: `linear-gradient(125deg, ${DOMAINS[domain].from}, ${DOMAINS[domain].to})` }}>
      <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-28 size-72 rounded-full border-[36px] border-white/5"/><div aria-hidden="true" className="pointer-events-none absolute -bottom-36 right-1/4 size-72 rounded-full bg-white/10 blur-3xl"/>
      <div className="relative"><div className="flex flex-wrap items-center justify-between gap-3"><p className="text-xs font-extrabold uppercase tracking-[0.2em] text-white/75">{t.quiz.label}</p><span className="rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-bold">{DOMAINS[domain].title}</span></div>
        <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">{t.quiz.phaseNames[phase]} <span className="text-white/75">{t.quiz.label}</span></h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-white/80">{t.quiz.instructions}</p>
        <div className="mt-5 flex flex-wrap gap-2"><span className="rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-xs font-bold">{QUIZ_QUESTION_COUNT} {t.quiz.questionsLabel}</span><span className="rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-xs font-bold">{t.quiz.passMark}</span></div>{oldResultLabel}
      </div>
    </header>

    {score === null && !started && <section className="quiz-mode-picker card rounded-3xl p-6 sm:p-8"><div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end"><div><p className="text-xs font-extrabold uppercase tracking-wider text-accent">{lang === "ar" ? "اختار طريقة التقييم" : "CHOOSE YOUR QUIZ FORMAT"}</p><h2 className="mt-1 text-xl font-extrabold">{lang === "ar" ? "تحب تجاوب إزاي؟" : "How would you like to be assessed?"}</h2><p className="mt-2 max-w-xl text-sm leading-6 text-mute">{t.quiz.oneQuestionAtTime}</p></div><span className="rounded-xl bg-tint px-3 py-2 text-xs font-bold text-mute">{QUIZ_QUESTION_COUNT} {t.quiz.questionsLabel} · 10/15 {t.quiz.minimumScore}</span></div>
      <fieldset className="mt-6 grid gap-3 sm:grid-cols-2"><legend className="sr-only">{lang === "ar" ? "نوع أسئلة الاختبار" : "Quiz question format"}</legend>{([
        { id: "mcq", title: lang === "ar" ? "اختيار من متعدد" : "Multiple choice", hint: lang === "ar" ? "اختر الإجابة الأدق من الخيارات." : "Pick the best answer from the choices." },
        { id: "truefalse", title: lang === "ar" ? "صح أو غلط" : "True or false", hint: lang === "ar" ? "قيّم كل عبارة وحدد صحتها." : "Decide whether each statement is true or false." },
        { id: "essay", title: lang === "ar" ? "إجابات مقالية" : "Written answers", hint: lang === "ar" ? "اكتب شرحك، والمساعد المحلي هيصححه على أساس المنهج." : "Explain in your own words; the local grader checks it against the course." },
        { id: "mixed", title: lang === "ar" ? "متنوع من كله" : "A mix of all three", hint: lang === "ar" ? "٥ اختيار من متعدد و٥ صح أو غلط و٥ مقالي." : "5 multiple choice, 5 true/false, and 5 written answers." },
      ] as const).map((option) => <label key={option.id} className={`quiz-mode-option group flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition ${selectedMode === option.id ? "quiz-mode-selected border-accent bg-accent/5" : "border-line hover:border-accent/40 hover:bg-tint/50"}`}><input type="radio" name="quiz-mode" value={option.id} checked={selectedMode === option.id} onChange={() => setSelectedMode(option.id)} className="mt-1 size-4 accent-[var(--accent)]"/><span className="min-w-0"><span className="block text-sm font-extrabold">{option.title}</span><span className="mt-1 block text-xs leading-5 text-mute">{option.hint}</span></span></label>)}</fieldset>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5"><div className="text-xs text-mute">{lang === "ar" ? "النجاح من ١٠ إجابات صحيحة من ١٥." : "Pass by earning at least 10 out of 15."}</div><button onClick={() => setStarted(true)} className="btn inline-flex shrink-0 items-center gap-2">{lang === "ar" ? "ابدأ الاختبار" : t.quiz.start}<span aria-hidden="true">→</span></button></div></section>}

    {started && score === null && currentQuestion && <section className="space-y-4">
      <div className="card rounded-2xl p-4 sm:p-5"><div className="flex items-center justify-between gap-3 text-sm"><span className="font-extrabold">{t.quiz.question(questionIndex + 1, quiz.length)}</span><span className="text-xs font-semibold text-mute">{t.quiz.answeredCount(answeredCount, quiz.length)}</span></div><div className="mt-3 h-2 overflow-hidden rounded-full bg-tint"><div className="h-full rounded-full bg-gradient-to-r from-accent to-sky-400 transition-[width] duration-500" style={{ width: `${progress}%` }}/></div><div className="mt-3 flex gap-1">{quiz.map((_, index) => <button key={index} type="button" aria-label={t.quiz.question(index + 1, quiz.length)} onClick={() => setQuestionIndex(index)} className={`h-1.5 flex-1 rounded-full transition ${answers[index] ? "bg-accent" : index === questionIndex ? "bg-accent/50" : "bg-line"}`}/>)}</div></div>
      <section className="card min-h-[22rem] min-w-0 rounded-3xl p-5 sm:p-8" aria-labelledby="quiz-question-title">
        <div className="flex min-w-0 items-start gap-4"><span aria-hidden="true" className="grid size-11 shrink-0 place-items-center rounded-2xl bg-accent/10 text-sm font-extrabold text-accent">{String(questionIndex + 1).padStart(2, "0")}</span><div className="min-w-0 flex-1 pt-0.5"><h2 id="quiz-question-title" className="m-0 break-words text-lg font-extrabold leading-7 sm:text-2xl sm:leading-8">{currentQuestion.prompt}</h2><p className="mt-2 text-xs font-semibold leading-5 text-mute">{t.quiz.choose}</p></div></div>
        {currentQuestion.mode === "essay" ? <label className="mt-6 block"><span className="text-sm font-bold">{lang === "ar" ? "اكتب إجابتك" : "Your answer"}</span><textarea dir={lang === "ar" ? "rtl" : "auto"} value={answers[questionIndex] ?? ""} onChange={(event) => setAnswers((current) => ({ ...current, [questionIndex]: event.target.value }))} rows={6} maxLength={4000} placeholder={lang === "ar" ? "اشرح الفكرة بأسلوبك…" : "Explain the idea in your own words…"} className="mt-2 w-full rounded-2xl border border-line bg-bg p-4 text-sm leading-7 outline-none transition focus:border-accent focus:ring-4 focus:ring-accent/10" /></label> : <fieldset className="mt-6 grid w-full min-w-0 gap-3 border-0 p-0"><legend className="sr-only">{currentQuestion.prompt} — {t.quiz.choose}</legend>{currentQuestion.options.filter(Boolean).map((option, optionIndex) => { const selected = answers[questionIndex] === option; return <label key={`${questionIndex}-${option}`} className={`group flex min-w-0 cursor-pointer items-start gap-3 rounded-2xl border p-4 text-sm leading-6 transition duration-200 ${selected ? "border-accent bg-accent/5 shadow-sm ring-2 ring-accent/10" : "border-line bg-surface hover:-translate-y-0.5 hover:border-accent/50 hover:bg-tint/60"}`}><input type="radio" name={`question-${questionIndex}`} checked={selected} onChange={() => setAnswers((current) => ({ ...current, [questionIndex]: option }))} className="mt-1 size-4 shrink-0 accent-[var(--accent)]"/><span className="grid size-6 shrink-0 place-items-center rounded-lg bg-tint text-[11px] font-extrabold text-mute transition group-hover:text-accent">{currentQuestion.mode === "truefalse" ? (option === "True" ? "✓" : "×") : String.fromCharCode(65 + optionIndex)}</span><span className="min-w-0 break-words font-medium">{currentQuestion.mode === "truefalse" ? (option === "True" ? (lang === "ar" ? "صح" : "True") : (lang === "ar" ? "غلط" : "False")) : option}</span></label>; })}</fieldset>}
      </section>
      {gradeError && <p role="alert" className="rounded-xl border border-danger/20 bg-danger/5 p-3 text-sm text-danger">{gradeError}</p>}
      <div className="flex flex-wrap items-center justify-between gap-3"><button type="button" disabled={questionIndex === 0 || grading} onClick={() => setQuestionIndex((index) => Math.max(0, index - 1))} className="btn-outline disabled:cursor-not-allowed disabled:opacity-45">← {t.quiz.previous}</button>{questionIndex < quiz.length - 1 ? <button type="button" onClick={() => setQuestionIndex((index) => Math.min(quiz.length - 1, index + 1))} className="btn inline-flex items-center gap-2">{t.quiz.next}<span aria-hidden="true">→</span></button> : <button type="button" disabled={answeredCount !== quiz.length || grading} onClick={() => void submit()} className="btn disabled:cursor-not-allowed disabled:opacity-50">{grading ? (lang === "ar" ? "بنصحح إجاباتك…" : "Grading your answers…") : `${t.quiz.submit} · ${answeredCount}/${quiz.length}`}</button>}</div>
    </section>}

    {score !== null && <section className="space-y-4"><div className={`card overflow-hidden rounded-3xl ${passed ? "border-emerald-500/30" : "border-amber-500/30"}`}><div className={`h-2 ${passed ? "bg-gradient-to-r from-emerald-400 to-teal-500" : "bg-gradient-to-r from-amber-400 to-orange-500"}`}/><div className="p-6 sm:p-8"><div className="flex flex-wrap items-start justify-between gap-4"><div><p className={`text-xs font-extrabold uppercase tracking-[0.16em] ${passed ? "text-emerald-600" : "text-amber-600"}`}>{t.quiz.label} · {t.quiz.scoreLabel}</p><h2 className="mt-2 text-2xl font-extrabold">{passed ? t.quiz.passedTitle : t.quiz.failedTitle}</h2><p className="mt-2 text-sm text-mute">{passed ? t.quiz.passedBody(score, quiz.length) : t.quiz.failedBody(score, quiz.length)}</p></div><div className="grid size-20 place-items-center rounded-full border-4 border-line bg-tint text-2xl font-extrabold">{score}<span className="text-xs text-mute">/{quiz.length}</span></div></div><div className="mt-5 flex flex-wrap gap-3">{passed ? continueLink : <button onClick={retry} className="btn">{t.quiz.retry}</button>}{back}</div></div></div>
      <details className="card rounded-2xl p-5"><summary className="cursor-pointer font-extrabold">{t.quiz.reviewTitle}</summary><ol className="mt-4 space-y-3">{quiz.map((question, index) => { const correct = question.mode === "essay" ? essayScores[index] === 1 : answers[index] === question.answer; const answerLabel = question.mode === "essay" ? answers[index] : question.mode === "truefalse" ? (answers[index] === "True" ? (lang === "ar" ? "صح" : "True") : lang === "ar" ? "غلط" : "False") : answers[index]; const correctLabel = question.mode === "truefalse" ? (question.answer === "True" ? (lang === "ar" ? "صح" : "True") : lang === "ar" ? "غلط" : "False") : question.answer; return <li key={`${index}-${question.prompt}`} className={`rounded-2xl border p-4 ${correct ? "border-emerald-500/20 bg-emerald-500/5" : "border-amber-500/20 bg-amber-500/5"}`}><div className="flex items-start gap-3"><span className={`grid size-7 shrink-0 place-items-center rounded-lg text-xs font-extrabold ${correct ? "bg-emerald-500/10 text-emerald-600" : "bg-amber-500/10 text-amber-600"}`}>{correct ? "✓" : "!"}</span><div className="min-w-0"><p className="font-bold">{question.prompt}</p><p className="mt-2 text-sm text-mute">{t.quiz.yourAnswer}: {answerLabel}</p>{question.mode === "essay" ? <p className="mt-1 text-sm font-semibold text-accent">{feedback[index]}</p> : !correct && <p className="mt-1 text-sm font-semibold text-emerald-700">{t.quiz.correctAnswer}: {correctLabel}</p>}<p className="mt-2 text-sm leading-6 text-mute">{question.explanation}</p></div></div></li>; })}</ol></details>
    </section>}
  </main>;
}
