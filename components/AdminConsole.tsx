"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { DomainBadge } from "@/components/DomainIcon";
import { Logo } from "@/components/Logo";
import { AdminLearnerDetails } from "@/components/AdminLearnerDetails";
import { AdminContentStudio } from "@/components/AdminContentStudio";
import { AdminPaymentsManager } from "@/components/AdminPaymentsManager";
import type { DomainId } from "@/lib/types";

type Stats = { users: number; profiles: number; activeLearningPaths: number; tracks: number; skills: number; resources: number };
type Track = { id: DomainId; title: string; blurb: string; skills: number; resources: number };
type Learner = { id: string; name: string | null; email: string | null; image: string | null; createdAt: string; hasProfile: boolean; hasLearningData: boolean };
type Tab = "overview" | "learners" | "tracks" | "content" | "payments" | "reports" | "peer-reviews";

const tabLabels: Record<Tab, string> = { overview: "Overview", learners: "Learners", tracks: "Learning tracks", content: "Content studio", payments: "Payments & pricing", reports: "Resource reports", "peer-reviews": "Peer review reports" };
type ResourceReport = { id: string; domain: string; skillId: string; resourceTitle: string; resourceUrl: string; reason: string; details: string | null; replacementUrl: string | null; nextReviewAt: string | null; updatedAt: string; status: string; createdAt: string; user: { name: string | null; email: string | null } };
type CatalogResource = { domain: string; skillId: string; skillTitle: string; title: string; url: string; status: "unreviewed" | "due" | "verified" | "needs_update" | "broken"; replacementUrl: string | null; notes: string | null; lastVerifiedAt: string | null; nextReviewAt: string | null; reportCount: number };
type PeerFlag = { id: string; reviewId: string; reason: string; details: string | null; status: string; createdAt: string; reporter: { name: string | null; email: string | null }; review: { feedback: string; project: { projectTitle: string; domain: string; skillId: string; owner: { name: string | null; email: string | null } }; reviewer: { name: string | null; email: string | null } } };

export function AdminConsole({ adminName, stats, tracks }: { adminName: string; stats: Stats; tracks: Track[] }) {
  const [tab, setTab] = useState<Tab>("overview");
  const [users, setUsers] = useState<Learner[]>([]);
  const [totalUsers, setTotalUsers] = useState(0);
  const [learnerPage, setLearnerPage] = useState(1);
  const [selectedLearnerId, setSelectedLearnerId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [error, setError] = useState("");
  const [reports, setReports] = useState<ResourceReport[]>([]);
  const [reportsLoading, setReportsLoading] = useState(false);
  const [reportsError, setReportsError] = useState("");
  const [catalogResources, setCatalogResources] = useState<CatalogResource[]>([]);
  const [resourceSearch, setResourceSearch] = useState("");
  const [resourceFilter, setResourceFilter] = useState<"attention" | "all">("attention");
  const [editingResource, setEditingResource] = useState<string | null>(null);
  const [resourceDraft, setResourceDraft] = useState<{ status: "verified" | "needs_update" | "broken"; replacementUrl: string; nextReviewAt: string; notes: string }>({ status: "verified", replacementUrl: "", nextReviewAt: "", notes: "" });
  const [resourceSaving, setResourceSaving] = useState(false);
  const [peerFlags, setPeerFlags] = useState<PeerFlag[]>([]);
  const [peerFlagsLoading, setPeerFlagsLoading] = useState(false);
  const [peerFlagsError, setPeerFlagsError] = useState("");

  useEffect(() => {
    if (tab !== "peer-reviews") return;
    let active = true;
    setPeerFlagsLoading(true); setPeerFlagsError("");
    fetch("/api/admin/peer-review-flags").then(async (response) => {
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.message ?? "Could not load peer review reports.");
      if (active) setPeerFlags(payload.reports ?? []);
    }).catch((reason: unknown) => { if (active) setPeerFlagsError(reason instanceof Error ? reason.message : "Could not load peer review reports."); })
      .finally(() => { if (active) setPeerFlagsLoading(false); });
    return () => { active = false; };
  }, [tab]);

  const updatePeerFlag = async (id: string, status: "reviewed" | "dismissed", hideReview = false) => {
    const response = await fetch(`/api/admin/peer-review-flags/${encodeURIComponent(id)}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status, hideReview }) });
    const payload = await response.json();
    if (!response.ok) { setPeerFlagsError(payload.message ?? "Could not update this report."); return; }
    setPeerFlags((items) => items.map((item) => item.id === id ? { ...item, status } : item));
  };

  useEffect(() => {
    if (tab !== "reports") return;
    let active = true;
    setReportsLoading(true); setReportsError("");
    Promise.all([fetch("/api/admin/resource-reports"), fetch("/api/admin/resource-reviews")]).then(async ([reportResponse, resourceResponse]) => {
      const [reportPayload, resourcePayload] = await Promise.all([reportResponse.json(), resourceResponse.json()]);
      if (!reportResponse.ok) throw new Error(reportPayload.message ?? "Could not load resource reports.");
      if (!resourceResponse.ok) throw new Error(resourcePayload.message ?? "Could not load resource review queue.");
      if (active) { setReports(reportPayload.reports ?? []); setCatalogResources(resourcePayload.resources ?? []); }
    }).catch((reason: unknown) => { if (active) setReportsError(reason instanceof Error ? reason.message : "Could not load resource reports."); })
      .finally(() => { if (active) setReportsLoading(false); });
    return () => { active = false; };
  }, [tab]);

  const saveResourceReview = async (resource: CatalogResource) => {
    setResourceSaving(true); setReportsError("");
    try {
      const response = await fetch("/api/admin/resource-reviews", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ domain: resource.domain, skillId: resource.skillId, title: resource.title, url: resource.url, ...resourceDraft }) });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.message ?? "Could not save source review.");
      setCatalogResources((items) => items.map((item) => item.url === resource.url && item.skillId === resource.skillId ? { ...item, ...payload.review } : item));
      setEditingResource(null);
    } catch (reason) { setReportsError(reason instanceof Error ? reason.message : "Could not save source review."); }
    finally { setResourceSaving(false); }
  };

  const resourceKey = (item: CatalogResource) => `${item.domain}:${item.skillId}:${item.url}`;
  const visibleResources = catalogResources.filter((item) => {
    const matchesSearch = `${item.title} ${item.skillTitle} ${item.domain}`.toLowerCase().includes(resourceSearch.toLowerCase());
    const needsAttention = item.status !== "verified" || item.reportCount > 0;
    return matchesSearch && (resourceFilter === "all" || needsAttention);
  }).slice(0, 80);

  const updateReportStatus = async (id: string, status: "reviewed" | "dismissed") => {
    const report = reports.find((item) => item.id === id);
    const response = await fetch(`/api/admin/resource-reports/${encodeURIComponent(id)}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status, replacementUrl: report?.replacementUrl ?? "", nextReviewAt: report?.nextReviewAt?.slice(0, 10) ?? "" }) });
    const payload = await response.json();
    if (!response.ok) { setReportsError(payload.message ?? "Could not update this report."); return; }
    setReports((items) => items.map((item) => item.id === id ? { ...item, status } : item));
  };

  const saveReportSchedule = async (id: string) => {
    const report = reports.find((item) => item.id === id);
    if (!report) return;
    const response = await fetch(`/api/admin/resource-reports/${encodeURIComponent(id)}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ replacementUrl: report.replacementUrl ?? "", nextReviewAt: report.nextReviewAt?.slice(0, 10) ?? "" }) });
    const payload = await response.json();
    if (!response.ok) { setReportsError(payload.message ?? "Could not save source review settings."); return; }
    setReports((items) => items.map((item) => item.id === id ? { ...item, updatedAt: new Date().toISOString() } : item));
  };

  useEffect(() => {
    if (tab !== "learners") return;
    let active = true;
    setLoadingUsers(true);
    setError("");
    fetch(`/api/admin/users?${new URLSearchParams({ ...(query.trim() ? { q: query.trim() } : {}), page: String(learnerPage) })}`)
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.message ?? "Could not load learner accounts.");
        if (active) { setUsers(result.users); setTotalUsers(result.total ?? 0); }
      })
      .catch((reason: unknown) => { if (active) setError(reason instanceof Error ? reason.message : "Could not load learner accounts."); })
      .finally(() => { if (active) setLoadingUsers(false); });
    return () => { active = false; };
  }, [tab, query, learnerPage]);

  const cards: [string, string, number, string][] = [
    ["◎", "Registered learners", stats.users, "All learner accounts"],
    ["↗", "Progress records", stats.activeLearningPaths, "Saved learning data"],
    ["✦", "Profiles completed", stats.profiles, "Learner profiles"],
    ["◈", "Learning tracks", stats.tracks, `${stats.skills} skills in the catalog`],
    ["▤", "Learning resources", stats.resources, "Links, courses and lessons"],
  ];

  return (
    <main className="admin-console-page mx-auto max-w-7xl space-y-8 px-5 py-8 sm:px-8 sm:py-12">
      <header className="admin-hero admin-hero-grid relative isolate overflow-hidden rounded-[2rem] border border-line p-6 sm:p-9">
        <div aria-hidden className="admin-hero-glow absolute -end-10 -top-24 -z-10 size-80 rounded-full bg-accent/20 blur-3xl" />
        <div aria-hidden className="admin-hero-orbit admin-hero-orbit-one" />
        <div aria-hidden className="admin-hero-orbit admin-hero-orbit-two" />
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div className="admin-hero-copy">
            <div className="mb-8"><Logo size={38} /></div>
            <p className="admin-eyebrow"><span className="admin-eyebrow-dot" /> Pathfinder control center</p>
            <h1 className="mt-3 text-3xl font-black tracking-tight sm:text-5xl">Welcome, {adminName}</h1>
            <p className="mt-3 max-w-2xl leading-7 text-mute">Your private space to oversee learner accounts, learning tracks and the Pathfinder catalog.</p>
          </div>
          <span className="admin-verified"><span className="admin-verified-dot" /> Admin access verified</span>
        </div>
      </header>

      <nav aria-label="Admin sections" className="admin-nav flex flex-wrap gap-2 rounded-2xl border border-line bg-surface p-2">
        {(Object.keys(tabLabels) as Tab[]).map((key) => <button key={key} type="button" onClick={() => setTab(key)} aria-current={tab === key ? "page" : undefined} className={`admin-tab rounded-xl px-4 py-2.5 text-sm font-bold transition ${tab === key ? "admin-tab-active bg-accent text-white shadow-md shadow-accent/20" : "text-mute hover:bg-tint hover:text-ink"}`}><span aria-hidden className="me-2">{key === "overview" ? "◫" : key === "learners" ? "◎" : key === "reports" || key === "peer-reviews" ? "⚑" : key === "content" ? "✎" : "◈"}</span>{tabLabels[key]}{key === "reports" && reports.filter((report) => report.status === "open").length > 0 && <span className="ms-2 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] text-amber-700">{reports.filter((report) => report.status === "open").length}</span>}{key === "peer-reviews" && peerFlags.filter((report) => report.status === "open").length > 0 && <span className="ms-2 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] text-amber-700">{peerFlags.filter((report) => report.status === "open").length}</span>}</button>)}
        <Link href="/" className="admin-site-link ms-auto rounded-xl px-4 py-2.5 text-sm font-semibold text-mute transition hover:bg-tint hover:text-ink">View website <span aria-hidden>↗</span></Link>
      </nav>

      {tab === "overview" && <section aria-label="Platform overview" className="admin-view-enter space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {cards.map(([glyph, label, value, detail], index) => {
            const content = <><div className="flex items-start justify-between gap-3"><p className="text-sm font-bold text-mute">{label}</p><span className="admin-stat-icon" aria-hidden>{glyph}</span></div><p className="mt-5 text-4xl font-black tracking-tight tabular-nums sm:text-[2.65rem]">{value.toLocaleString()}</p><p className={`mt-2 text-xs ${label === "Registered learners" ? "font-bold text-accent" : "text-mute"}`}>{detail}{label === "Registered learners" && <span className="admin-card-action"> · Open directory <span aria-hidden>→</span></span>}</p></>;
            return label === "Registered learners"
              ? <button key={label} type="button" onClick={() => setTab("learners")} aria-label={`View all ${value} registered learners`} className="admin-stat-card admin-stat-card-clickable rounded-2xl border border-line bg-surface p-5 text-start sm:p-6" style={{ animationDelay: `${index * 70}ms` }}>{content}</button>
              : <article key={label} className="admin-stat-card rounded-2xl border border-line bg-surface p-5 sm:p-6" style={{ animationDelay: `${index * 70}ms` }}>{content}</article>;
          })}
        </div>
        <div className="grid gap-5 lg:grid-cols-[1.25fr_.75fr]">
          <section className="admin-surface-panel rounded-2xl border border-line bg-surface p-5 sm:p-6"><div className="flex items-start justify-between gap-4"><div><p className="admin-section-kicker">Explore</p><h2 className="mt-1 text-xl font-extrabold">Track catalog</h2><p className="mt-1 text-sm text-mute">Quick view of the learning paths available.</p></div><button type="button" onClick={() => setTab("tracks")} className="btn-outline admin-small-action shrink-0 px-3 py-2 text-sm">Browse tracks <span aria-hidden>↗</span></button></div><div className="mt-5 grid gap-3 sm:grid-cols-2">{tracks.slice(0, 4).map((track, index) => <Link key={track.id} href={`/tracks/${track.id}`} className="admin-track-shortcut flex items-center gap-3 rounded-xl border border-line p-3" style={{ animationDelay: `${index * 45}ms` }}><DomainBadge id={track.id} size="size-10" /><span className="min-w-0"><strong className="block truncate text-sm">{track.title}</strong><span className="text-xs text-mute">{track.skills} skills · {track.resources} resources</span></span><span className="ms-auto text-accent" aria-hidden>→</span></Link>)}</div><button type="button" onClick={() => setTab("tracks")} className="mt-5 text-sm font-bold text-accent hover:underline">View all {tracks.length} tracks →</button></section>
          <section className="admin-surface-panel admin-workspace-card rounded-2xl border border-line bg-surface p-5 sm:p-6"><div className="admin-workspace-icon" aria-hidden>✦</div><p className="admin-section-kicker mt-5">Workspace</p><h2 className="mt-1 text-xl font-extrabold">Your admin desk</h2><p className="mt-2 text-sm leading-6 text-mute">Review learner accounts and inspect the curriculum catalog from one place.</p><button type="button" onClick={() => setTab("learners")} className="btn admin-open-directory mt-5">Open learner directory <span aria-hidden>→</span></button><div className="admin-security-note mt-5 rounded-xl p-4 text-xs leading-5 text-mute"><span className="me-2 text-accent" aria-hidden>◈</span>Only accounts with the USER role appear in learner totals and search results.</div></section>
        </div>
      </section>}

      {tab === "learners" && <section className="admin-view-enter admin-directory overflow-hidden rounded-2xl border border-line bg-surface">
        <div className="admin-directory-head flex flex-wrap items-center justify-between gap-4 border-b border-line p-5 sm:p-6"><div><p className="admin-section-kicker">People</p><h2 className="mt-1 text-xl font-extrabold">Learner directory</h2><p className="mt-1 text-sm text-mute">Browse all matching accounts, then select a learner to inspect their profile and learning history.</p></div><label className="admin-search w-full sm:max-w-sm"><span className="sr-only">Search learners</span><span aria-hidden className="admin-search-icon">⌕</span><input value={query} onChange={(event) => { setQuery(event.target.value); setLearnerPage(1); }} placeholder="Search name or email…" className="w-full rounded-xl border border-line bg-bg px-4 py-3 text-sm outline-none transition focus:border-accent focus:ring-4 focus:ring-accent/10" /></label></div>
        {error && <p role="alert" className="m-5 rounded-xl bg-red-500/10 p-4 text-sm text-red-700 dark:text-red-300">{error}</p>}
        <div className="admin-table-scroll overflow-x-auto"><table className="admin-learners-table w-full min-w-[720px] text-start text-sm"><thead className="bg-tint text-xs uppercase tracking-wide text-mute"><tr><th className="px-5 py-3 text-start">Learner</th><th className="px-5 py-3 text-start">Joined</th><th className="px-5 py-3 text-start">Profile</th><th className="px-5 py-3 text-start">Progress</th><th className="px-5 py-3 text-start">Details</th></tr></thead><tbody className="divide-y divide-line">{users.map((learner, index) => <tr key={learner.id} className="admin-learner-row" style={{ animationDelay: `${Math.min(index, 12) * 30}ms` }}><td className="px-5 py-4"><div className="flex items-center gap-3">{learner.image ? <img src={learner.image} alt="" className="admin-learner-avatar size-10 rounded-full object-cover" /> : <span className="admin-learner-avatar grid size-10 place-items-center rounded-full bg-accent/10 font-bold text-accent">{(learner.name ?? learner.email ?? "?").slice(0, 1).toUpperCase()}</span>}<span><strong className="block">{learner.name || "Unnamed learner"}</strong><span className="text-xs text-mute">{learner.email ?? "No email"}</span></span></div></td><td className="px-5 py-4 text-mute">{new Date(learner.createdAt).toLocaleDateString()}</td><td className="px-5 py-4">{learner.hasProfile ? <span className="admin-status-complete">Complete</span> : <span className="admin-status-muted">Not started</span>}</td><td className="px-5 py-4">{learner.hasLearningData ? <span className="admin-status-complete">Started</span> : <span className="admin-status-muted">No saved path</span>}</td><td className="px-5 py-4"><button type="button" onClick={() => setSelectedLearnerId(learner.id)} className="admin-detail-action">View details <span aria-hidden>→</span></button></td></tr>)}</tbody></table></div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line p-4"><p className="text-xs text-mute">{totalUsers === 0 ? "No learners" : `Showing ${(learnerPage - 1) * 50 + 1}–${Math.min(learnerPage * 50, totalUsers)} of ${totalUsers} learners`}</p><div className="flex gap-2"><button type="button" disabled={learnerPage <= 1 || loadingUsers} onClick={() => setLearnerPage((page) => Math.max(1, page - 1))} className="btn-outline px-3 py-2 text-xs disabled:opacity-40">Previous</button><button type="button" disabled={learnerPage * 50 >= totalUsers || loadingUsers} onClick={() => setLearnerPage((page) => page + 1)} className="btn-outline px-3 py-2 text-xs disabled:opacity-40">Next</button></div></div>
        {loadingUsers && <p className="p-5 text-sm text-mute">Loading accounts…</p>}{!loadingUsers && !error && users.length === 0 && <p className="p-8 text-center text-sm text-mute">No matching learners found.</p>}
      </section>}

      {tab === "tracks" && <section className="admin-view-enter"><div className="mb-6"><p className="admin-section-kicker">Curriculum</p><h2 className="mt-1 text-2xl font-extrabold">Learning track catalog</h2><p className="mt-1 text-sm text-mute">Inspect each learning path and open its learner-facing page.</p></div><div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{tracks.map((track, index) => <article key={track.id} className="admin-stat-card admin-track-card rounded-2xl border border-line bg-surface p-5 sm:p-6" style={{ animationDelay: `${index * 35}ms` }}><div className="flex items-center gap-3"><DomainBadge id={track.id} size="size-11"/><div className="min-w-0"><h3 className="truncate font-extrabold">{track.title}</h3><p className="text-xs text-mute">{track.skills} learning steps</p></div></div><p className="mt-4 min-h-12 text-sm leading-6 text-mute">{track.blurb}</p><div className="mt-4 flex items-center justify-between border-t border-line pt-4"><span className="text-xs text-mute">{track.resources} resources</span><Link href={`/tracks/${track.id}`} className="admin-detail-action">Open track <span aria-hidden>↗</span></Link></div></article>)}</div></section>}

      {tab === "content" && <AdminContentStudio />}
      {tab === "payments" && <AdminPaymentsManager />}
      {tab === "reports" && <section className="admin-view-enter overflow-hidden rounded-2xl border border-line bg-surface">
        <div className="border-b border-line bg-gradient-to-br from-accent/10 via-transparent to-cyan-500/5 p-5 sm:p-6"><div className="flex flex-wrap items-end justify-between gap-4"><div><p className="admin-section-kicker">Source quality control</p><h2 className="mt-1 text-xl font-extrabold">Resource review queue</h2><p className="mt-1 max-w-2xl text-sm text-mute">Check that each link opens, matches the skill, and is usable at the listed cost. Reviewed sources get a follow-up date.</p></div><div className="flex gap-2 text-xs"><span className="rounded-full bg-amber-500/10 px-3 py-2 font-bold text-amber-700">{catalogResources.filter((item) => item.status === "unreviewed").length} unreviewed</span><span className="rounded-full bg-red-500/10 px-3 py-2 font-bold text-red-700">{catalogResources.filter((item) => item.status === "due" || item.reportCount > 0 || item.status === "broken" || item.status === "needs_update").length} need attention</span></div></div>
          <div className="mt-5 flex flex-wrap gap-2"><label className="min-w-[220px] flex-1"><span className="sr-only">Search resources</span><input value={resourceSearch} onChange={(event) => setResourceSearch(event.target.value)} placeholder="Search resource, skill, or track…" className="w-full rounded-xl border border-line bg-bg px-4 py-2.5 text-sm outline-none focus:border-accent" /></label><button type="button" onClick={() => setResourceFilter("attention")} className={`rounded-xl px-4 py-2 text-sm font-bold ${resourceFilter === "attention" ? "bg-accent text-white" : "border border-line bg-surface"}`}>Needs review</button><button type="button" onClick={() => setResourceFilter("all")} className={`rounded-xl px-4 py-2 text-sm font-bold ${resourceFilter === "all" ? "bg-accent text-white" : "border border-line bg-surface"}`}>All sources</button></div>
        </div>
        {reportsLoading ? <p className="p-6 text-sm text-mute">Loading source review queue…</p> : visibleResources.length === 0 ? <p className="p-6 text-sm text-mute">No sources match this filter.</p> : <div className="divide-y divide-line">{visibleResources.map((resource) => { const key = resourceKey(resource); const editing = editingResource === key; const label = resource.reportCount ? `Reported · ${resource.reportCount}` : resource.status.replaceAll("_", " "); return <article key={key} className="p-5 transition-colors hover:bg-tint/40"><div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><span className={`admin-status-${resource.status === "verified" ? "complete" : "muted"}`}>{label}</span><span className="text-xs text-mute">{resource.domain} · {resource.skillTitle}</span></div><h3 className="mt-2 font-extrabold">{resource.title}</h3><a href={resource.url} target="_blank" rel="noreferrer" className="mt-1 block truncate text-xs text-accent underline">Open source ↗ <span className="text-mute">{resource.url}</span></a><p className="mt-2 text-xs text-mute">{resource.lastVerifiedAt ? `Last checked ${new Date(resource.lastVerifiedAt).toLocaleDateString()}` : "Never reviewed"}{resource.nextReviewAt ? ` · Review again ${new Date(resource.nextReviewAt).toLocaleDateString()}` : " · No review date"}{resource.notes ? ` · ${resource.notes}` : ""}</p></div><button type="button" onClick={() => { setEditingResource(editing ? null : key); setResourceDraft({ status: resource.status === "verified" ? "verified" : resource.status === "needs_update" ? "needs_update" : "broken", replacementUrl: resource.replacementUrl ?? "", nextReviewAt: resource.nextReviewAt?.slice(0, 10) ?? "", notes: resource.notes ?? "" }); }} className="btn-outline shrink-0 px-3 py-2 text-xs">{editing ? "Close" : "Review source"}</button></div>
          {editing && <div className="mt-4 grid gap-3 rounded-xl border border-line bg-bg p-4 sm:grid-cols-2"><label className="text-xs font-bold">Review outcome<select value={resourceDraft.status} onChange={(event) => setResourceDraft((draft) => ({ ...draft, status: event.target.value as typeof draft.status }))} className="mt-1 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm"><option value="verified">Working and relevant</option><option value="needs_update">Needs replacement or correction</option><option value="broken">Unavailable or unsuitable</option></select></label><label className="text-xs font-bold">Replacement link (optional)<input type="url" value={resourceDraft.replacementUrl} onChange={(event) => setResourceDraft((draft) => ({ ...draft, replacementUrl: event.target.value }))} placeholder="https://…" className="mt-1 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm" /></label><label className="text-xs font-bold">Review again on<input type="date" value={resourceDraft.nextReviewAt} onChange={(event) => setResourceDraft((draft) => ({ ...draft, nextReviewAt: event.target.value }))} className="mt-1 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm" /><span className="mt-1 block font-normal text-mute">Default: 90 days for verified sources, 30 days otherwise.</span></label><label className="text-xs font-bold">Review notes<textarea value={resourceDraft.notes} onChange={(event) => setResourceDraft((draft) => ({ ...draft, notes: event.target.value }))} maxLength={1200} rows={2} placeholder="What did you check? Any access or content notes?" className="mt-1 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm" /></label><div className="flex justify-end gap-2 sm:col-span-2"><button type="button" onClick={() => setEditingResource(null)} className="btn-outline px-3 py-2 text-xs">Cancel</button><button type="button" disabled={resourceSaving} onClick={() => void saveResourceReview(resource)} className="btn px-3 py-2 text-xs disabled:opacity-50">{resourceSaving ? "Saving…" : "Save review"}</button></div></div>}
        </article>; })}</div>}
        {resourceFilter === "all" && catalogResources.length > visibleResources.length && <p className="border-t border-line px-5 py-3 text-xs text-mute">Showing the first {visibleResources.length} matching sources. Narrow the search to find a specific item.</p>}
      </section>}

      {tab === "reports" && <section className="admin-view-enter mt-5 overflow-hidden rounded-2xl border border-line bg-surface">
        <div className="border-b border-line p-5 sm:p-6"><p className="admin-section-kicker">Resource quality</p><h2 className="mt-1 text-xl font-extrabold">Learner reports</h2><p className="mt-1 text-sm text-mute">Review broken or unsuitable learning links and mark the follow-up status.</p></div>
        {reportsError && <p role="alert" className="m-5 rounded-xl bg-red-500/10 p-4 text-sm text-red-700">{reportsError}</p>}
        {reportsLoading ? <p className="p-8 text-sm text-mute">Loading reports…</p> : reports.length === 0 ? <p className="p-10 text-center text-sm text-mute">No resource reports yet.</p> : <div className="divide-y divide-line">{reports.map((report) => <article key={report.id} className="grid gap-4 p-5 lg:grid-cols-[1fr_auto] lg:items-center"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><span className={`admin-status-${report.status === "open" ? "muted" : "complete"}`}>{report.status}</span><span className="text-xs text-mute">{report.domain} · {report.skillId}</span><time className="text-xs text-mute">Reported {new Date(report.createdAt).toLocaleString()}</time>{report.status === "reviewed" && <time className="text-xs text-emerald-700">Checked {new Date(report.updatedAt).toLocaleDateString()}</time>}</div><h3 className="mt-2 font-extrabold">{report.resourceTitle}</h3><a href={report.resourceUrl} target="_blank" rel="noreferrer" className="mt-1 block truncate text-xs text-accent underline">{report.resourceUrl}</a><p className="mt-2 text-sm">{report.reason.replaceAll("_", " ")}{report.details ? ` — ${report.details}` : ""}</p><p className="mt-1 text-xs text-mute">Reported by {report.user.name || report.user.email || "Learner"}</p><div className="mt-4 grid gap-3 sm:grid-cols-2"><label className="text-xs font-bold">Replacement link<input type="url" placeholder="https://…" value={report.replacementUrl ?? ""} onChange={(event) => setReports((items) => items.map((item) => item.id === report.id ? { ...item, replacementUrl: event.target.value || null } : item))} className="mt-1 w-full rounded-lg border border-line bg-bg px-3 py-2 text-xs font-normal" /></label><label className="text-xs font-bold">Next review date<input type="date" value={report.nextReviewAt?.slice(0, 10) ?? ""} onChange={(event) => setReports((items) => items.map((item) => item.id === report.id ? { ...item, nextReviewAt: event.target.value || null } : item))} className="mt-1 w-full rounded-lg border border-line bg-bg px-3 py-2 text-xs font-normal" /></label></div>{report.nextReviewAt && <p className="mt-1 text-[11px] text-mute">Next source review: {new Date(report.nextReviewAt).toLocaleDateString()}</p>}</div><div className="flex flex-wrap gap-2">{report.status === "open" && <><button type="button" onClick={() => void updateReportStatus(report.id, "reviewed")} className="btn px-3 py-2 text-xs">Save & mark reviewed</button><button type="button" onClick={() => void updateReportStatus(report.id, "dismissed")} className="btn-outline px-3 py-2 text-xs">Dismiss</button></>}<button type="button" onClick={() => void saveReportSchedule(report.id)} className="btn-outline px-3 py-2 text-xs">Save review schedule</button></div></article>)}</div>}
      </section>}
      {tab === "peer-reviews" && <section className="admin-view-enter overflow-hidden rounded-2xl border border-line bg-surface">
        <div className="border-b border-line p-5 sm:p-6"><p className="admin-section-kicker">Learner safety</p><h2 className="mt-1 text-xl font-extrabold">Peer review reports</h2><p className="mt-1 text-sm text-mute">Review reported feedback. Hide a comment if it exposes personal details or breaks the community rules.</p></div>
        {peerFlagsError && <p role="alert" className="m-5 rounded-xl bg-red-500/10 p-4 text-sm text-red-700">{peerFlagsError}</p>}
        {peerFlagsLoading ? <p className="p-8 text-sm text-mute">Loading reports…</p> : peerFlags.length === 0 ? <p className="p-10 text-center text-sm text-mute">No peer review reports yet.</p> : <div className="divide-y divide-line">{peerFlags.map((report) => <article key={report.id} className="grid gap-4 p-5 lg:grid-cols-[1fr_auto] lg:items-center"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><span className={`admin-status-${report.status === "open" ? "muted" : "complete"}`}>{report.status}</span><span className="text-xs text-mute">{report.review.project.domain} · {report.review.project.skillId}</span><time className="text-xs text-mute">{new Date(report.createdAt).toLocaleString()}</time></div><h3 className="mt-2 font-extrabold">{report.review.project.projectTitle}</h3><p className="mt-2 rounded-xl bg-tint p-3 text-sm leading-6">{report.review.feedback}</p><p className="mt-2 text-xs text-mute">Reason: {report.reason.replaceAll("_", " ")}{report.details ? ` — ${report.details}` : ""}</p><p className="mt-1 text-xs text-mute">Reported by {report.reporter.name || report.reporter.email || "Learner"}</p><p className="mt-1 text-[11px] text-mute">Reviewer: {report.review.reviewer.name || report.review.reviewer.email || "Learner"} · Project owner: {report.review.project.owner.name || report.review.project.owner.email || "Learner"}</p></div>{report.status === "open" && <div className="flex flex-wrap gap-2"><button type="button" onClick={() => void updatePeerFlag(report.id, "reviewed", true)} className="btn px-3 py-2 text-xs">Hide comment & resolve</button><button type="button" onClick={() => void updatePeerFlag(report.id, "reviewed")} className="btn-outline px-3 py-2 text-xs">Keep comment & resolve</button><button type="button" onClick={() => void updatePeerFlag(report.id, "dismissed")} className="btn-outline px-3 py-2 text-xs">Dismiss</button></div>}</article>)}</div>}
      </section>}
      {selectedLearnerId && <AdminLearnerDetails learnerId={selectedLearnerId} onClose={() => setSelectedLearnerId(null)} />}
    </main>
  );
}
