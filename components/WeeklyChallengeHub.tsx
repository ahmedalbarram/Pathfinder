"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { DOMAINS } from "@/lib/config";
import { useLang } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import { DOMAIN_IDS, type DomainId } from "@/lib/types";

type Challenge = { domain: DomainId; domainTitle: string; weekKey: string; skillId: string; skillTitle: string; title: string; prompt: string; criteria: string[] };
type Entry = { id: string; skillId: string; summary: string; url: string | null; createdAt: string; votes: number; voted: boolean; isMine: boolean };
type ChallengeData = { challenge: Challenge; entries: Entry[] };

export function WeeklyChallengeHub() {
  const { lang } = useLang();
  const ar = lang === "ar";
  const profile = useStore((state) => state.profile);
  const paths = useStore((state) => state.paths);
  const [selectedDomain, setSelectedDomain] = useState<DomainId | null>(null);
  const domain = selectedDomain ?? profile?.domain ?? "web";
  const [data, setData] = useState<ChallengeData | null>(null);
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState("");
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const myEntry = data?.entries.find((entry) => entry.isMine);
  const roomTrack = useMemo(() => profile?.domain === domain ? profile.track : paths ? Object.values(paths).find((path) => path.profile.domain === domain)?.profile.track : undefined, [profile, paths, domain]) ?? "undecided";

  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get("domain");
    if (requested && (DOMAIN_IDS as readonly string[]).includes(requested)) setSelectedDomain(requested as DomainId);
  }, []);

  const refresh = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const response = await fetch(`/api/challenges?domain=${encodeURIComponent(domain)}`, { cache: "no-store" });
      const payload = await response.json() as ChallengeData & { message?: string };
      if (!response.ok) throw new Error(payload.message ?? "Could not load this week's challenge.");
      setData(payload);
      const own = payload.entries.find((entry) => entry.isMine);
      if (own) { setSummary(own.summary); setUrl(own.url ?? ""); }
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not load this week's challenge."); }
    finally { setLoading(false); }
  }, [domain]);
  useEffect(() => { void refresh(); }, [refresh]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault(); setBusy(true); setError(""); setMessage("");
    try {
      const response = await fetch("/api/challenges", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ domain, summary, ...(url.trim() ? { url: url.trim() } : {}) }) });
      const payload = await response.json() as { message?: string };
      if (!response.ok) throw new Error(payload.message ?? "Could not submit your solution.");
      setMessage(ar ? "تم حفظ حلك وظهر للمجموعة باسم مجهول." : "Your solution is saved and shown anonymously to the group.");
      await refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not submit your solution."); }
    finally { setBusy(false); }
  };

  const vote = async (id: string) => {
    try {
      const response = await fetch(`/api/challenges/${encodeURIComponent(id)}/vote`, { method: "POST" });
      const payload = await response.json() as { voted?: boolean; message?: string };
      if (!response.ok) throw new Error(payload.message ?? "Could not update your vote.");
      setData((current) => current ? { ...current, entries: current.entries.map((entry) => entry.id === id ? { ...entry, voted: Boolean(payload.voted), votes: entry.votes + (payload.voted ? 1 : -1) } : entry) } : current);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not update your vote."); }
  };

  return <main className="weekly-challenge-page mx-auto max-w-6xl space-y-7 px-4 py-7 sm:px-7 sm:py-10">
    <header className="weekly-challenge-hero relative overflow-hidden rounded-[2rem] border border-line p-6 sm:p-9"><span aria-hidden className="weekly-challenge-orb"/><div className="relative max-w-3xl"><p className="text-xs font-extrabold uppercase tracking-[.18em] text-accent">{ar ? "تحدٍ صغير كل أسبوع" : "A SMALL BUILD, EVERY WEEK"}</p><h1 className="mt-2 text-3xl font-black sm:text-4xl">{ar ? "تحدي المسار الأسبوعي" : "Weekly track challenge"}</h1><p className="mt-3 text-sm leading-7 text-mute">{ar ? "حوّل مهارة من مسارك لتطبيق صغير، شارك طريقتك، وشوف حلول زملائك. المشاركات تظهر بدون أسماء." : "Turn a skill from your track into a small build, share your approach, and learn from peers’ solutions. Submissions are anonymous."}</p>
      <label className="mt-5 block max-w-sm text-sm font-bold">{ar ? "اختار المسار" : "Choose a track"}<select value={domain} onChange={(event) => { setSelectedDomain(event.target.value as DomainId); setMessage(""); }} className="mt-2 w-full rounded-xl border border-line bg-surface px-4 py-3">{DOMAIN_IDS.map((id) => <option value={id} key={id}>{DOMAINS[id].title}</option>)}</select></label>
    </div></header>
    {message && <p role="status" className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 px-4 py-3 text-sm font-semibold text-emerald-800 dark:text-emerald-200">{message}</p>}{error && <div role="alert" className="rounded-xl border border-danger/20 bg-danger/5 px-4 py-3 text-sm text-danger">{error}{error.includes("sign-in") && <Link href="/login?next=%2Fchallenges" className="ms-2 font-bold underline">{ar ? "سجّل الدخول" : "Sign in"}</Link>}</div>}
    {loading ? <div className="card rounded-2xl p-6 text-sm text-mute">{ar ? "جارٍ تحميل التحدي…" : "Loading this week’s challenge…"}</div> : !data ? <button type="button" onClick={() => void refresh()} className="btn-outline">{ar ? "حاول مرة أخرى" : "Try again"}</button> : <>
      <section className="card overflow-hidden rounded-3xl"><div className="border-b border-line bg-tint/60 p-5 sm:p-7"><div className="flex flex-wrap items-center justify-between gap-3"><span className="rounded-full bg-accent/10 px-3 py-1 text-xs font-extrabold text-accent">{data.challenge.domainTitle}</span><time className="text-xs font-semibold text-mute">{ar ? "أسبوع يبدأ" : "Week of"} {new Date(`${data.challenge.weekKey}T00:00:00`).toLocaleDateString(ar ? "ar-EG" : "en-US", { month: "long", day: "numeric" })}</time></div><p className="mt-4 text-xs font-bold uppercase tracking-wide text-accent">{data.challenge.skillTitle}</p><h2 className="mt-1 text-2xl font-black">{data.challenge.title}</h2><p className="mt-3 max-w-3xl text-sm leading-7 text-mute">{data.challenge.prompt}</p></div><div className="grid gap-6 p-5 sm:p-7 lg:grid-cols-[1.2fr_.8fr]"><div><h3 className="font-extrabold">{ar ? "المطلوب منك" : "Your mini-challenge"}</h3><ul className="mt-3 space-y-2">{data.challenge.criteria.map((criterion) => <li key={criterion} className="flex gap-2 text-sm leading-6"><span className="text-accent">✓</span><span>{criterion}</span></li>)}</ul></div><form onSubmit={(event) => void submit(event)} className="space-y-3 rounded-2xl border border-line bg-bg p-4"><div><h3 className="font-extrabold">{ar ? "شارك حلك" : "Share your solution"}</h3><p className="mt-1 text-xs leading-5 text-mute">{ar ? "اكتب شرحًا واضحًا. اسمك وصورتك مش هيظهروا، لكن الرابط العام ممكن يكشف هويتك." : "Explain your approach. Your name and photo stay hidden, but a public link may identify you."}</p></div><label className="block text-xs font-bold">{ar ? "شرح الحل" : "Solution notes"}<textarea required minLength={30} maxLength={1800} rows={5} value={summary} onChange={(event) => setSummary(event.target.value)} className="mt-1 w-full rounded-xl border border-line bg-surface p-3 text-sm font-normal leading-6" placeholder={ar ? "إيه اللي بنيته؟ وليه اخترت الطريقة دي؟" : "What did you build, and why did you choose this approach?"}/></label><label className="block text-xs font-bold">{ar ? "رابط (اختياري)" : "Project link (optional)"}<input type="url" value={url} onChange={(event) => setUrl(event.target.value)} placeholder="https://…" className="mt-1 w-full rounded-xl border border-line bg-surface p-3 text-sm font-normal"/></label><button disabled={busy} className="btn w-full disabled:opacity-50">{busy ? (ar ? "جارٍ الحفظ…" : "Saving…") : (ar ? "انشر الحل" : myEntry ? "Update my solution" : "Publish solution")}</button></form></div></section>
      <section className="space-y-4"><div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-extrabold uppercase tracking-[.15em] text-accent">01 · {ar ? "اتعلم من غيرك" : "LEARN FROM PEERS"}</p><h2 className="mt-1 text-2xl font-black">{ar ? "حلول المتعلمين" : "Learner solutions"}</h2></div><Link href={`/study/${domain}?track=${encodeURIComponent(roomTrack)}`} className="btn-outline">{ar ? "ناقش التحدي في غرفة المذاكرة" : "Discuss in the study room"} →</Link></div>
        {data.entries.length === 0 ? <div className="card rounded-2xl p-6 text-sm text-mute">{ar ? "لسه مفيش حلول منشورة. ابدأ وشارك أول حل للمجموعة." : "No solutions yet. Share the first one to get the conversation started."}</div> : <div className="grid gap-4 md:grid-cols-2">{data.entries.map((entry, index) => <article key={entry.id} className="weekly-challenge-entry card rounded-2xl p-5" style={{ animationDelay: `${index * 55}ms` }}><div className="flex items-center justify-between gap-3"><span className="rounded-full bg-tint px-2.5 py-1 text-[10px] font-bold text-mute">{entry.isMine ? (ar ? "حلك" : "Your solution") : (ar ? "حل مجهول" : "Anonymous solution")}</span><time className="text-[10px] text-mute">{new Date(entry.createdAt).toLocaleDateString(ar ? "ar-EG" : "en-US", { month: "short", day: "numeric" })}</time></div><p className="mt-4 whitespace-pre-wrap text-sm leading-6">{entry.summary}</p>{entry.url && <a href={entry.url} target="_blank" rel="noreferrer" className="mt-3 inline-block text-xs font-bold text-accent underline underline-offset-4">{ar ? "افتح المشروع" : "Open project"} ↗</a>}<div className="mt-4 flex items-center justify-between border-t border-line pt-3"><span className="text-xs text-mute">{entry.votes} {ar ? "صوت" : "votes"}</span>{!entry.isMine && <button type="button" onClick={() => void vote(entry.id)} className={`rounded-xl px-3 py-2 text-xs font-bold transition ${entry.voted ? "bg-accent text-white" : "bg-tint hover:bg-accent/10"}`}>{entry.voted ? (ar ? "صوتك مسجل ✓" : "Voted ✓") : (ar ? "صوّت للحل" : "Vote for solution")}</button>}</div></article>)}</div>}
      </section>
    </>}
    <p className="text-center text-[11px] leading-5 text-mute">{ar ? "تجنب نشر بيانات شخصية أو أسرار أو ملفات خاصة. التحديات للتعلم والتعاون باحترام." : "Keep personal details, credentials, and private files out of submissions. Be constructive and respectful."}</p>
  </main>;
}
