"use client";

import { useEffect, useState } from "react";
import { DomainBadge } from "@/components/DomainIcon";
import { DOMAINS } from "@/lib/config";
import type { DomainId, PhaseId } from "@/lib/types";

type Evidence = {
  skillId: string; title: string; phase: PhaseId | null; note: string; completedAt: number;
  githubUrl: string | null; demoUrl: string | null; checklist: { label: string; done: boolean }[]; projectOption: string | null;
  projectReview: string | null; portfolioVisible: boolean; humanReviewRequested: boolean; humanReview: string | null; humanReviewAt: number | null;
};
type PathDetail = {
  key: string;
  profile: { domain: DomainId; level: "beginner" | "intermediate"; hoursPerWeek: number; track: "undecided" | "soc" | "pentest" };
  progressPercent: number; totalSkills: number;
  skills: { id: string; title: string; phase: PhaseId; completion: Evidence | null }[];
  completed: Evidence[];
  drafts: { skillId: string; title: string; note: string; updatedAt: number; githubUrl: string | null; demoUrl: string | null; checklist: { label: string; done: boolean }[]; projectOption: string | null }[];
  savedSkills: { id: string; title: string }[];
  notes: { id: string; title: string; note: string }[];
  activity: { id: string; title: string; at: number; kind: "skill" | "quiz" | "lab" | "mission"; date: string }[];
  quizzes: { phase: PhaseId; title: string; result: { score: number; total: number; passed: boolean; attempts: number; at: number } | null }[];
};
type LearnerDetailsData = {
  learner: {
    id: string; name: string; email: string | null; photoData: string | null; createdAt: string; lastUpdatedAt: string | null; lastActivityAt: string | null;
    profile: null | { fullName: string; age: number | null; college: string | null; department: string | null; phone: string | null; linkedin: string | null; socialLinks: { label: string; url: string }[]; photoData: string | null; shareSocials: boolean; updatedAt: string };
    signInProviders: string[]; studyRoomMessages: number; portfolio: { public: boolean; slug: string | null };
    progressAvailable: boolean; overall: { trackCount: number; completedSkills: number; quizAttempts: number; projectDrafts: number };
  };
  paths: PathDetail[];
};

function date(value: string | number | null | undefined) {
  if (value == null) return "—";
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? "—" : parsed.toLocaleString();
}

function safeExternalUrl(value: string | null) {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:" ? value : null;
  } catch { return null; }
}

function EvidenceLink({ href, label }: { href: string | null; label: string }) {
  const safeHref = safeExternalUrl(href);
  if (!safeHref) return null;
  return <a href={safeHref} target="_blank" rel="noreferrer" className="font-bold text-accent underline-offset-4 hover:underline">{label} ↗</a>;
}

export function AdminLearnerDetails({ learnerId, onClose }: { learnerId: string; onClose: () => void }) {
  const [data, setData] = useState<LearnerDetailsData | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [reviewBusy, setReviewBusy] = useState<string | null>(null);
  const [reviewError, setReviewError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    fetch(`/api/admin/users/${encodeURIComponent(learnerId)}`, { cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.message ?? "Could not load this learner.");
        setData(result);
      })
      .catch((reason: unknown) => { if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : "Could not load this learner."); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [learnerId]);

  const saveHumanReview = async (event: React.FormEvent<HTMLFormElement>, skillId: string) => {
    event.preventDefault(); setReviewBusy(skillId); setReviewError("");
    const feedback = String(new FormData(event.currentTarget).get("feedback") ?? "");
    try {
      const response = await fetch(`/api/admin/users/${encodeURIComponent(learnerId)}/project-review`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ skillId, feedback }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message ?? "Could not save this review.");
      const reviewedAt = Date.now();
      setData((current) => current ? { ...current, paths: current.paths.map((path) => ({ ...path, skills: path.skills.map((skill) => skill.id === skillId && skill.completion ? { ...skill, completion: { ...skill.completion, humanReview: feedback, humanReviewAt: reviewedAt } } : skill) })) } : current);
    } catch (cause) { setReviewError(cause instanceof Error ? cause.message : "Could not save this review."); }
    finally { setReviewBusy(null); }
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  return <div className="admin-modal-backdrop fixed inset-0 z-[80] flex items-end justify-center bg-slate-950/65 p-0 backdrop-blur-sm sm:items-center sm:p-5" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <section role="dialog" aria-modal="true" aria-labelledby="learner-detail-title" className="admin-detail-panel max-h-[96dvh] w-full max-w-5xl overflow-hidden rounded-t-3xl border border-line bg-bg shadow-2xl sm:rounded-3xl">
      <header className="admin-detail-header flex items-center justify-between gap-4 border-b border-line bg-surface px-5 py-4 sm:px-7"><div><p className="text-[10px] font-black uppercase tracking-[.2em] text-accent">Private admin view</p><h2 id="learner-detail-title" className="mt-1 text-xl font-black sm:text-2xl">Learner activity & profile</h2></div><button type="button" onClick={onClose} aria-label="Close learner details" className="admin-close-button grid size-10 shrink-0 place-items-center rounded-xl border border-line text-xl text-mute transition hover:bg-tint hover:text-ink">×</button></header>
      <div className="admin-detail-content max-h-[calc(96dvh-74px)] overflow-y-auto p-4 sm:p-7">
        {loading && <div role="status" className="admin-detail-loading grid min-h-64 place-items-center text-sm font-semibold text-mute"><div className="text-center"><span className="admin-loading-ring mx-auto mb-4 block size-11 rounded-full border-[3px] border-accent/20 border-t-accent"/><span>Loading learner record…</span></div></div>}
        {error && <p role="alert" className="rounded-2xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-700 dark:text-red-300">{error}</p>}
        {!loading && data && <div className="space-y-6">
          <section className="admin-learner-identity flex flex-wrap items-center gap-4 rounded-2xl border border-line bg-surface p-4 sm:p-5">
            {data.learner.photoData ? <img src={data.learner.photoData} alt="" className="size-16 rounded-2xl border border-line object-cover" /> : <div className="grid size-16 place-items-center rounded-2xl bg-accent/10 text-2xl font-black text-accent">{data.learner.name.slice(0, 1).toUpperCase()}</div>}
            <div className="min-w-0 flex-1"><h3 className="truncate text-xl font-black">{data.learner.name}</h3><p className="mt-1 truncate text-sm text-mute">{data.learner.email ?? "No email on account"}</p><p className="mt-1 text-xs text-mute">Joined {date(data.learner.createdAt)} · Last activity {date(data.learner.lastActivityAt)} · Progress saved {date(data.learner.lastUpdatedAt)}</p></div>
            <span className="rounded-full bg-emerald-500/10 px-3 py-1.5 text-xs font-extrabold text-emerald-700 dark:text-emerald-300">Learner · USER</span>
          </section>

          <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {[["Tracks", data.learner.overall.trackCount], ["Completed skills", data.learner.overall.completedSkills], ["Quiz attempts", data.learner.overall.quizAttempts], ["Project drafts", data.learner.overall.projectDrafts]].map(([label, value], index) => <article key={label} className="admin-detail-stat rounded-2xl border border-line bg-surface p-4" style={{ animationDelay: `${index * 65}ms` }}><p className="text-xs font-semibold text-mute">{label}</p><p className="mt-2 text-2xl font-black tabular-nums">{Number(value).toLocaleString()}</p></article>)}
          </section>

          <section className="admin-detail-section rounded-2xl border border-line bg-surface p-5 sm:p-6"><p className="admin-section-kicker">Account</p><h3 className="mt-1 text-lg font-extrabold">Profile & account</h3><div className="mt-5 grid gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
            {[ ["Full name", data.learner.profile?.fullName], ["Age", data.learner.profile?.age], ["University / college", data.learner.profile?.college], ["Department / major", data.learner.profile?.department], ["Phone", data.learner.profile?.phone], ["Sign-in providers", data.learner.signInProviders.join(", ") || "Email & password"], ["Profile updated", data.learner.profile?.updatedAt ? date(data.learner.profile.updatedAt) : "Profile not completed"], ["Study room messages", data.learner.studyRoomMessages], ["Portfolio visibility", data.learner.portfolio.public ? "Public" : "Private"] ].map(([label, value]) => <div key={String(label)} className="min-w-0"><p className="text-[11px] font-bold uppercase tracking-wide text-mute">{label}</p><p className="mt-1 break-words text-sm font-semibold">{value == null || value === "" ? "—" : String(value)}</p></div>)}
            {safeExternalUrl(data.learner.profile?.linkedin ?? null) && <div><p className="text-[11px] font-bold uppercase tracking-wide text-mute">LinkedIn</p><a href={safeExternalUrl(data.learner.profile?.linkedin ?? null)!} target="_blank" rel="noreferrer" className="mt-1 block break-all text-sm font-semibold text-accent hover:underline">{data.learner.profile?.linkedin}</a></div>}
            {data.learner.profile?.socialLinks.map((item) => { const href = safeExternalUrl(item.url); return href && <div key={`${item.label}-${item.url}`}><p className="text-[11px] font-bold uppercase tracking-wide text-mute">{item.label}</p><a href={href} target="_blank" rel="noreferrer" className="mt-1 block break-all text-sm font-semibold text-accent hover:underline">{item.url}</a></div>; })}
          </div>{data.learner.portfolio.slug && <p className="mt-4 text-xs text-mute">Portfolio slug: <span className="font-bold text-ink">{data.learner.portfolio.slug}</span> · {data.learner.profile?.shareSocials ? "Social links are shared publicly" : "Social links are private"}</p>}</section>

          {!data.learner.progressAvailable && <section className="admin-empty-progress rounded-2xl border border-dashed border-line bg-surface p-8 text-center text-sm text-mute"><span className="admin-empty-progress-icon mx-auto mb-3 grid size-12 place-items-center rounded-2xl bg-accent/10 text-xl text-accent">◌</span>No saved learning progress is available for this account yet.</section>}
          {data.paths.map((path, pathIndex) => <section key={path.key} className="admin-path-card overflow-hidden rounded-2xl border border-line bg-surface" style={{ animationDelay: `${pathIndex * 100}ms` }}>
            <header className="admin-path-header flex flex-wrap items-center gap-3 border-b border-line p-5 sm:p-6"><DomainBadge id={path.profile.domain} size="size-12" /><div className="min-w-0 flex-1"><p className="admin-section-kicker">Learning path {pathIndex + 1}</p><h3 className="truncate text-xl font-black">{DOMAINS[path.profile.domain].title}</h3><p className="mt-1 text-xs text-mute">{path.profile.level} level · {path.profile.hoursPerWeek} hours/week · {path.profile.track} focus</p></div><strong className="admin-path-percent text-2xl font-black text-accent">{path.progressPercent}%</strong></header>
            <div className="space-y-6 p-5 sm:p-6">
              <div><div className="mb-2 flex justify-between text-xs font-bold"><span>Track progress</span><span>{path.skills.filter((skill) => skill.completion).length} / {path.totalSkills} skills completed</span></div><div className="admin-progress-track h-2 overflow-hidden rounded-full bg-tint"><div className="admin-progress-fill h-full rounded-full bg-gradient-to-r from-indigo-500 to-cyan-500" style={{ width: `${path.progressPercent}%` }} /></div></div>
              <div><div className="admin-subsection-heading"><span>01</span><div><h4 className="font-extrabold">Quiz results by phase</h4><p>Scores, attempts and pass status</p></div></div><div className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">{path.quizzes.map((quiz, quizIndex) => <article key={quiz.phase} className="admin-quiz-card rounded-xl border border-line p-3" style={{ animationDelay: `${quizIndex * 45}ms` }}><p className="text-xs font-bold">{quiz.title}</p>{quiz.result ? <><p className="mt-2 text-lg font-black">{quiz.result.score}/{quiz.result.total} <span className={`text-xs ${quiz.result.passed ? "text-emerald-600" : "text-amber-600"}`}>{quiz.result.passed ? "Passed" : "Not passed"}</span></p><p className="mt-1 text-[11px] text-mute">{quiz.result.attempts} attempts · {date(quiz.result.at)}</p></> : <p className="mt-2 text-xs text-mute">Not attempted</p>}</article>)}</div></div>
              <div><div className="admin-subsection-heading"><span>02</span><div><h4 className="font-extrabold">Skills & completed work</h4><p>Step-by-step progress through this track</p></div></div><div className="admin-skill-list mt-3 space-y-2">{path.skills.map((skill) => <article key={skill.id} className="admin-skill-card rounded-xl border border-line p-3 sm:p-4"><div className="flex flex-wrap items-center justify-between gap-2"><div><p className="font-bold">{skill.title}</p><p className="mt-0.5 text-[11px] capitalize text-mute">{skill.phase.replace("_", " ")}</p></div><span className={`rounded-full px-2.5 py-1 text-[10px] font-extrabold ${skill.completion ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300" : "bg-tint text-mute"}`}>{skill.completion ? `Completed · ${date(skill.completion.completedAt)}` : "Not completed"}</span></div>{skill.completion && <div className="mt-3 space-y-2 border-t border-line pt-3">{skill.completion.note && <p className="whitespace-pre-wrap text-sm leading-6">{skill.completion.note}</p>}{skill.completion.projectOption && <p className="text-xs text-mute">Project: <strong className="text-ink">{skill.completion.projectOption}</strong></p>}<div className="flex flex-wrap gap-4 text-xs"><EvidenceLink href={skill.completion.githubUrl} label="GitHub"/><EvidenceLink href={skill.completion.demoUrl} label="Demo / case study"/>{skill.completion.portfolioVisible && <span className="text-emerald-600">Shown in portfolio</span>}</div>{skill.completion.checklist.length > 0 && <ul className="admin-checklist space-y-1 rounded-lg bg-tint p-3 text-xs">{skill.completion.checklist.map((item, index) => <li key={`${skill.id}-criterion-${index}`} className={item.done ? "text-emerald-700 dark:text-emerald-300" : "text-mute"}>{item.done ? "✓" : "○"} {item.label}</li>)}</ul>}{skill.completion.projectReview && <details className="text-xs"><summary className="cursor-pointer font-bold text-accent">AI project review</summary><p className="mt-2 whitespace-pre-wrap leading-5 text-mute">{skill.completion.projectReview}</p></details>}{skill.completion.humanReviewRequested && <section className="rounded-xl border border-accent/20 bg-accent/5 p-3"><p className="text-xs font-extrabold">Human review requested</p>{skill.completion.humanReview && <div className="mt-2 whitespace-pre-wrap rounded-lg bg-surface p-3 text-sm leading-5">{skill.completion.humanReview}<p className="mt-2 text-[10px] text-mute">Saved {date(skill.completion.humanReviewAt)}</p></div>}<form className="mt-3 space-y-2" onSubmit={(event) => void saveHumanReview(event, skill.id)}><label className="sr-only" htmlFor={`human-review-${skill.id}`}>Write feedback for {skill.title}</label><textarea id={`human-review-${skill.id}`} name="feedback" required minLength={20} maxLength={3000} defaultValue={skill.completion.humanReview ?? ""} rows={3} className="w-full rounded-lg border border-line bg-bg p-3 text-sm" placeholder="Write practical feedback against the project's acceptance criteria…"/><div className="flex items-center justify-between gap-3"><p role="alert" className="text-xs text-danger">{reviewError}</p><button disabled={reviewBusy === skill.id} className="btn px-3 py-2 text-xs">{reviewBusy === skill.id ? "Saving…" : "Save human feedback"}</button></div></form></section>}</div>}</article>)}</div></div>
              {path.drafts.length > 0 && <div><div className="admin-subsection-heading"><span>03</span><div><h4 className="font-extrabold">Saved project drafts</h4><p>Work in progress and saved evidence</p></div></div><div className="mt-3 grid gap-3 md:grid-cols-2">{path.drafts.map((draft) => <article key={draft.skillId} className="admin-project-card rounded-xl border border-dashed p-4"><p className="font-bold">{draft.title}</p><p className="mt-1 text-[11px] text-mute">Saved {date(draft.updatedAt)}{draft.projectOption ? ` · ${draft.projectOption}` : ""}</p>{draft.note && <p className="mt-3 whitespace-pre-wrap text-sm leading-6">{draft.note}</p>}<div className="mt-3 flex flex-wrap gap-4 text-xs"><EvidenceLink href={draft.githubUrl} label="GitHub"/><EvidenceLink href={draft.demoUrl} label="Demo / case study"/></div><ul className="admin-checklist mt-3 space-y-1 rounded-lg bg-tint p-3 text-xs">{draft.checklist.map((item, index) => <li key={`${draft.skillId}-draft-criterion-${index}`} className={item.done ? "text-emerald-700 dark:text-emerald-300" : "text-mute"}>{item.done ? "✓" : "○"} {item.label}</li>)}</ul></article>)}</div></div>}
              {path.notes.length > 0 && <details className="admin-collapsible"><summary className="cursor-pointer font-extrabold">Learner notes ({path.notes.length})</summary><div className="mt-3 grid gap-2 md:grid-cols-2">{path.notes.map((note) => <article key={note.id} className="rounded-xl bg-tint p-3"><p className="text-xs font-bold">{note.title}</p><p className="mt-2 whitespace-pre-wrap text-sm leading-6">{note.note}</p></article>)}</div></details>}
              {path.savedSkills.length > 0 && <p className="text-xs text-mute">Saved for review: {path.savedSkills.map((skill) => skill.title).join(" · ")}</p>}
              <details className="admin-collapsible"><summary className="cursor-pointer font-extrabold">Learning activity ({path.activity.length})</summary><ol className="admin-activity-list mt-3 space-y-2">{path.activity.map((item) => <li key={`${item.id}-${item.at}`} className="flex flex-wrap justify-between gap-2 rounded-lg bg-tint px-3 py-2 text-xs"><span><strong className="capitalize">{item.kind}</strong> · {item.title}</span><time className="text-mute">{date(item.at)}</time></li>)}</ol></details>
            </div>
          </section>)}
          <p className="text-center text-[11px] leading-5 text-mute">Account passwords, password hashes, reset tokens and OAuth access tokens are never included in this view.</p>
        </div>}
      </div>
    </section>
  </div>;
}
