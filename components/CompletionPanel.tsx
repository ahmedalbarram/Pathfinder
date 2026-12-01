"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useStore } from "@/lib/store";
import { fullPlan } from "@/lib/store";
import { useHydrated } from "@/lib/hooks";
import { activePhases, phaseUnlocked } from "@/lib/course-progress";
import { QUIZZES } from "@/lib/content/quizzes";
import type { Skill } from "@/lib/types";

const MIN_LENGTH = 20;
const PROJECT_SUMMARY_MIN_LENGTH = 60;
const PROJECT_STAGES = [
  { id: "idea", title: "Idea & scope", hint: "Choose one project and define the goal." },
  { id: "draft", title: "First version", hint: "Build a rough result and collect evidence." },
  { id: "review", title: "Review", hint: "Check the rubric and ask for feedback." },
  { id: "delivery", title: "Final delivery", hint: "Polish links, protect private data, and submit." },
] as const;
type ProjectStage = (typeof PROJECT_STAGES)[number]["id"];

function validUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

function validGithubUrl(value: string): boolean {
  if (!validUrl(value)) return false;
  const hostname = new URL(value).hostname.toLowerCase();
  return hostname === "github.com" || hostname.endsWith(".github.com");
}

export function CompletionPanel({ skill }: { skill: Skill }) {
  const router = useRouter();
  const hydrated = useHydrated();
  const completion = useStore((s) => s.completed[skill.id]);
  const profile = useStore((s) => s.profile);
  const quizResults = useStore((s) => s.quizResults);
  const hasPlan = profile !== null && profile.domain === skill.domain;
  const unlocked = hasPlan && phaseUnlocked(profile, skill.phase, quizResults);
  const complete = useStore((s) => s.complete);
  const undo = useStore((s) => s.undo);
  const savedDraft = useStore((s) => s.drafts[skill.id]);
  const saveDraft = useStore((s) => s.saveDraft);
  const updateCompletion = useStore((s) => s.updateCompletion);
  const [draftSaved, setDraftSaved] = useState(false);
  const [note, setNote] = useState("");
  const [githubUrl, setGithubUrl] = useState("");
  const [demoUrl, setDemoUrl] = useState("");
  const [checklist, setChecklist] = useState<boolean[]>([]);
  const [projectLinksVerified, setProjectLinksVerified] = useState(false);
  const [selectedOptionId, setSelectedOptionId] = useState("");
  const [reviewBusy, setReviewBusy] = useState(false);
  const [reviewError, setReviewError] = useState("");
  const [projectReview, setProjectReview] = useState("");
  const [projectStage, setProjectStage] = useState<ProjectStage>("idea");
  const [peerReviewBusy, setPeerReviewBusy] = useState(false);
  const [peerReviewNotice, setPeerReviewNotice] = useState("");
  const [humanReviewRequested, setHumanReviewRequested] = useState(false);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState("");
  const project = skill.project;
  const selectedProject = project?.options.find((option) => option.id === selectedOptionId) ?? project?.options[0];
  const projectEvidenceComplete = Boolean(
    selectedProject &&
    (completion?.projectOptionId ?? project?.options[0]?.id) === selectedProject.id &&
    completion?.checklist?.length === selectedProject.checklist.length &&
    completion.checklist.every(Boolean) &&
    completion.projectLinksVerified !== false &&
    (completion.githubUrl || completion.demoUrl),
  );

  useEffect(() => {
    if (completion) {
      setNote(completion.note);
      setProjectReview(completion.projectReview ?? "");
      setProjectStage("delivery");
      setHumanReviewRequested(completion.humanReviewRequested ?? false);
      setGithubUrl(completion.githubUrl ?? "");
      setDemoUrl(completion.demoUrl ?? "");
      setProjectLinksVerified(completion.projectLinksVerified !== false);
      const optionId = completion.projectOptionId ?? project?.options[0]?.id ?? "";
      setSelectedOptionId(optionId);
      const option = project?.options.find((item) => item.id === optionId) ?? project?.options[0];
      setChecklist(completion.checklist ?? option?.checklist.map(() => false) ?? []);
    } else if (savedDraft) {
      setNote(savedDraft.note);
      setProjectReview(savedDraft.projectReview ?? "");
      setProjectStage(savedDraft.projectStage ?? "idea");
      setHumanReviewRequested(false);
      setGithubUrl(savedDraft.githubUrl);
      setDemoUrl(savedDraft.demoUrl);
      setProjectLinksVerified(savedDraft.projectLinksVerified ?? false);
      const optionId = savedDraft.projectOptionId ?? project?.options[0]?.id ?? "";
      setSelectedOptionId(optionId);
      const option = project?.options.find((item) => item.id === optionId) ?? project?.options[0];
      setChecklist(savedDraft.checklist.length === option?.checklist.length ? savedDraft.checklist : option?.checklist.map(() => false) ?? []);
    } else {
      setNote(""); setProjectReview(""); setProjectStage("idea"); setGithubUrl(""); setDemoUrl(""); setProjectLinksVerified(false); setHumanReviewRequested(false); setSelectedOptionId(project?.options[0]?.id ?? ""); setChecklist(project?.options[0]?.checklist.map(() => false) ?? []);
    }
  }, [completion, savedDraft, project, skill.id]);

  useEffect(() => {
    if (!hydrated || completion || !project || !note.trim() && !githubUrl.trim() && !demoUrl.trim() && !checklist.some(Boolean) && !selectedOptionId) return;
    const timer = window.setTimeout(() => {
      saveDraft(skill.id, { note, githubUrl, demoUrl, checklist, projectLinksVerified, updatedAt: Date.now(), projectOptionId: selectedProject?.id, projectStage, projectReview });
      setDraftSaved(true);
    }, 700);
    return () => window.clearTimeout(timer);
  }, [hydrated, completion, project, selectedProject, selectedOptionId, note, githubUrl, demoUrl, checklist, projectLinksVerified, skill.id, saveDraft, projectStage, projectReview]);

  if (!hydrated) return null;
  if (!hasPlan) {
    return <p className="text-sm text-mute">Create your path first to track progress on this skill.</p>;
  }
  if (!unlocked) return <p className="text-sm text-mute">Pass the previous phase quiz from your dashboard before starting this skill.</p>;

  const saveCompletion = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    const requiredSummaryLength = project ? PROJECT_SUMMARY_MIN_LENGTH : MIN_LENGTH;
    if (note.trim().length < requiredSummaryLength) {
      setError(`Write at least ${requiredSummaryLength} characters about what you built and learned.`);
      return;
    }
    if (selectedProject && (checklist.length !== selectedProject.checklist.length || !checklist.every(Boolean))) {
      setError("Review every project requirement before submitting.");
      return;
    }
    if (project && !githubUrl.trim() && !demoUrl.trim()) {
      setError("Add a public GitHub repository or a live demo / case study link.");
      return;
    }
    if (project && !projectLinksVerified) {
      setError("Open your project link while signed out and confirm that it is public and shows your work.");
      return;
    }
    if (githubUrl.trim() && !validGithubUrl(githubUrl.trim())) {
      setError("Enter a valid GitHub repository URL starting with https://github.com/.");
      return;
    }
    if (demoUrl.trim() && !validUrl(demoUrl.trim())) {
      setError("Enter a valid demo or case study URL starting with https://.");
      return;
    }

    const alreadySatisfied = Boolean(completion && (!project || projectEvidenceComplete));
    const evidence = {
      note: note.trim(),
      ...(githubUrl.trim() ? { githubUrl: githubUrl.trim() } : {}),
      ...(demoUrl.trim() ? { demoUrl: demoUrl.trim() } : {}),
      ...(project ? { checklist } : {}),
      ...(project ? { projectLinksVerified } : {}),
      ...(selectedProject ? { projectOptionId: selectedProject.id } : {}),
      ...(project ? { humanReviewRequested } : {}),
      ...(project ? { projectReview } : {}),
    };
    if (completion) updateCompletion(skill.id, evidence);
    else complete(skill.id, evidence);
    setEditing(false);
    if (!alreadySatisfied && profile) {
      const plan = fullPlan(profile);
      const index = plan.findIndex((item) => item.id === skill.id);
      const nextInPhase = plan.slice(index + 1).find((item) => item.phase === skill.phase);
      if (nextInPhase) {
        router.push(`/skills/${nextInPhase.id}`);
        return;
      }
      if (QUIZZES[profile.domain][skill.phase].length > 0 && !quizResults[skill.phase]?.passed) {
        router.push(`/tracks/${profile.domain}/quiz/${skill.phase}`);
        return;
      }
      const phases = activePhases(profile);
      const nextPhase = phases[phases.findIndex((phase) => phase.id === skill.phase) + 1];
      const nextSkill = nextPhase && plan.find((item) => item.phase === nextPhase.id);
      if (nextSkill) router.push(`/skills/${nextSkill.id}`);
      else router.push("/dashboard");
    }
  };

  const saveDraftNow = () => {
    if (!project) return;
    saveDraft(skill.id, { note, githubUrl, demoUrl, checklist, projectLinksVerified, updatedAt: Date.now(), projectOptionId: selectedProject?.id, projectStage, projectReview });
    setDraftSaved(true);
  };

  const requestProjectReview = async () => {
    if (!selectedProject) return;
    setReviewBusy(true); setReviewError("");
    const checked = selectedProject.checklist.map((item, index) => `${(completion?.checklist ?? checklist)?.[index] ? "[x]" : "[ ]"} ${item}`).join("\n");
    const content = `Review this project draft against its requirements. Be constructive. Do not claim to have opened links.\nProject: ${selectedProject.title}\nBrief: ${selectedProject.summary}\nChecklist:\n${checked}\nMy project notes: ${(completion?.note ?? note).slice(0, 1800)}\nLinks I submitted: ${[completion?.githubUrl ?? githubUrl, completion?.demoUrl ?? demoUrl].filter(Boolean).join(" | ") || "none"}`;
    try {
      const response = await fetch("/api/assistant", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ mode: "project-review", domain: skill.domain, skillId: skill.id, messages: [{ role: "user", content }] }) });
      const data = await response.json() as { answer?: string; message?: string };
      if (!response.ok || !data.answer) throw new Error(data.message ?? "The project review could not be prepared.");
      setProjectReview(data.answer);
      if (completion) updateCompletion(skill.id, { projectReview: data.answer });
      else saveDraft(skill.id, { note, githubUrl, demoUrl, checklist, projectLinksVerified, updatedAt: Date.now(), projectOptionId: selectedProject.id, projectStage: "review", projectReview: data.answer });
      setProjectStage("review");
    } catch (cause) { setReviewError(cause instanceof Error ? cause.message : "The project review could not be prepared."); }
    finally { setReviewBusy(false); }
  };

  const requestPeerReview = async () => {
    setPeerReviewBusy(true); setPeerReviewNotice(""); setReviewError("");
    try {
      const response = await fetch("/api/peer-review/projects", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ skillId: skill.id }) });
      const result = await response.json() as { message?: string };
      if (!response.ok) throw new Error(result.message ?? "Could not request peer feedback.");
      setPeerReviewNotice("Your project is now waiting for anonymous peer reviews.");
    } catch (cause) { setReviewError(cause instanceof Error ? cause.message : "Could not request peer feedback."); }
    finally { setPeerReviewBusy(false); }
  };

  if (completion && !editing) {
    return (
      <div className="space-y-4 rounded-2xl bg-tint p-4">
        <div>
          <p className={`text-sm font-semibold ${project && !projectEvidenceComplete ? "text-late" : "text-done"}`}>
            {project && !projectEvidenceComplete ? "Previously completed — project evidence needed" : "Completed"}
          </p>
          <p className="mt-1 whitespace-pre-wrap text-sm">{completion.note}</p>
        </div>
        {project && (
          <div>
            <p className="text-sm font-semibold">Project checklist</p>
            <ul className="mt-2 space-y-1 text-sm">
              {(selectedProject?.checklist ?? project.checklist).map((criterion, index) => (
                <li key={criterion} className="flex gap-2">
                  <span aria-hidden="true">{completion.checklist?.[index] ? "✓" : "○"}</span>
                  <span>{criterion}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
        {(completion.githubUrl || completion.demoUrl) && (
          <div className="flex flex-wrap gap-3 text-sm font-semibold">
            {completion.githubUrl && <a className="text-accent underline underline-offset-4" href={completion.githubUrl} target="_blank" rel="noreferrer">GitHub repository ↗</a>}
            {completion.demoUrl && <a className="text-accent underline underline-offset-4" href={completion.demoUrl} target="_blank" rel="noreferrer">Live demo / case study ↗</a>}
          </div>
        )}
        <div className="flex flex-wrap gap-4">
          <button onClick={() => setEditing(true)} className="text-sm font-semibold text-accent underline underline-offset-4">
            {project && !projectEvidenceComplete ? "Add project evidence" : "Update evidence"}
          </button>
          <button onClick={() => undo(skill.id)} className="text-sm font-semibold text-accent underline underline-offset-4">Mark as not done</button>
        </div>
        {project && <section className="space-y-3 rounded-xl border border-accent/20 bg-surface p-4"><div><h3 className="font-extrabold">AI project review</h3><p className="mt-1 text-sm text-mute">Pathfinder compares your written summary and checklist with the project requirements. It cannot open GitHub or demo links, so include important screenshots or details in your summary.</p></div><button type="button" disabled={reviewBusy} onClick={requestProjectReview} className="btn-outline disabled:opacity-60">{reviewBusy ? "Reviewing your project…" : projectReview ? "Refresh AI review" : "Get AI feedback"}</button>{reviewError && <p role="alert" className="text-sm text-danger">{reviewError}</p>}{projectReview && <div className="whitespace-pre-wrap rounded-xl bg-tint p-4 text-sm leading-6">{projectReview}</div>}<div className="rounded-xl border border-line bg-bg p-3"><p className="text-sm font-bold">Human review</p>{completion.humanReview ? <><p className="mt-2 whitespace-pre-wrap text-sm leading-6">{completion.humanReview}</p><p className="mt-2 text-[11px] text-mute">Reviewed {completion.humanReviewAt ? new Date(completion.humanReviewAt).toLocaleDateString() : ""}</p></> : <p className="mt-1 text-xs text-mute">{completion.humanReviewRequested ? "Your request is in the admin review queue." : "You can ask the Pathfinder team to review this submission."}</p>}</div><div className="rounded-xl border border-accent/20 bg-accent/5 p-3"><p className="text-sm font-bold">Anonymous peer feedback</p><p className="mt-1 text-xs leading-5 text-mute">Ask two learners to review your project using its rubric. Review two other projects to unlock the feedback on yours. Your name stays hidden, but public GitHub/demo pages may identify you.</p><div className="mt-3 flex flex-wrap items-center gap-3"><button type="button" disabled={peerReviewBusy || !projectEvidenceComplete} onClick={() => void requestPeerReview()} className="btn-outline disabled:opacity-50">{peerReviewBusy ? "Sending request…" : "Request peer feedback"}</button><a href="/peer-review" className="text-sm font-bold text-accent underline underline-offset-4">Open peer review room →</a></div>{peerReviewNotice && <p role="status" className="mt-2 text-xs font-semibold text-done">{peerReviewNotice}</p>}{reviewError && <p role="alert" className="mt-2 text-xs text-danger">{reviewError}</p>}</div></section>}
      </div>
    );
  }

  return (
    <form onSubmit={saveCompletion} className="space-y-4">
      {project && <section className="rounded-2xl border border-accent/20 bg-gradient-to-br from-accent/5 via-surface to-sky-500/5 p-4 sm:p-5" aria-label="Project Studio workflow">
        <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-[10px] font-extrabold uppercase tracking-[.16em] text-accent">PROJECT STUDIO</p><h3 className="mt-1 text-lg font-extrabold">One workspace, four small milestones</h3><p className="mt-1 text-xs leading-5 text-mute">Your draft saves to your Pathfinder account as you work. Select a stage to jump to it.</p></div><span role="status" className="rounded-full bg-surface px-3 py-1.5 text-[10px] font-bold text-mute">{draftSaved || savedDraft ? "Draft saved" : "Draft autosaves"}</span></div>
        <ol className="mt-4 grid gap-2 sm:grid-cols-4">{PROJECT_STAGES.map((stage, index) => { const current = stage.id === projectStage; const done = stage.id === "idea" ? Boolean(selectedProject && note.trim().length >= PROJECT_SUMMARY_MIN_LENGTH) : stage.id === "draft" ? Boolean(selectedProject && checklist.length === selectedProject.checklist.length && checklist.every(Boolean) && (githubUrl.trim() || demoUrl.trim())) : stage.id === "review" ? Boolean(projectReview || completion?.projectReview || completion?.humanReview) : Boolean(completion && projectEvidenceComplete); return <li key={stage.id}><button type="button" aria-current={current ? "step" : undefined} onClick={() => { setProjectStage(stage.id); document.getElementById(`project-stage-${stage.id}`)?.scrollIntoView({ behavior: "smooth", block: "center" }); }} className={`w-full rounded-xl border p-3 text-start transition ${current ? "border-accent bg-accent/10 shadow-sm" : done ? "border-emerald-500/20 bg-emerald-500/5" : "border-line bg-surface hover:border-accent/40"}`}><span className={`grid size-6 place-items-center rounded-full text-[10px] font-black ${done ? "bg-emerald-500/15 text-emerald-700" : current ? "bg-accent text-white" : "bg-tint text-mute"}`}>{done ? "✓" : `0${index + 1}`}</span><strong className="mt-2 block text-xs">{stage.title}</strong><span className="mt-1 block text-[10px] leading-4 text-mute">{stage.hint}</span></button></li>; })}</ol>
      </section>}
      {project && (
        <section id="project-stage-idea" className="scroll-mt-24 space-y-3 rounded-2xl border border-line bg-surface p-4" aria-labelledby="project-brief-title">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-accent">Portfolio project</p>
            <h3 id="project-brief-title" className="mt-1 text-base font-bold">{selectedProject?.title ?? project.title}</h3>
            <p className="mt-1 text-sm text-mute">{selectedProject?.summary ?? project.summary}</p>
          </div>
          <fieldset className="grid gap-3 sm:grid-cols-3" aria-label="Choose a project">
            {project.options.map((option) => <label key={option.id} className={`cursor-pointer rounded-xl border p-3 transition ${selectedProject?.id === option.id ? "border-accent bg-accent/5 ring-1 ring-accent/20" : "border-line hover:border-accent/40"}`}><input className="sr-only" type="radio" name={`project-${skill.id}`} checked={selectedProject?.id === option.id} onChange={() => { setSelectedOptionId(option.id); setChecklist(option.checklist.map(() => false)); setProjectReview(""); setProjectStage("idea"); setError(""); }} /><span className="block text-sm font-bold">{option.title}</span><span className="mt-1 block text-xs leading-5 text-mute">{option.summary}</span></label>)}
          </fieldset>
          {selectedProject && <details className="rounded-xl border border-accent/15 bg-accent/5 p-3"><summary className="cursor-pointer text-sm font-bold">Project hints and suggested approach</summary><ol className="mt-3 list-decimal space-y-2 ps-5 text-sm leading-6 text-mute">{selectedProject.hints.map((hint) => <li key={hint}>{hint}</li>)}</ol></details>}
          <div id="project-stage-draft" className="scroll-mt-24 mb-3 flex items-center justify-between gap-3"><p className="text-sm font-semibold">Project quality rubric</p><span className="text-xs font-bold text-accent">{checklist.filter(Boolean).length}/{selectedProject?.checklist.length ?? 0}</span></div>
          <div className="mb-4 rounded-xl border border-accent/15 bg-accent/5 p-4"><p className="text-sm font-extrabold">Definition of done</p><p className="mt-1 text-xs leading-5 text-mute">A checked box should point to something a reviewer can actually find in your project link.</p><ul className="mt-3 grid gap-2 text-xs leading-5 text-mute sm:grid-cols-2"><li className="flex gap-2"><span className="text-accent">01</span><span>Show the goal and scope of your work.</span></li><li className="flex gap-2"><span className="text-accent">02</span><span>Include evidence for each selected project requirement.</span></li><li className="flex gap-2"><span className="text-accent">03</span><span>Explain your approach, outcome, and one lesson learned.</span></li><li className="flex gap-2"><span className="text-accent">04</span><span>Remove secrets and private data; credit outside assets.</span></li></ul></div>
          <div className="mb-4 h-2 overflow-hidden rounded-full bg-tint" role="progressbar" aria-label="Project criteria completed" aria-valuemin={0} aria-valuemax={selectedProject?.checklist.length ?? 0} aria-valuenow={checklist.filter(Boolean).length}><div className="h-full rounded-full bg-gradient-to-r from-accent to-sky-400 transition-[width] duration-500" style={{ width: `${selectedProject?.checklist.length ? (checklist.filter(Boolean).length / selectedProject.checklist.length) * 100 : 0}%` }} /></div>
          <fieldset className="space-y-2">
            <legend className="mb-2 text-sm font-semibold">Track-specific acceptance criteria — check an item only when the evidence is in your project</legend>
            {(selectedProject?.checklist ?? project.checklist).map((criterion, index) => (
              <label key={criterion} className="flex cursor-pointer items-start gap-3 rounded-lg p-2 text-sm hover:bg-tint">
                <input
                  type="checkbox"
                  checked={checklist[index] ?? false}
                  onChange={(event) => setChecklist((current) => (selectedProject?.checklist ?? project.checklist).map((_, i) => i === index ? event.target.checked : Boolean(current[i])))}
                  className="mt-0.5 size-4 accent-accent"
                />
                <span>{criterion}</span>
              </label>
            ))}
          </fieldset>
        </section>
      )}

      <label id="project-summary-field" htmlFor="evidence" className="block scroll-mt-24 text-sm font-semibold">
        Project summary <span className="font-normal text-mute">· Include your goal, approach, result, and what you learned.</span>
      </label>
      <textarea
        id="evidence"
        value={note}
        onChange={(event) => setNote(event.target.value)}
        rows={4}
        maxLength={4000}
        required
        minLength={project ? PROJECT_SUMMARY_MIN_LENGTH : MIN_LENGTH}
        placeholder={project ? "What were you trying to do? What did you build, what evidence supports it, and what would you improve next?" : "Describe what you completed and learned…"}
        className="w-full rounded-lg border border-line bg-bg p-3 text-sm"
      />
      {project && <p className="-mt-2 text-[11px] text-mute">For projects, include at least {PROJECT_SUMMARY_MIN_LENGTH} characters so reviewers have enough context. Your links are not automatically opened by Pathfinder.</p>}

      {project && (
        <div id="project-stage-delivery" className="scroll-mt-24 grid gap-3 md:grid-cols-2">
          <label className="space-y-1 text-sm font-semibold">
            <span>GitHub repository URL</span>
            <input
              type="url"
              inputMode="url"
              placeholder="https://github.com/you/project"
              value={githubUrl}
              onChange={(event) => setGithubUrl(event.target.value)}
              className="w-full rounded-lg border border-line bg-bg p-3 font-normal"
            />
          </label>
          <label className="space-y-1 text-sm font-semibold">
            <span>Live demo or case study URL</span>
            <input
              type="url"
              inputMode="url"
              placeholder="https://…"
              value={demoUrl}
              onChange={(event) => setDemoUrl(event.target.value)}
              className="w-full rounded-lg border border-line bg-bg p-3 font-normal"
            />
          </label>
          <p className="text-xs text-mute md:col-span-2">Add at least one public link. You can provide both, and update them later.</p>
          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-line bg-surface p-3 text-sm md:col-span-2"><input type="checkbox" checked={projectLinksVerified} onChange={(event) => setProjectLinksVerified(event.target.checked)} className="mt-0.5 size-4 accent-accent"/><span><strong className="block">I checked that my evidence link is public and shows this project.</strong><span className="mt-1 block text-xs font-normal leading-5 text-mute">Open it in a private/incognito window while signed out. Confirm that the repository, demo, or case study loads and contains the work you described. Pathfinder does not test the link automatically.</span></span></label>
          <label className="flex items-start gap-2 rounded-xl border border-line bg-surface p-3 text-sm md:col-span-2"><input type="checkbox" checked={humanReviewRequested} onChange={(event) => setHumanReviewRequested(event.target.checked)} className="mt-0.5 size-4 accent-accent"/><span><strong className="block">Request a human review</strong><span className="mt-0.5 block text-xs font-normal text-mute">An administrator can inspect your submitted links and leave feedback in your project record.</span></span></label>
        </div>
      )}

      {project && <section id="project-stage-review" className="scroll-mt-24 space-y-3 rounded-2xl border border-sky-500/20 bg-sky-500/5 p-4"><div><p className="text-[10px] font-extrabold uppercase tracking-wide text-sky-700 dark:text-sky-300">03 · REVIEW</p><h3 className="mt-1 font-extrabold">Check the draft before final delivery</h3><p className="mt-1 text-xs leading-5 text-mute">Ask Pathfinder for feedback against your summary and checklist. It cannot open your links, so include the important evidence in your notes.</p></div><button type="button" disabled={reviewBusy} onClick={() => void requestProjectReview()} className="btn-outline disabled:opacity-60">{reviewBusy ? "Reviewing draft…" : projectReview ? "Refresh draft review" : "Get AI feedback on this draft"}</button>{reviewError && <p role="alert" className="text-sm text-danger">{reviewError}</p>}{projectReview && <div className="whitespace-pre-wrap rounded-xl border border-line bg-surface p-4 text-sm leading-6">{projectReview}</div>}<p className="text-[11px] leading-5 text-mute">Human and peer feedback can be requested after final submission. Your saved project, links, rubric and review notes remain together here.</p></section>}

      <p role="alert" className="min-h-5 text-sm text-late">{error}</p>
      <div className="flex flex-wrap items-center gap-3">
        {project && <button type="button" onClick={saveDraftNow} className="btn-outline">Save project draft</button>}
        <button className="btn">{completion ? "Save evidence" : project ? "Submit project" : "Mark as complete"}</button>
        {completion && <button type="button" onClick={() => setEditing(false)} className="rounded-xl border border-line px-5 py-3 text-sm font-bold">Cancel</button>}
        {project && draftSaved && !completion && <span role="status" className="text-xs font-semibold text-done">Draft saved on this account</span>}
      </div>
    </form>
  );
}
