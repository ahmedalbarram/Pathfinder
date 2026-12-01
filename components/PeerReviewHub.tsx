"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { DOMAINS } from "@/lib/config";
import { useLang } from "@/lib/i18n";
import type { DomainId } from "@/lib/types";

type PeerProject = { id: string; domain: DomainId; skillId: string; projectTitle: string; projectOption: string; summary: string; githubUrl: string | null; demoUrl: string | null; rubric: string[]; checklist: boolean[]; receivedReviews: number; createdAt: string };
type PeerReview = { id: string; ratings: number[]; feedback: string; createdAt: string };
type MyProject = { id: string; domain: DomainId; skillId: string; projectTitle: string; status: string; createdAt: string; receivedCount: number; reviewsRequired: number; reviews: PeerReview[]; feedbackLocked: boolean; reviewsUnderModeration: number };
type HubData = { reviewCredits: number; reviewsRequired: number; projects: PeerProject[]; mine: MyProject[] };

function FeedbackContent({ value, arabic }: { value: string; arabic: boolean }) {
  const sections = value.split("\n\n").map((part) => {
    const splitAt = part.indexOf("\n");
    return splitAt < 0 ? null : { title: part.slice(0, splitAt), body: part.slice(splitAt + 1) };
  }).filter((part): part is { title: string; body: string } => Boolean(part));
  if (sections.length !== 3) return <p className="mt-3 whitespace-pre-wrap text-sm leading-6">{value}</p>;
  const titles: Record<string, string> = arabic ? { "What works well:": "نقطة القوة", "Evidence from the project:": "الدليل من المشروع", "Suggested next step:": "خطوة التحسين" } : {};
  return <div className="mt-3 grid gap-2">{sections.map((section) => <div key={section.title} className="rounded-lg bg-surface/70 p-3"><p className="text-[10px] font-extrabold text-accent">{titles[section.title] ?? section.title.replace(/:$/, "")}</p><p className="mt-1 whitespace-pre-wrap text-sm leading-6">{section.body}</p></div>)}</div>;
}

export function PeerReviewHub() {
  const { lang } = useLang();
  const ar = lang === "ar";
  const [data, setData] = useState<HubData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeId, setActiveId] = useState<string | null>(null);
  const [ratings, setRatings] = useState<Record<number, number>>({});
  const [strength, setStrength] = useState("");
  const [evidence, setEvidence] = useState("");
  const [improvement, setImprovement] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [reportedIds, setReportedIds] = useState<string[]>([]);

  const refresh = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const response = await fetch("/api/peer-review/projects", { cache: "no-store" });
      const result = await response.json() as HubData & { message?: string };
      if (!response.ok) throw new Error(result.message ?? (ar ? "تعذر تحميل مراجعات المشاريع." : "Could not load project reviews."));
      setData(result);
    } catch (cause) { setError(cause instanceof Error ? cause.message : (ar ? "تعذر تحميل الصفحة." : "Could not load the page.")); }
    finally { setLoading(false); }
  }, [ar]);

  useEffect(() => { void refresh(); }, [refresh]);

  const submitReview = async (project: PeerProject) => {
    setBusy(true); setNotice(""); setError("");
    try {
      const response = await fetch(`/api/peer-review/projects/${encodeURIComponent(project.id)}/reviews`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ratings: project.rubric.map((_, index) => ratings[index] ?? 0), strength, evidence, improvement }) });
      const result = await response.json() as { message?: string };
      if (!response.ok) throw new Error(result.message ?? (ar ? "تعذر إرسال المراجعة." : "Could not submit the review."));
      setActiveId(null); setRatings({}); setStrength(""); setEvidence(""); setImprovement(""); setNotice(ar ? "وصلت مراجعتك بشكل مجهول. شكرًا لمساعدتك زميلك." : "Your anonymous review was delivered. Thanks for helping a peer.");
      await refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : (ar ? "تعذر إرسال المراجعة." : "Could not submit the review.")); }
    finally { setBusy(false); }
  };

  const reportReview = async (reviewId: string) => {
    const reason = window.prompt(ar ? "اكتب سبب الإبلاغ: مراجعة غير مفيدة أو غير مرتبطة بالمشروع، معلومات شخصية، إساءة، رسائل مزعجة، أو سبب آخر." : "Report reason: low-quality or irrelevant feedback, personal information, harassment, spam, or other.");
    if (!reason) return;
    const reasonKey = /low.?quality|useless|غير مفيد|ضعيف/i.test(reason) ? "low_quality" : /irrelevant|unrelated|غير مرتبط|مالوش علاقة/i.test(reason) ? "irrelevant" : /personal|شخص|خصوص|بيانات/i.test(reason) ? "personal_info" : /harass|abuse|إساءة|تنمر/i.test(reason) ? "harassment" : /spam|مزعج/i.test(reason) ? "spam" : "other";
    try {
      const response = await fetch("/api/peer-review/reports", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ reviewId, reason: reasonKey, details: reason.slice(0, 500) }) });
      const result = await response.json() as { message?: string };
      if (!response.ok) throw new Error(result.message ?? "Could not submit this report.");
      setReportedIds((current) => [...current, reviewId]); setNotice(ar ? "تم إرسال البلاغ لفريق المنصة." : "The report was sent to the platform team.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not submit this report."); }
  };

  if (loading) return <main className="mx-auto max-w-6xl p-6 text-sm text-mute">{ar ? "جارٍ تحميل غرفة المراجعة…" : "Loading the peer review room…"}</main>;
  if (error && !data) return <main className="mx-auto max-w-6xl space-y-4 p-6"><div role="alert" className="rounded-2xl border border-amber-500/20 bg-amber-500/10 p-5 text-sm">{error}</div>{error.toLowerCase().includes("sign in") || error.toLowerCase().includes("sign-in") || error.includes("تسجيل") ? <Link href="/login?next=%2Fpeer-review" className="btn inline-flex">{ar ? "سجّل الدخول" : "Sign in"}</Link> : <button onClick={() => void refresh()} className="btn-outline">{ar ? "حاول تاني" : "Try again"}</button>}</main>;

  return <main className="peer-review-page mx-auto max-w-6xl space-y-7 px-4 py-7 sm:px-7 sm:py-10">
    <header className="peer-review-hero relative overflow-hidden rounded-[2rem] border border-line p-6 sm:p-9"><span aria-hidden className="peer-review-orb"/><div className="relative max-w-3xl"><p className="text-xs font-extrabold uppercase tracking-[.18em] text-accent">{ar ? "تعلّموا من بعض" : "LEARN TOGETHER"}</p><h1 className="mt-2 text-3xl font-black tracking-tight sm:text-4xl">{ar ? "مراجعة المشاريع بين المتعلمين" : "Peer project reviews"}</h1><p className="mt-3 text-sm leading-7 text-mute">{ar ? "قدّم ملاحظات عملية على مشروعين لزملائك، وبعدها افتح المراجعات المكتوبة لمشروعك. أسماء أصحاب المشاريع ومراجعيها مخفية داخل المنصة." : "Give useful feedback on two peers’ projects to unlock the feedback on yours. Learner and reviewer names stay hidden inside Pathfinder."}</p><div className="mt-5 flex flex-wrap items-center gap-3"><span className="peer-review-credit rounded-xl px-4 py-3"><strong className="text-xl">{Math.min(data!.reviewCredits, data!.reviewsRequired)}/{data!.reviewsRequired}</strong><span className="ms-2 text-xs font-bold">{ar ? "مراجعتان لفتح ملاحظات مشروعك" : "peer reviews to unlock yours"}</span></span><span className="text-xs text-mute">{ar ? "لا توجد رسائل خاصة بين المراجعين." : "This is structured feedback, not private messaging."}</span></div></div></header>

    {notice && <p role="status" className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 px-4 py-3 text-sm font-semibold text-emerald-800 dark:text-emerald-200">{notice}</p>}
    {error && <p role="alert" className="rounded-xl border border-danger/20 bg-danger/5 px-4 py-3 text-sm text-danger">{error}</p>}

    <section className="space-y-4" aria-labelledby="peer-projects-title"><div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-extrabold uppercase tracking-[.15em] text-accent">01 · {ar ? "راجع مشروعًا" : "GIVE FEEDBACK"}</p><h2 id="peer-projects-title" className="mt-1 text-2xl font-black">{ar ? "مشاريع تنتظر مراجعتك" : "Projects waiting for your review"}</h2></div><span className="text-xs text-mute">{data!.projects.length} {ar ? "مشروع متاح" : "available"}</span></div>
      {data!.projects.length === 0 ? <div className="card rounded-2xl p-6 text-sm leading-6 text-mute">{ar ? "مفيش مشاريع متاحة للمراجعة دلوقتي. تقدر تقدم مشروعك، وهنعرضه على زملائك لما يدخلوا الغرفة." : "No projects are waiting right now. You can submit yours, and peers will see it when they join."}</div> : <div className="grid gap-4 lg:grid-cols-2">{data!.projects.map((project) => <article key={project.id} className="peer-project-card card rounded-2xl p-5 sm:p-6"><div className="flex items-start justify-between gap-3"><div><p className="text-[11px] font-extrabold uppercase tracking-wide text-accent">{DOMAINS[project.domain]?.title ?? project.domain} · {project.skillId}</p><h3 className="mt-1 text-lg font-extrabold">{project.projectTitle}</h3><p className="mt-1 text-xs text-mute">{ar ? "اختيار المشروع" : "Project option"}: {project.projectOption}</p></div><span className="rounded-full bg-tint px-2.5 py-1 text-[10px] font-bold text-mute">{ar ? "متعلم مجهول" : "Anonymous learner"}</span></div><p className="mt-4 whitespace-pre-wrap text-sm leading-6">{project.summary}</p><ul className="mt-4 space-y-2 rounded-xl bg-tint/60 p-4 text-xs">{project.rubric.map((criterion, index) => <li key={criterion} className="flex gap-2"><span className="text-emerald-600">{project.checklist[index] ? "✓" : "○"}</span><span>{criterion}</span></li>)}</ul><div className="mt-4 flex flex-wrap gap-3 text-xs font-bold">{project.githubUrl && <a href={project.githubUrl} target="_blank" rel="noreferrer" className="text-accent underline underline-offset-4">GitHub ↗</a>}{project.demoUrl && <a href={project.demoUrl} target="_blank" rel="noreferrer" className="text-accent underline underline-offset-4">Demo ↗</a>}</div><p className="mt-3 rounded-lg border border-amber-500/15 bg-amber-500/5 p-3 text-[11px] leading-5 text-mute">{ar ? "اسم صاحب المشروع مخفي هنا، لكن الروابط العامة قد تكشف هويته. قيّم العمل باحترام ولا تتواصل خارج المنصة." : "The learner’s name is hidden here, but public links may reveal who they are. Review respectfully and don’t contact them outside Pathfinder."}</p>
        {activeId === project.id ? <form className="mt-4 space-y-4 border-t border-line pt-4" onSubmit={(event) => { event.preventDefault(); void submitReview(project); }}><fieldset className="space-y-3"><legend className="text-sm font-extrabold">{ar ? "قيّم كل معيار من ١ إلى ٥" : "Rate each criterion from 1 to 5"}</legend>{project.rubric.map((criterion, index) => <div key={criterion} className="rounded-xl border border-line p-3"><p className="text-xs font-semibold leading-5">{criterion}</p><div className="mt-2 flex flex-wrap gap-2">{[1,2,3,4,5].map((score) => <label key={score} className={`grid size-9 cursor-pointer place-items-center rounded-lg border text-sm font-bold transition ${ratings[index] === score ? "border-accent bg-accent text-white" : "border-line bg-surface hover:border-accent"}`}><input className="sr-only" type="radio" name={`${project.id}-criterion-${index}`} value={score} checked={ratings[index] === score} onChange={() => setRatings((current) => ({ ...current, [index]: score }))}/>{score}</label>)}</div></div>)}</fieldset><p className="text-xs leading-5 text-mute">{ar ? "اكتب ملاحظاتك على المشروع نفسه: كل خانة ٢٥ حرفًا على الأقل. المراجعة المبلّغ عنها تتوقف عن احتساب الرصيد مؤقتًا حتى يراجعها الأدمن." : "Comment on the work itself. Each answer needs at least 25 characters. A reported review pauses its credit until an admin reviews it."}</p><label className="block text-sm font-bold">{ar ? "نقطة قوة محددة" : "A specific strength"}<textarea required minLength={25} maxLength={500} rows={2} value={strength} onChange={(event) => setStrength(event.target.value)} placeholder={ar ? "ما الجزء الجيد؟ اذكر شيئًا واضحًا من المشروع…" : "What works well? Point to something specific…"} className="mt-2 w-full rounded-xl border border-line bg-bg p-3 text-sm font-normal leading-6"/></label><label className="block text-sm font-bold">{ar ? "دليل من المشروع" : "Evidence from the project"}<textarea required minLength={25} maxLength={500} rows={2} value={evidence} onChange={(event) => setEvidence(event.target.value)} placeholder={ar ? "أين ظهر هذا في الملفات أو العرض أو خطوات العمل؟" : "Where did you see this in the files, demo, or process?"} className="mt-2 w-full rounded-xl border border-line bg-bg p-3 text-sm font-normal leading-6"/></label><label className="block text-sm font-bold">{ar ? "خطوة تحسين قابلة للتنفيذ" : "One actionable next step"}<textarea required minLength={25} maxLength={500} rows={2} value={improvement} onChange={(event) => setImprovement(event.target.value)} placeholder={ar ? "ما تغيير واحد محدد سيجعل المشروع أفضل؟" : "What is one concrete change that would improve the project?"} className="mt-2 w-full rounded-xl border border-line bg-bg p-3 text-sm font-normal leading-6"/></label><p className="text-[11px] leading-5 text-mute">{ar ? "ممنوع إضافة أرقام تليفون أو إيميلات أو روابط تواصل في التعليقات." : "Do not include phone numbers, email addresses, or social links in comments."}</p><div className="flex justify-end gap-2"><button type="button" onClick={() => setActiveId(null)} className="btn-outline px-3 py-2 text-xs">{ar ? "إلغاء" : "Cancel"}</button><button type="submit" disabled={busy || project.rubric.some((_, index) => !ratings[index])} className="btn px-4 py-2 text-xs disabled:opacity-50">{busy ? (ar ? "جارٍ الإرسال…" : "Submitting…") : (ar ? "أرسل المراجعة" : "Submit review")}</button></div></form> : <button type="button" onClick={() => { setActiveId(project.id); setRatings({}); setStrength(""); setEvidence(""); setImprovement(""); }} className="btn-outline mt-4 w-full">{ar ? "ابدأ مراجعة المشروع" : "Review this project"} <span aria-hidden>→</span></button>}
      </article>)}</div>}
    </section>

    <section className="space-y-4" aria-labelledby="my-peer-projects-title"><div><p className="text-xs font-extrabold uppercase tracking-[.15em] text-accent">02 · {ar ? "مشروعي" : "YOUR PROJECT"}</p><h2 id="my-peer-projects-title" className="mt-1 text-2xl font-black">{ar ? "مراجعات مشروعاتي" : "Feedback on my projects"}</h2><p className="mt-1 text-sm text-mute">{ar ? "المراجعات مجهولة، وتظهر بعد إكمال مراجعتين لمشاريع زملائك." : "Feedback is anonymous and unlocks after you complete two peer reviews."}</p></div>
      {data!.mine.length === 0 ? <div className="card rounded-2xl p-6 text-sm text-mute">{ar ? "ماطلبتش مراجعة لأي مشروع لسه. من صفحة المشروع المكتمل اضغط طلب مراجعة من زملاء." : "No peer review requests yet. Open a completed project and choose Request peer feedback."}</div> : <div className="grid gap-4 md:grid-cols-2">{data!.mine.map((project) => <article key={project.id} className="card rounded-2xl p-5"><div className="flex items-start justify-between gap-3"><div><p className="text-xs font-bold text-accent">{DOMAINS[project.domain]?.title ?? project.domain} · {project.skillId}</p><h3 className="mt-1 font-extrabold">{project.projectTitle}</h3></div><span className="rounded-full bg-tint px-2.5 py-1 text-[10px] font-bold capitalize">{project.receivedCount >= project.reviewsRequired ? (ar ? "اكتملت المراجعات" : "Reviews complete") : (ar ? "بانتظار المراجعة" : "Waiting for reviews")}</span></div><p className="mt-2 text-xs text-mute">{project.receivedCount}/{project.reviewsRequired} {ar ? "مراجعات مستلمة" : "reviews received"}</p>{project.reviewsUnderModeration > 0 && <p className="mt-3 rounded-xl border border-amber-500/15 bg-amber-500/5 p-3 text-xs leading-5 text-mute">{ar ? `في ${project.reviewsUnderModeration} مراجعة قيد المراجعة بعد بلاغ. هتظهر لو اتقبلت.` : `${project.reviewsUnderModeration} review(s) are temporarily hidden while a report is checked. They will appear if the report is dismissed.`}</p>}{project.feedbackLocked && <p className="mt-3 rounded-xl bg-accent/5 p-3 text-xs leading-5 text-mute">{ar ? `أكمل ${Math.max(0, project.reviewsRequired - data!.reviewCredits)} مراجعة أخرى لفتح ملاحظات زملائك.` : `Complete ${Math.max(0, project.reviewsRequired - data!.reviewCredits)} more peer review(s) to unlock feedback.`}</p>}{project.reviews.map((review, index) => <div key={`${project.id}-${index}`} className="mt-3 rounded-xl border border-line bg-tint/40 p-4"><p className="text-[10px] font-extrabold uppercase tracking-wide text-accent">{ar ? "مراجع مجهول" : "Anonymous peer"} · {new Date(review.createdAt).toLocaleDateString(ar ? "ar-EG" : "en-US")}</p><div className="mt-2 flex flex-wrap gap-1">{review.ratings.map((score, criterionIndex) => <span key={criterionIndex} title={project.skillId} className="rounded-md bg-surface px-2 py-1 text-[10px] font-bold">{criterionIndex + 1}: {score}/5</span>)}</div><FeedbackContent value={review.feedback} arabic={ar}/><button type="button" disabled={reportedIds.includes(review.id)} onClick={() => void reportReview(review.id)} className="mt-2 text-[10px] font-bold text-mute underline underline-offset-4 disabled:opacity-50">{reportedIds.includes(review.id) ? (ar ? "تم الإبلاغ" : "Reported") : (ar ? "الإبلاغ عن هذه المراجعة" : "Report this review")}</button></div>)}</article>)}</div>}
    </section>
    <p className="text-center text-[11px] leading-5 text-mute">{ar ? "لا تشارك بيانات شخصية أو أسرارًا أو ملفات فيها معلومات خاصة داخل المشروع أو تعليقات المراجعة." : "Keep personal information, secrets, and private files out of submitted projects and review comments."}</p>
  </main>;
}
