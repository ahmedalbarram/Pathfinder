"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { DOMAINS } from "@/lib/config";
import { fullPlan, type PathProgress } from "@/lib/store";
import type { PhaseId } from "@/lib/types";

type Props = {
  paths: Record<string, PathProgress>;
  activePathKey: string | null;
  onSelectPath: (key: string) => void;
  arabic?: boolean;
};

const PHASE_IDS: PhaseId[] = ["foundations", "practice", "specialization", "portfolio"];

export function ResumeLearningAssistant({ paths, activePathKey, onSelectPath, arabic = false }: Props) {
  const [minutes, setMinutes] = useState(15);
  const recommendation = useMemo(() => {
    const entries = Object.entries(paths);
    const latest = entries.flatMap(([key, path]) => path.activity.map((item) => ({ key, path, item })))
      .sort((a, b) => b.item.at - a.item.at)[0];
    const fallbackKey = activePathKey && paths[activePathKey] ? activePathKey : entries[0]?.[0];
    const key = latest?.key ?? fallbackKey;
    if (!key) return null;
    const path = paths[key];
    if (!path) return null;

    const plan = fullPlan(path.profile);
    if (!plan.length) return null;
    const lastSkillId = latest?.key === key
      ? plan.find((skill) => skill.id === (latest.item.kind === "lab" ? latest.item.id.replace(/^lab:/, "") : latest.item.kind === "skill" ? latest.item.id : ""))?.id
      : undefined;
    const doneIndex = lastSkillId ? plan.findIndex((skill) => skill.id === lastSkillId) : -1;

    // A failed phase quiz is the clearest signal for a refresher. Otherwise use the
    // learner's most recent unfinished skill, then fall back to the next incomplete item.
    const failedPhase = Object.entries(path.quizResults)
      .filter(([, result]) => result && !result.passed)
      .sort((a, b) => (b[1]?.at ?? 0) - (a[1]?.at ?? 0))[0]?.[0] as PhaseId | undefined;
    const lowLab = Object.entries(path.labResults)
      .filter(([id, result]) => !path.completed[id] && result.total > 0 && result.bestScore / result.total < 0.7)
      .sort((a, b) => b[1].updatedAt - a[1].updatedAt)[0]?.[0];
    const reviewSkill = failedPhase
      ? plan.find((skill) => skill.phase === failedPhase)
      : lowLab ? plan.find((skill) => skill.id === lowLab) : undefined;
    const staleDraft = Object.entries(path.drafts)
      .filter(([id, draft]) => !path.completed[id] && Date.now() - draft.updatedAt >= 86_400_000)
      .sort((a, b) => b[1].updatedAt - a[1].updatedAt)[0];
    const draftSkill = staleDraft ? plan.find((skill) => skill.id === staleDraft[0]) : undefined;
    const unfinishedLastSkill = latest?.item.kind === "lab" && lastSkillId && !path.completed[lastSkillId]
      ? plan.find((skill) => skill.id === lastSkillId)
      : undefined;
    const nextSkill = doneIndex >= 0
      ? plan.slice(doneIndex + 1).find((skill) => !path.completed[skill.id])
      : undefined;
    const target = reviewSkill ?? draftSkill ?? unfinishedLastSkill ?? nextSkill ?? plan.find((skill) => !path.completed[skill.id]) ?? plan[0];
    const track = DOMAINS[path.profile.domain]?.title ?? path.profile.domain;
    const daysAway = latest ? Math.max(0, Math.floor((Date.now() - latest.item.at) / 86_400_000)) : 0;

    let reviewTitle: string | undefined;
    if (reviewSkill) {
      reviewTitle = reviewSkill.title;
    } else if (target.topics?.[0]) {
      reviewTitle = target.topics[0];
    } else {
      reviewTitle = target.title;
    }

    const shouldRescue = daysAway >= 3 || Boolean(reviewSkill || draftSkill);
    if (!shouldRescue) return null;
    const resource = target.resources.find((item) => item.url.startsWith("https://")) ?? target.resources[0];
    const resumeHref = failedPhase ? `/tracks/${path.profile.domain}/quiz/${failedPhase}` : `/skills/${target.id}`;
    return { key, path, target, track, latest, daysAway, reviewTitle, isReview: Boolean(reviewSkill), resource, resumeHref, hasDraft: Boolean(draftSkill), failedQuiz: Boolean(failedPhase) };
  }, [paths, activePathKey]);

  if (!recommendation) return null;
  const { key, path, target, track, latest, daysAway, reviewTitle, isReview, resource, resumeHref, hasDraft, failedQuiz } = recommendation;
  const ar = arabic;
  const date = latest ? new Date(latest.item.at).toLocaleDateString(ar ? "ar-EG" : "en-US", { month: "short", day: "numeric" }) : null;
  const bookendMinutes = Math.max(2, Math.round(minutes * 0.2));
  const mainMinutes = minutes - bookendMinutes * 2;
  const targetPhaseIndex = PHASE_IDS.indexOf(target.phase);

  return (
    <section className="resume-assistant card" aria-labelledby="resume-assistant-title" style={{ "--resume-from": DOMAINS[path.profile.domain]?.from ?? "#4f46e5", "--resume-to": DOMAINS[path.profile.domain]?.to ?? "#06b6d4" } as React.CSSProperties}>
      <div className="resume-assistant-glow" aria-hidden />
      <div className="resume-assistant-content">
        <div className="resume-assistant-topline">
          <span className="resume-assistant-icon" aria-hidden>✦</span>
          <span className="resume-assistant-eyebrow">{ar ? "مساعد استئناف التعلّم" : "RESUME LEARNING ASSISTANT"}</span>
          {daysAway >= 3 && <span className="resume-assistant-return">{ar ? "أهلًا بعودتك" : "WELCOME BACK"}</span>}
        </div>
        <div className="resume-assistant-grid">
          <div className="resume-assistant-main">
            <p className="resume-assistant-track">{track}</p>
            <h2 id="resume-assistant-title">{daysAway >= 3 ? (ar ? "نرجع للمسار خطوة صغيرة؟" : "Ready for a small restart?") : (ar ? "نحل الجزء اللي عطّلك؟" : "Let’s work through the sticking point")}</h2>
            <p className="resume-assistant-copy">
              {latest
                ? (ar ? `آخر نشاط لك كان ${latest.item.title}${date ? ` · ${date}` : ""}. جهزنا لك جلسة قصيرة ترجعك للمسار.` : `Your last activity was ${latest.item.title}${date ? ` · ${date}` : ""}. Here’s a short session to get you moving again.`)
                : failedQuiz ? (ar ? "تعطّل اختبار مرحلة. راجع نقطة واحدة، وبعدها ارجع للاختبار." : "A phase quiz needs another attempt. Review one topic, then retry it.")
                : hasDraft ? (ar ? "عندك مشروع محفوظ من فترة. نكمل جزء صغير منه بدل ما نبدأ من جديد." : "You have a saved project draft. Pick up one small piece instead of starting over.")
                : (ar ? "جهزنا لك جلسة قصيرة ترجعك للمسار." : "Here’s a short session to help you restart.")}
            </p>
            <div className="resume-review-box">
              <span className="resume-review-mark" aria-hidden>{isReview ? "↺" : "◎"}</span>
              <div><span className="resume-review-label">{isReview ? (ar ? "تستحق مراجعة" : "WORTH A REFRESHER") : (ar ? "راجع بسرعة" : "QUICK RECAP")}</span><strong>{reviewTitle}</strong></div>
            </div>
            <div className="resume-assistant-actions">
              <Link href={resumeHref} onClick={() => { if (activePathKey !== key) onSelectPath(key); }} className="resume-start-button">
                {failedQuiz ? (ar ? "ارجع للاختبار" : "Retry the quiz") : hasDraft ? (ar ? "كمّل المشروع" : "Continue the project") : (ar ? "ابدأ الجلسة" : "Start this session")}<span aria-hidden>{ar ? "←" : "→"}</span>
              </Link>
              {targetPhaseIndex >= 0 && <span className="resume-step-hint">{ar ? `الخطوة التالية · ${target.title}` : `Next step · ${target.title}`}</span>}
            </div>
          </div>
          <aside className="resume-session-plan" aria-label={ar ? "خطة الجلسة القصيرة" : "Short session plan"}>
            <div className="resume-session-heading"><div><span>{ar ? "خطة سريعة" : "QUICK SESSION"}</span><strong>{minutes} {ar ? "دقيقة" : "min"}</strong></div><span className="resume-session-clock" aria-hidden>◷</span></div>
            <div className="resume-duration-picker" role="group" aria-label={ar ? "مدة الجلسة" : "Session length"}>
              {[10, 15, 25].map((value) => <button type="button" key={value} aria-pressed={minutes === value} onClick={() => setMinutes(value)}>{value}</button>)}
            </div>
            <ol className="resume-session-steps">
              <li><span>01</span><div><strong>{ar ? "استرجع الفكرة" : "Recall the idea"}</strong><small>{ar ? `${bookendMinutes} دقائق · اقرأ ملاحظاتك أو عنوان الدرس` : `${bookendMinutes} min · revisit your notes or lesson`}</small></div></li>
              <li><span>02</span><div><strong>{ar ? (isReview ? "راجع النقطة الأضعف" : "تعلّم وطبّق") : (isReview ? "Refresh the tricky part" : "Learn and practice")}</strong><small>{ar ? `${mainMinutes} دقائق · ${target.title}` : `${mainMinutes} min · ${target.title}`}</small></div></li>
              <li><span>03</span><div><strong>{ar ? "ثبّت اللي اتعلمته" : "Make it stick"}</strong><small>{ar ? `${bookendMinutes} دقائق · دوّن خلاصة أو مثالًا` : `${bookendMinutes} min · write one takeaway or example`}</small></div></li>
            </ol>
            {resource && <a href={resource.url} target="_blank" rel="noreferrer" className="resume-backup-resource"><span><small>{ar ? "لو احتجت شرحًا بديلًا" : "BACKUP RESOURCE"}</small><strong>{resource.title}</strong></span><span aria-hidden>↗</span></a>}
          </aside>
        </div>
      </div>
    </section>
  );
}
