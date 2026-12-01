"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { DOMAINS } from "@/lib/config";
import type { Skill } from "@/lib/types";
import { useLang } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import { DOMAIN_IDS, type DomainId } from "@/lib/types";

type CircleListItem = { id: string; name: string; goalHours: number; memberCount: number; joined: boolean };
type Circle = { id: string; name: string; goalHours: number; memberCount: number; tasks: { id: string; title: string; done: boolean }[]; pins: { id: string; title: string; url: string; skillId: string }[]; totalMinutes: number; myMinutes: number };
type CircleData = { weekKey: string; circles: CircleListItem[]; myCircle: Circle | null };
type CircleChallenge = { challenge: { title: string; prompt: string; weekKey: string; skillTitle: string; criteria: string[] } };

export function StudyCirclesHub() {
  const { lang } = useLang();
  const ar = lang === "ar";
  const profile = useStore((state) => state.profile);
  const paths = useStore((state) => state.paths);
  const [selectedDomain, setSelectedDomain] = useState<DomainId | null>(null);
  const domain = selectedDomain ?? profile?.domain ?? "web";
  const [data, setData] = useState<CircleData | null>(null);
  const [catalogSkills, setCatalogSkills] = useState<Skill[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [circleName, setCircleName] = useState("");
  const [goalHours, setGoalHours] = useState(5);
  const [taskTitle, setTaskTitle] = useState("");
  const [resourceKey, setResourceKey] = useState("");
  const [weeklyBuild, setWeeklyBuild] = useState<CircleChallenge | null>(null);
  useEffect(() => { let active = true; fetch(`/api/catalog?domain=${encodeURIComponent(domain)}`).then((response) => response.ok ? response.json() : null).then((payload) => { if (active && payload?.skills) setCatalogSkills(payload.skills as Skill[]); }).catch(() => {}); return () => { active = false; }; }, [domain]);
  const resourceOptions = useMemo(() => catalogSkills.flatMap((skill) => skill.resources.map((resource) => ({ skillId: skill.id, skillTitle: skill.title, ...resource }))), [catalogSkills]);
  const selectedResource = resourceOptions.find((resource) => `${resource.skillId}|${resource.url}` === resourceKey);
  const roomTrack = (profile?.domain === domain ? profile.track : paths ? Object.values(paths).find((path) => path.profile.domain === domain)?.profile.track : undefined) ?? "undecided";

  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get("domain");
    if (requested && (DOMAIN_IDS as readonly string[]).includes(requested)) setSelectedDomain(requested as DomainId);
  }, []);

  const refresh = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const response = await fetch(`/api/circles?domain=${encodeURIComponent(domain)}`, { cache: "no-store" });
      const payload = await response.json() as CircleData & { message?: string };
      if (!response.ok) throw new Error(payload.message ?? "Could not load study circles.");
      setData(payload);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not load study circles."); }
    finally { setLoading(false); }
  }, [domain]);
  useEffect(() => { void refresh(); }, [refresh]);
  useEffect(() => {
    let active = true;
    fetch(`/api/challenges?domain=${encodeURIComponent(domain)}`, { cache: "no-store" })
      .then((response) => response.ok ? response.json() as Promise<CircleChallenge> : null)
      .then((payload) => { if (active && payload?.challenge) setWeeklyBuild(payload); })
      .catch(() => { if (active) setWeeklyBuild(null); });
    return () => { active = false; };
  }, [domain]);

  const runRequest = async (url: string, body?: unknown) => {
    setBusy(true); setError(""); setNotice("");
    try {
      const response = await fetch(url, { method: "POST", ...(body ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : {}) });
      const payload = await response.json() as { message?: string };
      if (!response.ok) throw new Error(payload.message ?? "Could not update the study circle.");
      setNotice(ar ? "تم تحديث الدائرة." : "Circle updated.");
      await refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not update the study circle."); }
    finally { setBusy(false); }
  };

  const createCircle = (event: React.FormEvent) => { event.preventDefault(); void runRequest("/api/circles", { domain, name: circleName, goalHours }); };
  const addTask = (event: React.FormEvent) => { event.preventDefault(); if (!data?.myCircle) return; void runRequest(`/api/circles/${data.myCircle.id}/actions`, { action: "task", title: taskTitle }).then(() => setTaskTitle("")); };
  const joinCircle = (id: string) => void runRequest("/api/circles/join", { circleId: id });
  const act = (action: unknown) => { if (data?.myCircle) void runRequest(`/api/circles/${data.myCircle.id}/actions`, action); };
  const buildTaskTitle = weeklyBuild ? `Build together: ${weeklyBuild.challenge.title}` : "";
  const buildTaskExists = Boolean(buildTaskTitle && data?.myCircle?.tasks.some((task) => task.title === buildTaskTitle));
  const buildDeadline = weeklyBuild ? new Date(`${weeklyBuild.challenge.weekKey}T00:00:00`) : null;
  if (buildDeadline) buildDeadline.setDate(buildDeadline.getDate() + 6);
  const startBuildSession = () => {
    if (!data?.myCircle || !weeklyBuild || buildTaskExists) return;
    void runRequest(`/api/circles/${data.myCircle.id}/actions`, { action: "task", title: buildTaskTitle });
  };

  return <main className="study-circles-page mx-auto max-w-6xl space-y-7 px-4 py-7 sm:px-7 sm:py-10">
    <header className="study-circles-hero relative overflow-hidden rounded-[2rem] border border-line p-6 sm:p-9"><span aria-hidden className="study-circles-orb"/><div className="relative max-w-3xl"><p className="text-xs font-extrabold uppercase tracking-[.18em] text-accent">{ar ? "صحاب مذاكرة وهدف مشترك" : "SMALL GROUPS, STEADY PROGRESS"}</p><h1 className="mt-2 text-3xl font-black sm:text-4xl">{ar ? "دوائر المذاكرة المستمرة" : "Study circles"}</h1><p className="mt-3 text-sm leading-7 text-mute">{ar ? "كوّن مجموعة صغيرة بحد أقصى ٥ متعلمين، اتفقوا على هدف أسبوعي، قسّموا المذاكرة لمهام، وثبّتوا موارد من مكتبة المسار." : "Join a small group of up to five learners. Set a weekly target, share tasks, and pin resources from the track catalog."}</p><label className="mt-5 block max-w-sm text-sm font-bold">{ar ? "المسار" : "Learning track"}<select value={domain} onChange={(event) => setSelectedDomain(event.target.value as DomainId)} className="mt-2 w-full rounded-xl border border-line bg-surface px-4 py-3">{DOMAIN_IDS.map((id) => <option value={id} key={id}>{DOMAINS[id].title}</option>)}</select></label></div></header>
    {notice && <p role="status" className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 px-4 py-3 text-sm font-semibold text-emerald-800 dark:text-emerald-200">{notice}</p>}{error && <div role="alert" className="rounded-xl border border-danger/20 bg-danger/5 px-4 py-3 text-sm text-danger">{error}{error.includes("sign-in") && <Link href="/login?next=%2Fcircles" className="ms-2 font-bold underline">{ar ? "سجّل الدخول" : "Sign in"}</Link>}</div>}
    {loading ? <div className="card rounded-2xl p-6 text-sm text-mute">{ar ? "جارٍ تحميل الدوائر…" : "Loading study circles…"}</div> : data?.myCircle ? <section className="study-circle-card card space-y-6 rounded-3xl p-5 sm:p-7"><div className="flex flex-wrap items-start justify-between gap-4"><div><p className="text-xs font-extrabold uppercase tracking-[.15em] text-accent">{ar ? "دائرتك لهذا الأسبوع" : "YOUR CIRCLE THIS WEEK"}</p><h2 className="mt-1 text-2xl font-black">{data.myCircle.name}</h2><p className="mt-1 text-sm text-mute">{data.myCircle.memberCount}/5 {ar ? "أعضاء" : "members"} · {data.myCircle.goalHours} {ar ? "ساعات هدف المجموعة" : "group goal hours"}</p></div><Link href={`/study/${domain}?track=${encodeURIComponent(roomTrack)}`} className="btn-outline">{ar ? "افتح غرفة المسار" : "Open track study room"} →</Link></div>
      {weeklyBuild && <section className="circle-build-session relative overflow-hidden rounded-2xl border border-accent/20 bg-gradient-to-br from-accent/[.08] via-surface to-cyan-500/[.07] p-4 sm:p-5"><div className="flex flex-wrap items-start justify-between gap-4"><div className="max-w-2xl"><p className="text-[10px] font-extrabold uppercase tracking-[.16em] text-accent">{ar ? "تحدي البناء الجماعي لهذا الأسبوع" : "THIS WEEK’S GROUP BUILD"}</p><h3 className="mt-1 text-lg font-black">{weeklyBuild.challenge.title}</h3><p className="mt-1 text-xs font-bold text-mute">{weeklyBuild.challenge.skillTitle} · {ar ? "موعد التسليم" : "Due"} {buildDeadline?.toLocaleDateString(ar ? "ar-EG" : "en-US", { month: "short", day: "numeric" })}</p><p className="mt-3 text-sm leading-6 text-mute">{weeklyBuild.challenge.prompt}</p><p className="mt-2 text-[11px] leading-5 text-mute">{ar ? "اتفقوا على نسخة صغيرة قابلة للعرض، وزعوا الأدوار، وبعدها انشروا الناتج في التحدي عشان تتبادلوا المراجعة." : "Agree on a small, shareable result, divide the work, then post it to the challenge to exchange feedback."}</p></div><div className="flex shrink-0 flex-wrap gap-2"><button type="button" disabled={busy || buildTaskExists} onClick={startBuildSession} className="btn px-3 py-2 text-xs disabled:opacity-60">{buildTaskExists ? (ar ? "أضيفت لمهام الدائرة ✓" : "Added to circle tasks ✓") : (ar ? "ابدأوا جلسة البناء" : "Start group build")}</button><Link href={`/challenges?domain=${encodeURIComponent(domain)}`} className="btn-outline px-3 py-2 text-xs">{ar ? "اعرضوا النتائج والمراجعات" : "Share result & review"} →</Link></div></div><ul className="mt-4 flex flex-wrap gap-2">{weeklyBuild.challenge.criteria.slice(0, 3).map((criterion) => <li key={criterion} className="rounded-full border border-line/70 bg-surface/75 px-3 py-1.5 text-[10px] font-semibold text-mute">✓ {criterion}</li>)}</ul></section>}
      <div><div className="flex items-center justify-between text-xs font-bold"><span>{ar ? "تقدم المجموعة" : "Group progress"}</span><span>{(data.myCircle.totalMinutes / 60).toFixed(1)} / {data.myCircle.goalHours} h</span></div><div className="mt-2 h-3 overflow-hidden rounded-full bg-tint"><div className="h-full rounded-full bg-gradient-to-r from-accent to-cyan-400 transition-[width] duration-700" style={{ width: `${Math.min(100, Math.round(data.myCircle.totalMinutes / (data.myCircle.goalHours * 60) * 100))}%` }}/></div><p className="mt-1 text-[11px] text-mute">{ar ? `سجلت أنت ${Math.floor(data.myCircle.myMinutes / 60)} س و${data.myCircle.myMinutes % 60} د هذا الأسبوع.` : `You logged ${Math.floor(data.myCircle.myMinutes / 60)}h ${data.myCircle.myMinutes % 60}m this week.`}</p><div className="mt-3 flex flex-wrap gap-2">{[30,60,90].map((minutes) => <button key={minutes} type="button" disabled={busy} onClick={() => act({ action: "log", minutes })} className="btn-outline px-3 py-2 text-xs">+{minutes} {ar ? "دقيقة مذاكرة" : "min studied"}</button>)}</div></div>
      <div className="grid gap-5 lg:grid-cols-2"><section className="rounded-2xl border border-line p-4"><div className="flex items-center justify-between gap-3"><div><h3 className="font-extrabold">{ar ? "قائمة مهام المجموعة" : "Shared task list"}</h3><p className="mt-1 text-xs text-mute">{data.myCircle.tasks.filter((task) => task.done).length}/{data.myCircle.tasks.length} {ar ? "مكتملة" : "completed"}</p></div></div><form onSubmit={addTask} className="mt-3 flex gap-2"><input value={taskTitle} onChange={(event) => setTaskTitle(event.target.value)} minLength={3} maxLength={120} required placeholder={ar ? "أضف خطوة صغيرة للمجموعة" : "Add a small group task"} className="min-w-0 flex-1 rounded-xl border border-line bg-bg px-3 py-2 text-sm"/><button disabled={busy} className="btn px-3 py-2 text-xs">{ar ? "إضافة" : "Add"}</button></form>{data.myCircle.tasks.length === 0 ? <p className="mt-4 text-xs text-mute">{ar ? "ابدأوا بإضافة أول مهمة." : "Add your first task to get started."}</p> : <ul className="mt-3 space-y-2">{data.myCircle.tasks.map((task) => <li key={task.id}><label className="flex cursor-pointer items-start gap-3 rounded-xl bg-tint/50 p-3 text-sm"><input type="checkbox" checked={task.done} onChange={() => act({ action: "toggleTask", taskId: task.id })} className="mt-0.5 size-4 accent-accent"/><span className={task.done ? "text-mute line-through" : ""}>{task.title}</span></label></li>)}</ul>}</section>
      <section className="rounded-2xl border border-line p-4"><h3 className="font-extrabold">{ar ? "موارد مثبتة للمجموعة" : "Pinned track resources"}</h3><p className="mt-1 text-xs text-mute">{ar ? "اختاروا من مكتبة Pathfinder عشان تفضل الموارد مرتبطة بالمسار." : "Choose resources from Pathfinder’s catalog so they stay tied to the track."}</p><form onSubmit={(event) => { event.preventDefault(); if (selectedResource) act({ action: "pin", skillId: selectedResource.skillId, url: selectedResource.url }); }} className="mt-3 space-y-2"><select value={resourceKey} onChange={(event) => setResourceKey(event.target.value)} required className="w-full rounded-xl border border-line bg-bg p-3 text-xs"><option value="">{ar ? "اختر موردًا" : "Choose a resource"}</option>{catalogSkills.map((skill) => <optgroup key={skill.id} label={skill.title}>{skill.resources.map((resource) => <option key={`${skill.id}|${resource.url}`} value={`${skill.id}|${resource.url}`}>{resource.title}</option>)}</optgroup>)}</select><button disabled={busy || !resourceKey} className="btn-outline px-3 py-2 text-xs">{ar ? "ثبّت المورد" : "Pin resource"}</button></form>{data.myCircle.pins.length === 0 ? <p className="mt-4 text-xs text-mute">{ar ? "مفيش موارد مثبتة لسه." : "No resources pinned yet."}</p> : <ul className="mt-3 space-y-2">{data.myCircle.pins.map((pin) => <li key={pin.id}><a href={pin.url} target="_blank" rel="noreferrer" className="flex items-center justify-between gap-2 rounded-xl bg-tint/50 p-3 text-xs font-semibold hover:text-accent"><span className="min-w-0 truncate">{pin.title}</span><span aria-hidden>↗</span></a></li>)}</ul>}</section></div>
      <p className="text-[11px] leading-5 text-mute">{ar ? "أسماء الأعضاء وبيانات التواصل لا تُعرض في الدائرة. خليوا النقاش داخل غرف Pathfinder، وبلّغوا عن أي إساءة." : "Member names and contact details are not shown in the circle. Keep discussion in Pathfinder rooms and report anything inappropriate."}</p>
    </section> : <div className="grid gap-5 lg:grid-cols-[1fr_.85fr]"><section className="space-y-3"><div><p className="text-xs font-extrabold uppercase tracking-[.15em] text-accent">{ar ? "مجموعات مفتوحة" : "OPEN CIRCLES"}</p><h2 className="mt-1 text-2xl font-black">{ar ? "انضم لمجموعة صغيرة" : "Join a small group"}</h2></div>{data?.circles.length ? <div className="space-y-3">{data.circles.map((circle) => <article key={circle.id} className="study-circle-card card flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4"><div><h3 className="font-extrabold">{circle.name}</h3><p className="mt-1 text-xs text-mute">{circle.memberCount}/5 {ar ? "أعضاء" : "members"} · {circle.goalHours} {ar ? "ساعات هدف أسبوعي" : "weekly goal hours"}</p></div><button type="button" disabled={busy || circle.memberCount >= 5} onClick={() => joinCircle(circle.id)} className="btn px-4 py-2 text-xs disabled:opacity-50">{circle.memberCount >= 5 ? (ar ? "مكتملة" : "Full") : (ar ? "انضم" : "Join")}</button></article>)}</div> : <div className="card rounded-2xl p-5 text-sm text-mute">{ar ? "مفيش دوائر مفتوحة للمسار ده. ابدأ واحدة وخلي غيرك ينضم." : "No open circles for this track yet. Start one and invite learners to join."}</div>}</section><form onSubmit={createCircle} className="card h-fit space-y-4 rounded-2xl p-5"><div><p className="text-xs font-extrabold uppercase tracking-[.15em] text-accent">{ar ? "ابدأ مجموعة" : "START A CIRCLE"}</p><h2 className="mt-1 text-xl font-black">{ar ? "حدد هدف الأسبوع" : "Set this week’s goal"}</h2><p className="mt-1 text-xs leading-5 text-mute">{ar ? "أنت هتكون أول عضو. العدد الأقصى ٥ عشان المجموعة تفضل صغيرة." : "You’ll be the first member. Circles are capped at five to keep them small."}</p></div><label className="block text-sm font-bold">{ar ? "اسم المجموعة" : "Circle name"}<input value={circleName} onChange={(event) => setCircleName(event.target.value)} minLength={3} maxLength={60} required placeholder={ar ? "مثال: ساعة ويب كل يوم" : "e.g. One hour of web practice"} className="mt-1 w-full rounded-xl border border-line bg-bg p-3 text-sm font-normal"/></label><label className="block text-sm font-bold">{ar ? "هدف ساعات المجموعة" : "Group weekly goal (hours)"}<input type="number" min={1} max={30} value={goalHours} onChange={(event) => setGoalHours(Number(event.target.value))} className="mt-1 w-full rounded-xl border border-line bg-bg p-3 text-sm font-normal"/></label><button disabled={busy} className="btn w-full">{ar ? "أنشئ دائرة المذاكرة" : "Create study circle"}</button></form></div>}
  </main>;
}
