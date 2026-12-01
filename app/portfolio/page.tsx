"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/lib/use-auth";
import { useHydrated } from "@/lib/hooks";
import { useStore } from "@/lib/store";
import { SKILLS } from "@/lib/content";
import { DOMAINS } from "@/lib/config";
import { PageSkeleton } from "@/components/Skeleton";
import { Reveal } from "@/components/motion/Reveal";
import { CertificateCard, type CertificateInfo } from "@/components/CertificateCard";
import { ProofOfSkillPassport } from "@/components/ProofOfSkillPassport";
import { fullPlan, pathKey, type PathProgress } from "@/lib/store";

type Settings = { public: boolean; slug: string | null; displayName: string };

export default function PortfolioPage() {
  const hydrated = useHydrated(); const user = useAuth((s) => s.user); const loading = useAuth((s) => s.loading);
  const completed = useStore((s) => s.completed); const learnerProfile = useStore((s) => s.profile); const savedPaths = useStore((s) => s.paths); const activePathKey = useStore((s) => s.activePathKey);
  const anchor = useStore((s) => s.anchor); const planIds = useStore((s) => s.planIds); const quizResults = useStore((s) => s.quizResults); const drafts = useStore((s) => s.drafts); const savedSkillIds = useStore((s) => s.savedSkillIds); const skillNotes = useStore((s) => s.skillNotes); const activity = useStore((s) => s.activity); const labResults = useStore((s) => s.labResults); const missionResults = useStore((s) => s.missionResults); const triedResources = useStore((s) => s.triedResources);
  const updatePathCompletion = useStore((s) => s.updatePathCompletion);
  const portfolioPaths = useMemo(() => {
    const paths: Record<string, PathProgress> = { ...savedPaths };
    if (learnerProfile) {
      const key = activePathKey ?? pathKey(learnerProfile);
      const existing = paths[key];
      paths[key] = existing
        ? { ...existing, profile: learnerProfile, completed }
        : { profile: learnerProfile, anchor, planIds, completed, quizResults, drafts, savedSkillIds, skillNotes, activity, labResults, missionResults, triedResources };
    }
    return paths;
  }, [savedPaths, learnerProfile, activePathKey, completed, anchor, planIds, quizResults, drafts, savedSkillIds, skillNotes, activity, labResults, missionResults, triedResources]);
  const projects = useMemo(() => Object.entries(portfolioPaths).flatMap(([key, path]) => fullPlan(path.profile)
    .filter((skill) => skill.project && path.completed[skill.id])
    .map((skill) => ({ key: `${key}:${skill.id}`, pathKey: key, trackTitle: DOMAINS[path.profile.domain].title, skill, completion: path.completed[skill.id] }))), [portfolioPaths]);
  const visibleProjects = projects.filter(({ completion }) => completion.portfolioVisible).length;
  const [settings, setSettings] = useState<Settings>({ public: false, slug: null, displayName: "" });
  const [profile, setProfile] = useState<{ fullName: string; photoData: string }>({ fullName: "", photoData: "" });
  const [busy, setBusy] = useState(false); const [notice, setNotice] = useState("");
  const certificates = useMemo(() => Object.entries(portfolioPaths).flatMap(([key, path]) => {
    const plan = fullPlan(path.profile);
    const projectSkills = plan.filter((skill) => skill.project);
    const allSkillsDone = plan.length > 0 && plan.every((skill) => Boolean(path.completed[skill.id]));
    const projectsDone = projectSkills.length > 0 && projectSkills.every((skill) => {
      const evidence = path.completed[skill.id];
      return Boolean(evidence && evidence.checklist?.length === skill.project!.checklist.length && evidence.checklist.every(Boolean) && (evidence.githubUrl || evidence.demoUrl));
    });
    if (!allSkillsDone || !projectsDone) return [];
    const completedAt = Math.max(...plan.map((skill) => path.completed[skill.id].at));
    const domain = DOMAINS[path.profile.domain];
    const certificate: CertificateInfo = { recipient: profile.fullName || settings.displayName || user?.name || "Pathfinder learner", trackTitle: domain.title, summary: domain.blurb, hours: plan.reduce((total, skill) => total + skill.hours, 0), completedAt, credentialId: `PF-${path.profile.domain.toUpperCase()}-${new Date(completedAt).getUTCFullYear()}-${completedAt.toString(36).toUpperCase()}` };
    return [{ key, certificate }];
  }), [portfolioPaths, profile.fullName, settings.displayName, user]);

  useEffect(() => {
    if (!user) return;
    fetch("/api/profile").then(async (res) => { if (res.ok) setProfile(await res.json()); }).catch(() => {});
    fetch("/api/portfolio/settings").then(async (res) => { if (res.ok) setSettings(await res.json()); }).catch(() => setNotice("Could not load sharing settings."));
  }, [user]);

  if (!hydrated || loading) return <PageSkeleton label="Loading your portfolio…" />;
  if (!user) return <main className="mx-auto max-w-3xl space-y-5"><h1 className="text-3xl font-extrabold">Your portfolio</h1><p>Sign in to collect your projects and create a shareable portfolio.</p><Link className="btn inline-flex" href="/login?next=%2Fportfolio">Log in</Link></main>;

  async function saveSettings(next: Partial<Settings>) {
    setBusy(true); setNotice("");
    try {
      const response = await fetch("/api/portfolio/settings", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ public: next.public ?? settings.public, displayName: (next.displayName ?? settings.displayName) || user?.name || "Pathfinder learner" }) });
      const data = await response.json(); if (!response.ok) throw new Error(data.message ?? "Could not save settings.");
      setSettings(data); setNotice(data.public ? "Your portfolio is public." : "Your portfolio is private.");
    } catch (error) { setNotice(error instanceof Error ? error.message : "Could not save settings."); } finally { setBusy(false); }
  }

  const shareUrl = settings.slug && typeof window !== "undefined" ? `${window.location.origin}/portfolio/share/${settings.slug}` : "";
  async function copyLink() { try { await navigator.clipboard.writeText(shareUrl); setNotice("Share link copied."); } catch { setNotice("Could not copy the link. You can open the public page to copy it."); } }
  return <main className="mx-auto max-w-6xl space-y-7 pb-12">
    <Reveal className="relative overflow-hidden rounded-3xl border border-line bg-gradient-to-br from-tint via-surface to-surface p-6 shadow-sm sm:p-8 print:hidden">
      <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-28 size-72 rounded-full bg-accent/10 blur-3xl" />
      <div className="relative flex flex-wrap items-center justify-between gap-6 print:hidden"><div className="flex min-w-0 items-center gap-4">
        <div className="shrink-0 rounded-full bg-gradient-to-br from-accent via-indigo-400 to-sky-400 p-[3px] shadow-lg shadow-accent/15">{profile.photoData ? <img src={profile.photoData} alt={`${profile.fullName || settings.displayName}'s profile`} className="size-16 rounded-full border-2 border-surface object-cover sm:size-20" /> : <span className="grid size-16 place-items-center rounded-full border-2 border-surface bg-tint text-2xl font-extrabold text-accent sm:size-20">{(profile.fullName || settings.displayName).trim().charAt(0).toUpperCase() || "?"}</span>}</div>
        <div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><span className="rounded-full border border-accent/20 bg-accent/10 px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wider text-accent">Career portfolio</span><span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${settings.public ? "bg-emerald-500/10 text-emerald-600" : "bg-tint text-mute"}`}>{settings.public ? "● Public" : "● Private"}</span></div><h1 className="mt-2 truncate text-2xl font-extrabold tracking-tight sm:text-3xl">{profile.fullName || settings.displayName || "Your portfolio"}</h1><p className="mt-1 text-sm text-mute">A clear record of the skills and projects you’ve completed.</p></div>
      </div><div className="flex flex-wrap gap-3"><Link href="/profile" className="btn-outline transition hover:-translate-y-0.5">Edit profile</Link><button className="btn-outline transition hover:-translate-y-0.5" onClick={() => window.print()}>Save as PDF</button></div></div>
      <div className="relative mt-6 grid grid-cols-2 gap-3 sm:max-w-md"><div className="rounded-2xl border border-line bg-surface/80 p-4"><p className="text-2xl font-extrabold">{projects.length}</p><p className="mt-1 text-xs font-semibold text-mute">Completed projects</p></div><div className="rounded-2xl border border-line bg-surface/80 p-4"><p className="text-2xl font-extrabold">{visibleProjects}</p><p className="mt-1 text-xs font-semibold text-mute">Shown publicly</p></div></div>
    </Reveal>

    <Reveal delay={70} className="card relative overflow-hidden p-5 sm:p-6 print:hidden"><div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-accent via-indigo-400 to-sky-400" />
      <div className="flex flex-wrap items-start justify-between gap-4"><div><div className="flex items-center gap-2"><span className="grid size-9 place-items-center rounded-xl bg-accent/10 text-accent">↗</span><h2 className="text-lg font-extrabold">Public sharing</h2></div><p className="mt-2 max-w-2xl text-sm leading-6 text-mute">Visitors see your display name and only the projects you include below. Personal details stay private.</p></div><span className={`rounded-full px-3 py-1.5 text-xs font-bold ${settings.public ? "bg-emerald-500/10 text-emerald-600" : "bg-tint text-mute"}`}>{settings.public ? "Your page is live" : "Only you can see this page"}</span></div>
      <div className="mt-5 grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end"><label className="flex min-w-0 flex-col gap-2 text-sm font-semibold leading-5 text-ink"><span className="px-0.5">Public display name</span><input value={settings.displayName} onChange={(e) => setSettings((s) => ({ ...s, displayName: e.target.value }))} maxLength={80} placeholder={profile.fullName || user.name || "Your name"} className="min-h-12 w-full rounded-xl border border-line bg-bg p-3.5 font-normal transition focus:border-accent focus:outline-none focus:ring-4 focus:ring-accent/10" /></label><div className="flex flex-wrap gap-2"><button disabled={busy} className="btn-outline transition hover:-translate-y-0.5" onClick={() => saveSettings({})}>Save settings</button><button disabled={busy} className="btn transition hover:-translate-y-0.5" onClick={() => saveSettings({ public: !settings.public })}>{busy ? "Saving…" : settings.public ? "Make private" : "Publish portfolio"}</button></div></div>
      {settings.public && shareUrl && <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-3"><span className="min-w-0 flex-1 truncate text-sm text-mute">{shareUrl}</span><button className="rounded-lg px-3 py-2 text-sm font-bold text-accent transition hover:bg-accent/10" onClick={copyLink}>Copy link</button><Link className="rounded-lg px-3 py-2 text-sm font-bold text-accent transition hover:bg-accent/10" href={`/portfolio/share/${settings.slug}`} target="_blank">Preview ↗</Link></div>}
      {notice && <p role="status" aria-live="polite" className="mt-3 text-sm text-mute">{notice}</p>}
    </Reveal>

    <ProofOfSkillPassport paths={portfolioPaths} onVisibilityChange={(key, skillId, visible) => updatePathCompletion(key, skillId, { portfolioVisible: visible })} />

    <section className="space-y-4 print:hidden" aria-labelledby="projects-title"><div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-extrabold uppercase tracking-[0.16em] text-accent">Proof of your progress</p><h2 id="projects-title" className="mt-1 text-2xl font-extrabold tracking-tight">Completed projects</h2></div><span className="rounded-full border border-line bg-surface px-3 py-1.5 text-sm font-semibold text-mute">{projects.length} {projects.length === 1 ? "project" : "projects"}</span></div>
      {projects.length === 0 ? <div className="card relative overflow-hidden p-8 text-center sm:p-12"><span className="mx-auto grid size-14 place-items-center rounded-2xl bg-accent/10 text-2xl text-accent">✦</span><h3 className="mt-4 text-lg font-extrabold">Your portfolio starts with a project</h3><p className="mx-auto mt-2 max-w-md text-sm leading-6 text-mute">Finish a project skill and add its evidence links. Your completed work will be collected here.</p><Link href="/dashboard" className="btn mt-5 inline-flex transition hover:-translate-y-0.5">Explore my learning path</Link></div> :
        <div className="grid gap-4 md:grid-cols-2">{projects.map(({ key, trackTitle, skill, completion }, index) => <Reveal key={key} delay={index * 65} className="card group relative overflow-hidden p-5 transition duration-300 hover:-translate-y-1 hover:shadow-xl"><div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-accent to-sky-400 opacity-70 transition-opacity group-hover:opacity-100" />
          <div className="flex items-start justify-between gap-3"><div><p className="text-xs font-extrabold uppercase tracking-wider text-accent">{trackTitle}</p><h3 className="mt-1 text-lg font-extrabold">{skill.project!.title}</h3></div><span className="grid size-9 shrink-0 place-items-center rounded-xl bg-tint text-accent transition duration-300 group-hover:rotate-6 group-hover:scale-105">↗</span></div>
          <p className="mt-2 text-sm leading-6 text-mute">{skill.project!.summary}</p>
          {completion.note && <p className="mt-4 rounded-xl bg-tint/60 p-3 text-sm leading-6">{completion.note}</p>}
          <ul className="mt-4 space-y-2">{skill.project!.checklist.map((criterion, itemIndex) => <li key={criterion} className="flex items-start gap-2 text-sm"><span className={`mt-0.5 grid size-4 shrink-0 place-items-center rounded-full text-[10px] ${completion.checklist?.[itemIndex] ? "bg-emerald-500/15 text-emerald-600" : "bg-tint text-mute"}`}>{completion.checklist?.[itemIndex] ? "✓" : "·"}</span><span className={completion.checklist?.[itemIndex] ? "" : "text-mute"}>{criterion}</span></li>)}</ul>
          <div className="mt-4 flex flex-wrap gap-2">{completion.githubUrl && <a className="rounded-lg border border-line px-3 py-2 text-sm font-bold text-accent transition hover:border-accent/40 hover:bg-accent/5" href={completion.githubUrl} target="_blank" rel="noreferrer">GitHub ↗</a>}{completion.demoUrl && <a className="rounded-lg border border-line px-3 py-2 text-sm font-bold text-accent transition hover:border-accent/40 hover:bg-accent/5" href={completion.demoUrl} target="_blank" rel="noreferrer">Demo / case study ↗</a>}</div>
        </Reveal>)}</div>}
    </section>
    <section className="space-y-4" aria-labelledby="certificate-title">
      <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-extrabold uppercase tracking-[0.16em] text-accent">A milestone worth sharing</p><h2 id="certificate-title" className="mt-1 text-2xl font-extrabold tracking-tight">Your Pathfinder certificates</h2></div>{certificates.length > 0 && <span className="rounded-full bg-emerald-500/10 px-3 py-1.5 text-xs font-bold text-emerald-600">{certificates.length} completed {certificates.length === 1 ? "track" : "tracks"}</span>}</div>
      {certificates.length > 0 ? <div className="space-y-7">{certificates.map(({ key, certificate: earned }) => <article key={key} className="card space-y-4 p-4 sm:p-6"><div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs font-extrabold uppercase tracking-[0.16em] text-accent">Completed learning track</p><h3 className="mt-1 text-lg font-extrabold">{earned.trackTitle}</h3></div><span className="rounded-full bg-emerald-500/10 px-3 py-1.5 text-xs font-bold text-emerald-600">100% complete</span></div><CertificateCard certificate={earned} shareUrl={settings.public && shareUrl ? shareUrl : null} /></article>)}</div> : <div className="card flex flex-wrap items-center gap-4 p-5 sm:p-6"><span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-accent/10 text-xl text-accent">✦</span><div><h3 className="font-extrabold">Your certificate is waiting for you</h3><p className="mt-1 max-w-2xl text-sm leading-6 text-mute">Complete every skill in a learning track and submit its final project with all checklist items and a public project link. Each completed track will leave its certificate here.</p></div><Link href="/dashboard" className="btn-outline ml-auto">Continue learning</Link></div>}
    </section>
  </main>;
}
