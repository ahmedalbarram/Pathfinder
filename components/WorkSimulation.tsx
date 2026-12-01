"use client";

import { useState } from "react";
import { useLang } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import { setProgressVersion } from "@/lib/progress-version";
import { getWorkSimulation } from "@/lib/content/simulations";
import type { Skill } from "@/lib/types";

export function WorkSimulation({ skill }: { skill: Skill }) {
  const { lang } = useLang();
  const ar = lang === "ar";
  const savedResult = useStore((state) => state.missionResults?.[skill.id]);
  const recordMissionResult = useStore((state) => state.recordMissionResult);
  const [choice, setChoice] = useState<number | null>(null);
  const simulation = getWorkSimulation(skill.id, skill.domain);
  const correct = choice === simulation.best;
  return <section className="card overflow-hidden rounded-3xl border-accent/20" aria-labelledby="simulation-title">
    <div className="border-b border-line bg-gradient-to-r from-accent/10 via-surface to-sky-500/10 p-5 sm:p-6">
      <p className="text-xs font-extrabold uppercase tracking-[.16em] text-accent">{ar ? "مهمة من واقع الشغل · دقيقتان" : "TRACK MISSION · 2 MINUTES"}</p>
      <h2 id="simulation-title" className="mt-1 text-xl font-extrabold">{ar ? "مهمة عملية" : "A day on the job"}</h2>
      <p className="mt-2 text-sm leading-6 text-mute">{ar ? <>موقف مرتبط بمهارة <strong>{skill.title}</strong>. اختار أول تصرف هتعمله.</> : <>A workplace situation connected to <strong>{skill.title}</strong>. Choose the first action you would take.</>}</p>
    </div>
    <div className="space-y-4 p-5 sm:p-6">
      <p className="text-[11px] font-bold text-accent">{ar ? "تركيز المهمة" : "MISSION FOCUS"} · {skill.topics?.[0] ?? skill.title}</p>
      <div className="rounded-2xl bg-tint p-4"><p className="text-[10px] font-extrabold uppercase tracking-wide text-accent">{ar ? "الموقف" : "THE SITUATION"}</p><p className="mt-1 text-sm font-semibold leading-6">{simulation.scene}</p></div>
      <div className="rounded-xl border border-line p-3"><p className="text-[10px] font-extrabold uppercase tracking-wide text-accent">{ar ? "معيار النجاح" : "SUCCESS STANDARD"}</p><p className="mt-1 text-xs leading-5 text-mute">{skill.outcome ?? skill.summary}</p></div>
      {savedResult && <p className="text-[11px] font-semibold text-mute">{ar ? `أفضل نتيجة محفوظة: ${savedResult.passed ? "اكتملت" : "تحتاج مراجعة"} · ${savedResult.attempts} محاولات` : `Best recorded result: ${savedResult.passed ? "completed" : "retry recommended"} · ${savedResult.attempts} attempt${savedResult.attempts === 1 ? "" : "s"}`}</p>}
      <div className="grid gap-2">{simulation.choices.map((option, index) => <button key={option} type="button" disabled={choice !== null} onClick={() => { setChoice(index); recordMissionResult(skill.id, index, index === simulation.best); void fetch("/api/assessments/submit", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind: "mission", skillId: skill.id, choice: index }) }).then(async (res) => { if (!res.ok) return; const body = (await res.json()) as { version?: string }; if (body.version) setProgressVersion(body.version); }).catch(() => {}); }} className={`rounded-xl border p-3 text-start text-sm leading-6 transition ${choice === index ? (correct ? "border-emerald-500 bg-emerald-500/10" : "border-amber-500 bg-amber-500/10") : choice !== null && index === simulation.best ? "border-emerald-500/50 bg-emerald-500/5" : "border-line hover:-translate-y-0.5 hover:border-accent/50 hover:bg-tint"}`}><span className="me-2 font-extrabold text-accent">{String.fromCharCode(65 + index)}.</span>{option}</button>)}</div>
      {choice !== null && <div role="status" className={`rounded-xl p-4 text-sm leading-6 ${correct ? "bg-emerald-500/10 text-emerald-800 dark:text-emerald-200" : "bg-amber-500/10 text-amber-900 dark:text-amber-100"}`}><strong>{correct ? (ar ? "قرار مناسب." : "Good call.") : (ar ? "راجع معيار النجاح." : "Consider this approach.")}</strong> {simulation.why}<p className="mt-2 text-xs font-semibold">{ar ? "المعيار اللي طبقته: اجمع دليلًا، قيّم النطاق، وبعدها اختار خطوة آمنة وواضحة." : "Applied standard: use evidence, understand scope, then choose a safe and clear next step."}</p></div>}
      {choice !== null && !correct && <button type="button" onClick={() => setChoice(null)} className="text-sm font-bold text-accent underline underline-offset-4">{ar ? "حاول تاني" : "Try again"}</button>}
      {choice !== null && <p className="text-[11px] text-mute">{ar ? "المهمة تدريبية ولا تغيّر نسبة إكمال التراك." : "This is a practice mission and does not change your track completion percentage."}</p>}
    </div>
  </section>;
}
