"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { DOMAINS } from "@/lib/config";
import { DOMAIN_IDS, PHASES, type DomainId, type Resource } from "@/lib/types";

type EditableResource = Resource & { hidden?: boolean };
type Content = { title: string; summary: string; outcome: string; hours: number; phase: string; topics: string[]; resources: EditableResource[] };
type Item = { skill: { id: string; domain: DomainId; title: string; phase: string }; content: Content };

const emptyResource = (): EditableResource => ({ title: "", url: "", kind: "docs", cost: "free", lastVerified: null });
const inputClass = "mt-2 w-full rounded-xl border border-line bg-bg px-3.5 py-3 text-sm font-normal text-ink outline-none transition placeholder:text-mute/70 focus:border-accent focus:ring-4 focus:ring-accent/10";
const labelClass = "block text-sm font-bold text-ink";

export function AdminContentStudio() {
  const [items, setItems] = useState<Item[]>([]);
  const [domain, setDomain] = useState<DomainId>(DOMAIN_IDS[0]);
  const [skillId, setSkillId] = useState("");
  const [draft, setDraft] = useState<Content | null>(null);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/admin/content", { cache: "no-store" }).then(async (response) => {
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.message ?? "Could not load the curriculum.");
      if (active) setItems(payload.skills ?? []);
    }).catch((reason: unknown) => { if (active) setError(reason instanceof Error ? reason.message : "Could not load the curriculum."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const skills = useMemo(() => items.filter((item) => item.skill.domain === domain && `${item.skill.title} ${item.content.title} ${item.skill.id}`.toLowerCase().includes(query.toLowerCase())), [items, domain, query]);
  const selected = items.find((item) => item.skill.id === skillId && item.skill.domain === domain);
  const hasUnsavedChanges = Boolean(selected && draft && JSON.stringify(draft) !== JSON.stringify(selected.content));

  useEffect(() => {
    if (!selected) {
      const first = skills[0];
      setSkillId(first?.skill.id ?? "");
      setDraft(first ? structuredClone(first.content) : null);
      return;
    }
    setDraft(structuredClone(selected.content));
  // Loading the catalog or choosing a different step intentionally refreshes the local draft.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [domain, skillId, items]);

  const update = (patch: Partial<Content>) => { setNotice(""); setDraft((current) => current ? { ...current, ...patch } : current); };
  const updateResource = (index: number, patch: Partial<EditableResource>) => update({ resources: draft?.resources.map((resource, i) => i === index ? { ...resource, ...patch } : resource) ?? [] });

  function chooseSkill(nextSkillId: string) {
    if (nextSkillId === skillId) return;
    if (hasUnsavedChanges && !window.confirm("You have unsaved edits. Discard them and open another learning step?")) return;
    setSkillId(nextSkillId); setError(""); setNotice("");
  }

  function chooseDomain(nextDomain: DomainId) {
    if (nextDomain === domain) return;
    if (hasUnsavedChanges && !window.confirm("You have unsaved edits. Discard them and switch tracks?")) return;
    setDomain(nextDomain); setQuery(""); setSkillId(""); setError(""); setNotice("");
  }

  async function save() {
    if (!selected || !draft || !hasUnsavedChanges) return;
    setSaving(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/admin/content", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ domain, skillId, content: draft }) });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.message ?? "Could not save the content.");
      setItems((current) => current.map((item) => item.skill.id === skillId && item.skill.domain === domain ? { ...item, content: structuredClone(draft) } : item));
      setNotice("Saved. Learner pages now use this version.");
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Could not save the content."); }
    finally { setSaving(false); }
  }

  const visibleCount = draft?.resources.filter((resource) => !resource.hidden).length ?? 0;
  const hiddenCount = (draft?.resources.length ?? 0) - visibleCount;

  return <section className="admin-view-enter space-y-5">
    <header className="relative isolate overflow-hidden rounded-3xl border border-line bg-gradient-to-br from-accent/15 via-surface to-cyan-500/10 p-6 shadow-sm sm:p-8">
      <div aria-hidden className="pointer-events-none absolute -end-16 -top-24 -z-10 size-72 rounded-full bg-accent/15 blur-3xl" />
      <div aria-hidden className="pointer-events-none absolute -bottom-28 start-1/3 -z-10 size-64 rounded-full bg-cyan-400/10 blur-3xl" />
      <div className="flex flex-wrap items-start justify-between gap-6">
        <div className="max-w-2xl"><span className="inline-flex items-center gap-2 rounded-full border border-accent/20 bg-surface/80 px-3 py-1.5 text-xs font-extrabold text-accent"><span aria-hidden>✦</span> CURRICULUM WORKSPACE</span><h2 className="mt-4 text-3xl font-black tracking-tight sm:text-4xl">Content studio</h2><p className="mt-3 text-sm leading-6 text-mute sm:text-base">Shape each learning step, keep its resources current, and publish changes straight to the learner experience.</p></div>
        <div className="grid min-w-[230px] grid-cols-2 gap-2 rounded-2xl border border-line bg-surface/75 p-3 backdrop-blur"><div className="rounded-xl bg-bg/80 p-3"><span className="block text-2xl font-black tabular-nums">{items.length}</span><span className="text-[11px] font-semibold text-mute">Learning steps</span></div><div className="rounded-xl bg-bg/80 p-3"><span className="block text-2xl font-black tabular-nums">{items.reduce((total, item) => total + item.content.resources.filter((resource) => !resource.hidden).length, 0)}</span><span className="text-[11px] font-semibold text-mute">Visible resources</span></div></div>
      </div>
    </header>

    {error && <p role="alert" className="flex items-start gap-3 rounded-2xl border border-red-500/20 bg-red-500/5 p-4 text-sm text-red-700"><span aria-hidden className="grid size-6 shrink-0 place-items-center rounded-full bg-red-500/10 font-black">!</span>{error}</p>}

    {loading ? <div className="admin-surface-panel rounded-2xl border border-line bg-surface p-10 text-center"><span className="mx-auto grid size-12 animate-pulse place-items-center rounded-2xl bg-accent/10 text-xl text-accent">✦</span><p className="mt-4 text-sm font-semibold text-mute">Loading learning content…</p></div> : <div className="grid items-start gap-5 xl:grid-cols-[310px_minmax(0,1fr)]">
      <aside className="admin-surface-panel overflow-hidden rounded-2xl border border-line bg-surface xl:sticky xl:top-5">
        <div className="border-b border-line bg-tint/40 p-4"><p className="text-xs font-extrabold uppercase tracking-wider text-mute">01 · Choose a track</p><label className="sr-only" htmlFor="content-track">Learning track</label><select id="content-track" value={domain} onChange={(event) => chooseDomain(event.target.value as DomainId)} className={`${inputClass} font-semibold`}>{DOMAIN_IDS.map((id) => <option value={id} key={id}>{DOMAINS[id].title}</option>)}</select><div className="mt-3 flex items-center gap-2 text-xs text-mute"><span className="size-2 rounded-full bg-accent" />{skills.length} learning steps in this track</div></div>
        <div className="border-b border-line p-4"><p className="text-xs font-extrabold uppercase tracking-wider text-mute">02 · Find a step</p><label className="sr-only" htmlFor="content-search">Search learning steps</label><div className="relative mt-2"><span aria-hidden className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-lg text-mute">⌕</span><input id="content-search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search title or keyword…" className="w-full rounded-xl border border-line bg-bg py-3 pe-3 ps-9 text-sm outline-none transition focus:border-accent focus:ring-4 focus:ring-accent/10" /></div></div>
        <div className="max-h-[62vh] space-y-1 overflow-y-auto p-2">{skills.map((item, index) => { const active = skillId === item.skill.id; const shown = item.content.resources.filter((resource) => !resource.hidden).length; return <button key={item.skill.id} type="button" onClick={() => chooseSkill(item.skill.id)} aria-current={active ? "true" : undefined} className={`group relative w-full overflow-hidden rounded-xl p-3 text-start transition duration-200 ${active ? "bg-accent text-white shadow-md shadow-accent/20" : "hover:bg-tint"}`} style={{ animationDelay: `${Math.min(index, 8) * 25}ms` }}><span className={`absolute inset-y-3 start-0 w-1 rounded-e-full transition ${active ? "bg-white" : "bg-transparent group-hover:bg-accent/40"}`} /><span className="flex items-start justify-between gap-2 ps-2"><span className="min-w-0"><span className="block text-sm font-bold leading-5">{item.content.title}</span><span className={`mt-1 block text-[11px] ${active ? "text-white/75" : "text-mute"}`}>{PHASES.find((phase) => phase.id === item.content.phase)?.title ?? item.content.phase}</span></span><span className={`mt-0.5 grid size-6 shrink-0 place-items-center rounded-full text-[10px] font-black ${active ? "bg-white/15" : "bg-tint text-mute"}`}>{String(index + 1).padStart(2, "0")}</span></span><span className={`mt-2 block ps-2 text-[10px] font-semibold ${active ? "text-white/70" : "text-mute"}`}>{shown} shown{item.content.resources.some((resource) => resource.hidden) ? ` · ${item.content.resources.filter((resource) => resource.hidden).length} hidden` : ""}</span></button>; })}{skills.length === 0 && <div className="p-5 text-center"><span className="mx-auto grid size-10 place-items-center rounded-xl bg-tint text-mute">⌕</span><p className="mt-3 text-sm font-bold">No steps found</p><p className="mt-1 text-xs text-mute">Try another search or track.</p></div>}</div>
      </aside>

      {selected && draft ? <div className="min-w-0 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-surface px-4 py-3 shadow-sm sm:px-5"><div className="min-w-0"><p className="truncate text-xs font-bold text-mute">{DOMAINS[domain].title}<span aria-hidden className="mx-2">/</span>{selected.skill.id}</p><h3 className="mt-1 truncate text-lg font-extrabold">Editing: {draft.title}</h3></div><div className="flex items-center gap-2">{hasUnsavedChanges ? <span className="inline-flex items-center gap-2 rounded-full bg-amber-500/10 px-3 py-1.5 text-xs font-bold text-amber-700"><span className="size-1.5 rounded-full bg-amber-500" />Unsaved changes</span> : <span className="inline-flex items-center gap-2 rounded-full bg-emerald-500/10 px-3 py-1.5 text-xs font-bold text-emerald-700"><span aria-hidden>✓</span>All changes saved</span>}<Link href={`/skills/${skillId}`} target="_blank" className="hidden rounded-xl border border-line px-3 py-2 text-xs font-bold text-mute transition hover:border-accent hover:text-accent sm:inline-flex">Preview ↗</Link></div></div>

        <section className="admin-surface-panel overflow-hidden rounded-2xl border border-line bg-surface">
          <div className="flex items-start gap-3 border-b border-line bg-gradient-to-r from-accent/5 to-transparent p-5 sm:p-6"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent/10 text-sm font-black text-accent">01</span><div><p className="text-xs font-extrabold uppercase tracking-wider text-accent">Learning step</p><h3 className="mt-1 text-lg font-extrabold">Details and learning outcomes</h3><p className="mt-1 text-xs text-mute">These details appear on the track roadmap and the step page.</p></div></div>
          <div className="grid gap-x-5 gap-y-4 p-5 sm:grid-cols-2 sm:p-6"><label className={labelClass}>Step title<input value={draft.title} maxLength={180} onChange={(event) => update({ title: event.target.value })} className={inputClass} /></label><label className={labelClass}>Estimated study hours<input type="number" min={1} max={1000} value={draft.hours} onChange={(event) => update({ hours: Number(event.target.value) })} className={inputClass} /></label><label className={`${labelClass} sm:col-span-2`}>Short description<textarea value={draft.summary} maxLength={1000} rows={3} onChange={(event) => update({ summary: event.target.value })} className={`${inputClass} resize-y leading-6`} /><span className="mt-1 block text-[11px] font-normal text-mute">A concise introduction shown before the learner starts.</span></label><label className={`${labelClass} sm:col-span-2`}>After this step, the learner can<textarea value={draft.outcome} maxLength={2000} rows={2} onChange={(event) => update({ outcome: event.target.value })} placeholder="Describe a clear, practical outcome…" className={`${inputClass} resize-y leading-6`} /></label><label className={labelClass}>Roadmap phase<select value={draft.phase} onChange={(event) => update({ phase: event.target.value })} className={inputClass}>{PHASES.map((phase) => <option value={phase.id} key={phase.id}>{phase.title}</option>)}</select></label><label className={labelClass}>Topics covered<textarea value={draft.topics.join("\n")} rows={4} onChange={(event) => update({ topics: event.target.value.split("\n").map((topic) => topic.trim()).filter(Boolean) })} placeholder="One topic per line" className={`${inputClass} resize-y leading-6`} /><span className="mt-1 block text-[11px] font-normal text-mute">Each line becomes one item in the learner’s topic list.</span></label></div>
        </section>

        <section className="admin-surface-panel overflow-hidden rounded-2xl border border-line bg-surface">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line bg-gradient-to-r from-cyan-500/5 to-transparent p-5 sm:p-6"><div className="flex items-start gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-cyan-500/10 text-sm font-black text-cyan-700">02</span><div><p className="text-xs font-extrabold uppercase tracking-wider text-cyan-700">Resource library</p><h3 className="mt-1 text-lg font-extrabold">Learning resources</h3><p className="mt-1 text-xs text-mute">Add trusted material. New links need a separate quality review.</p></div></div><button type="button" onClick={() => update({ resources: [...draft.resources, emptyResource()] })} className="inline-flex items-center gap-2 rounded-xl border border-accent/30 bg-accent/5 px-3.5 py-2.5 text-sm font-bold text-accent transition hover:-translate-y-0.5 hover:bg-accent/10"><span className="text-lg leading-none">＋</span>Add resource</button></div>
          <div className="p-5 sm:p-6"><div className="mb-4 flex flex-wrap gap-2"><span className="rounded-full bg-emerald-500/10 px-3 py-1.5 text-xs font-bold text-emerald-700">{visibleCount} visible to learners</span>{hiddenCount > 0 && <span className="rounded-full bg-tint px-3 py-1.5 text-xs font-bold text-mute">{hiddenCount} hidden</span>}</div>
            <div className="space-y-3">{draft.resources.map((resource, index) => <article key={`${index}-${resource.url}`} className={`rounded-2xl border p-4 transition duration-200 sm:p-5 ${resource.hidden ? "border-dashed border-line bg-bg/60" : "border-line bg-bg hover:border-accent/30"}`}><div className="mb-4 flex flex-wrap items-center justify-between gap-3"><div className="flex items-center gap-2"><span className={`grid size-8 place-items-center rounded-lg text-xs font-black ${resource.hidden ? "bg-tint text-mute" : "bg-accent/10 text-accent"}`}>{String(index + 1).padStart(2, "0")}</span><div><p className="text-sm font-extrabold">{resource.title || "New resource"}</p><p className="text-[11px] text-mute">{resource.hidden ? "Hidden from learners" : `${resource.kind} · ${resource.cost}`}</p></div></div><div className="flex gap-2"><button type="button" onClick={() => updateResource(index, { hidden: !resource.hidden })} className={`rounded-lg border px-3 py-2 text-xs font-bold transition ${resource.hidden ? "border-emerald-500/20 text-emerald-700 hover:bg-emerald-500/5" : "border-line text-mute hover:border-accent/40 hover:text-accent"}`}>{resource.hidden ? "Show to learners" : "Hide"}</button><button type="button" onClick={() => { if (window.confirm("Remove this resource from the learning step?")) update({ resources: draft.resources.filter((_, i) => i !== index) }); }} aria-label={`Remove ${resource.title || "resource"}`} className="rounded-lg border border-red-500/15 px-3 py-2 text-xs font-bold text-red-600 transition hover:bg-red-500/5">Remove</button></div></div><div className="grid gap-3 sm:grid-cols-2"><label className="text-xs font-bold">Resource name<input value={resource.title} maxLength={180} onChange={(event) => updateResource(index, { title: event.target.value })} placeholder="e.g. Official course or documentation" className={`${inputClass} mt-1.5 rounded-lg py-2.5`} /></label><label className="text-xs font-bold">Resource link<input type="url" value={resource.url} onChange={(event) => updateResource(index, { url: event.target.value })} placeholder="https://…" className={`${inputClass} mt-1.5 rounded-lg py-2.5`} /></label><label className="text-xs font-bold">Resource type<select value={resource.kind} onChange={(event) => updateResource(index, { kind: event.target.value as Resource["kind"] })} className={`${inputClass} mt-1.5 rounded-lg py-2.5`}>{[["docs", "Documentation"], ["course", "Course"], ["video", "Video"], ["lab", "Hands-on lab"], ["book", "Book"]].map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select></label><label className="text-xs font-bold">Cost for the learner<select value={resource.cost} onChange={(event) => updateResource(index, { cost: event.target.value as Resource["cost"] })} className={`${inputClass} mt-1.5 rounded-lg py-2.5`}><option value="free">Free</option><option value="freemium">Freemium</option><option value="paid">Paid</option></select></label></div></article>)}</div>
            {draft.resources.length === 0 && <div className="rounded-2xl border border-dashed border-line p-8 text-center"><span className="mx-auto grid size-12 place-items-center rounded-2xl bg-tint text-xl text-mute">↗</span><p className="mt-3 font-extrabold">No resources added yet</p><p className="mt-1 text-sm text-mute">Add a course, video, lab, or reference for this step.</p></div>}
          </div>
          <footer className="sticky bottom-0 z-10 flex flex-wrap items-center justify-between gap-3 border-t border-line bg-surface/95 px-5 py-4 backdrop-blur sm:px-6"><div className="min-h-9 text-sm" role="status" aria-live="polite">{notice ? <span className="font-semibold text-emerald-700">✓ {notice}</span> : hasUnsavedChanges ? <span className="font-semibold text-amber-700">You have edits waiting to be saved.</span> : <span className="text-mute">Your latest saved version is live in the learner experience.</span>}</div><div className="flex items-center gap-2"><Link href={`/skills/${skillId}`} target="_blank" className="rounded-xl border border-line px-4 py-2.5 text-sm font-bold text-mute transition hover:border-accent hover:text-accent sm:hidden">Preview</Link><button type="button" disabled={saving || !hasUnsavedChanges} onClick={() => void save()} className="btn min-w-40 disabled:cursor-not-allowed disabled:opacity-50">{saving ? <span className="inline-flex items-center gap-2"><span className="size-4 animate-spin rounded-full border-2 border-current border-e-transparent" />Saving…</span> : "Save content"}</button></div></footer>
        </section>
      </div> : <div className="admin-surface-panel rounded-2xl border border-dashed border-line bg-surface p-10 text-center"><span className="mx-auto grid size-12 place-items-center rounded-2xl bg-tint text-xl text-mute">✦</span><h3 className="mt-4 font-extrabold">Choose a learning step</h3><p className="mt-1 text-sm text-mute">Select a track and step from the panel to start editing.</p></div>}
    </div>}
  </section>;
}
