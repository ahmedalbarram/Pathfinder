"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { useAuth } from "@/lib/use-auth";
import { useLang } from "@/lib/i18n";
import { StudyPresence } from "@/components/StudyPresence";

type RoomMessage = { id: string; text: string; at: string; userId: string; name: string; attachments?: AttachmentMeta[] };
type AttachmentMeta = { id: string; fileName: string; mimeType: string; size: number };

export function StudyRoom({ domain, track, title }: { domain: string; track: "undecided" | "soc" | "pentest"; title: string }) {
  const user = useAuth((state) => state.user);
  const { lang } = useLang();
  const ar = lang === "ar";
  const [messages, setMessages] = useState<RoomMessage[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [recording, setRecording] = useState(false);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderTimerRef = useRef<number | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const stickToBottomRef = useRef(true);
  const url = `/api/study/${domain}?track=${track}`;

  const refresh = useCallback(async () => {
    try {
      const response = await fetch(url, { cache: "no-store" });
      const data = await response.json() as { messages?: RoomMessage[]; message?: string };
      if (!response.ok) throw new Error(data.message ?? "Couldn't load the study room.");
      setMessages((current) => {
        const next = data.messages ?? [];
        return current.length === next.length && current.every((message, index) => message.id === next[index]?.id) ? current : next;
      }); setError("");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Couldn't load the study room."); }
  }, [url]);

  useEffect(() => {
    void refresh();
    const source = typeof EventSource !== "undefined" ? new EventSource(`/api/study/${domain}/stream?track=${track}`) : null;
    source?.addEventListener("message", () => { void refresh(); });
    const timer = window.setInterval(() => { if (document.visibilityState === "visible") void refresh(); }, 20000);
    return () => {
      source?.close();
      window.clearInterval(timer);
    };
  }, [domain, track, refresh]);

  useEffect(() => { if (stickToBottomRef.current) listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" }); }, [messages]);
  useEffect(() => () => { recorderRef.current?.stop(); streamRef.current?.getTracks().forEach((track) => track.stop()); if (recorderTimerRef.current) window.clearTimeout(recorderTimerRef.current); }, []);

  async function toggleRecording() {
    setError("");
    if (recording) { recorderRef.current?.stop(); setRecording(false); return; }
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") { setError(ar ? "تسجيل الصوت غير مدعوم في هذا المتصفح." : "Voice recording isn't supported in this browser."); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const preferredType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus") ? "audio/webm;codecs=opus" : undefined;
      const recorder = new MediaRecorder(stream, preferredType ? { mimeType: preferredType } : undefined);
      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (event) => { if (event.data.size) chunks.push(event.data); };
      recorder.onstop = () => {
        if (recorderTimerRef.current) window.clearTimeout(recorderTimerRef.current);
        const blob = new Blob(chunks, { type: recorder.mimeType || "audio/webm" });
        const extension = blob.type.includes("mp4") ? "m4a" : blob.type.includes("ogg") ? "ogg" : "webm";
        const voice = new File([blob], `voice-message-${Date.now()}.${extension}`, { type: blob.type.split(";")[0] });
        setSelectedFile(voice.size <= 8 * 1024 * 1024 ? voice : null);
        if (voice.size > 8 * 1024 * 1024) setError(ar ? "التسجيل أكبر من 8 ميجابايت. سجّل مقطعًا أقصر." : "The recording is over 8 MB. Record a shorter clip.");
        stream.getTracks().forEach((track) => track.stop()); streamRef.current = null; recorderRef.current = null;
      };
      recorder.onerror = () => { setError(ar ? "حصلت مشكلة أثناء التسجيل." : "The recording ran into a problem."); setRecording(false); stream.getTracks().forEach((track) => track.stop()); };
      recorder.start(); recorderRef.current = recorder; setRecording(true);
      recorderTimerRef.current = window.setTimeout(() => { if (recorder.state === "recording") { recorder.stop(); setRecording(false); } }, 90_000);
    } catch { setError(ar ? "اسمح للمتصفح باستخدام الميكروفون عشان تسجل." : "Allow microphone access to record a voice message."); }
  }

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if ((!text.trim() && !selectedFile) || busy) return;
    setBusy(true); setError("");
    try {
      const fileToSend = selectedFile;
      const payload = fileToSend ? new FormData() : null;
      if (payload && fileToSend) { payload.set("text", text); payload.set("track", track); payload.set("file", fileToSend); }
      const response = await fetch(`/api/study/${domain}`, { method: "POST", ...(payload ? { body: payload } : { headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text, track }) }) });
      const data = await response.json() as { message?: RoomMessage | string };
      const sent = data.message;
      if (!response.ok || !sent || typeof sent === "string") throw new Error(typeof sent === "string" ? sent : "Couldn't send your message.");
      setMessages((current) => current.some((item) => item.id === sent.id) ? current : [...current, sent].slice(-100));
      setText(""); setSelectedFile(null);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Couldn't send your message."); }
    finally { setBusy(false); }
  }

  async function clearMyRoom() {
    const prompt = ar ? "هتمسح سجل المحادثة من حسابك فقط. رسائل باقي الطلاب هتفضل موجودة. متأكد؟" : "This clears the old chat only from your account. Other learners keep their messages. Continue?";
    if (!window.confirm(prompt)) return;
    try {
      const response = await fetch(url, { method: "DELETE" });
      const data = await response.json() as { message?: string };
      if (!response.ok) throw new Error(data.message ?? "Couldn't clear your chat.");
      setMessages([]); setError("");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Couldn't clear your chat."); }
  }

  async function deleteMessage(messageId: string) {
    if (!window.confirm(ar ? "تمسح الرسالة دي من الغرفة لكل الأعضاء؟" : "Delete this message for everyone in the room?")) return;
    try {
      const response = await fetch(`/api/study/${domain}/${messageId}`, { method: "DELETE" });
      const data = await response.json() as { message?: string };
      if (!response.ok) throw new Error(data.message ?? "Couldn't delete this message.");
      setMessages((current) => current.filter((message) => message.id !== messageId)); setError("");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Couldn't delete this message."); }
  }

  return <main dir={ar ? "rtl" : "ltr"} className="study-room-page mx-auto max-w-6xl space-y-6 pb-14 sm:space-y-8">
    <header className="study-room-hero card relative isolate overflow-hidden rounded-[2rem] border-accent/20 p-6 sm:p-9 lg:p-11">
      <div className="study-room-hero-orb study-room-hero-orb-one" aria-hidden="true" /><div className="study-room-hero-orb study-room-hero-orb-two" aria-hidden="true" />
      <div className="relative z-10 flex flex-col gap-7 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-accent/20 bg-surface/70 px-3 py-1.5 text-xs font-extrabold tracking-wide text-accent backdrop-blur"><span className="study-live-dot" />{ar ? "مساحة مذاكرة جماعية" : "PATHFINDER STUDY ROOM"}</div>
          <h1 className="mt-5 text-3xl font-black leading-tight tracking-tight sm:text-4xl lg:text-5xl">{title}<span className="block text-brand">{ar ? "نتعلم سوا." : "Learn better, together."}</span></h1>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-mute sm:text-base">{ar ? "قابل متعلمين في نفس المسار، اسأل وشارك اللي بتتعلمه، واشتغلوا سوا خطوة بخطوة." : "Meet learners on your path, ask questions, share what you discover, and keep each other moving forward."}</p>
          <div className="mt-6 flex flex-wrap items-center gap-2 text-xs font-semibold text-mute"><span className="study-hero-tag"><span aria-hidden>⌁</span>{ar ? "نفس المسار" : "Same learning path"}</span><span className="study-hero-tag"><span aria-hidden>◷</span>{ar ? "تحديث مباشر" : "Live updates"}</span><span className="study-hero-tag"><span aria-hidden>✦</span>{ar ? "شات ومكالمات صوتية" : "Chat & voice calls"}</span></div>
        </div>
        <a href="/dashboard" className="study-dashboard-link inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl border border-line bg-surface/75 px-4 py-3 text-sm font-extrabold shadow-sm backdrop-blur transition hover:-translate-y-0.5 hover:border-accent/40 hover:text-accent">{ar ? "العودة لمساراتي" : "Back to my paths"}<span aria-hidden>{ar ? "←" : "→"}</span></a>
      </div>
      <div className="study-hero-decoration" aria-hidden="true"><span>✦</span><i /><i /><i /></div>
    </header>

    <StudyPresence domain={domain} track={track} />

    <section className="study-chat card overflow-hidden rounded-[1.75rem]" aria-label={ar ? "شات المذاكرة" : "Track study chat"}>
      <div className="study-chat-header flex flex-wrap items-center justify-between gap-4 border-b border-line px-5 py-5 sm:px-7">
        <div className="flex items-center gap-3.5"><span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-brand text-xl text-white shadow-lg shadow-accent/20">✦</span><div><div className="flex flex-wrap items-center gap-2"><h2 className="text-lg font-black tracking-tight sm:text-xl">{ar ? "شات المذاكرة" : "Study chat"}</h2><span className="study-group-badge">{ar ? "غرفة جماعية" : "GROUP ROOM"}</span></div><p className="mt-1 text-xs leading-5 text-mute">{ar ? "اسأل، شارك ملفاتك، واتعلموا من بعض." : "Ask questions, share files, and learn from one another."}</p></div></div>
        <div className="flex items-center gap-2"><span className="hidden items-center gap-2 rounded-xl bg-tint/70 px-3 py-2 text-[11px] font-semibold text-mute sm:inline-flex"><span className="study-live-dot" />{ar ? "مباشر" : "Live room"}</span><button type="button" onClick={clearMyRoom} className="rounded-xl border border-line px-3 py-2 text-xs font-bold text-mute transition hover:border-danger/30 hover:bg-danger/5 hover:text-danger">{ar ? "مسح محادثتي" : "Clear my view"}</button></div>
      </div>

      <div ref={listRef} onScroll={(event) => { const element = event.currentTarget; stickToBottomRef.current = element.scrollHeight - element.scrollTop - element.clientHeight < 120; }} className="study-message-list h-[min(62vh,620px)] space-y-4 overflow-y-auto px-4 py-5 sm:px-7 sm:py-7" aria-live="polite" aria-relevant="additions text">
        {messages.length === 0 && !error && <div className="study-empty-state grid min-h-[320px] place-items-center rounded-[1.5rem] px-6 py-10 text-center"><div className="max-w-sm"><span className="study-empty-icon mx-auto grid size-16 place-items-center rounded-[1.4rem] text-2xl text-accent">✦</span><p className="mt-5 text-lg font-black">{ar ? "ابدأوا أول نقاش" : "Start your first conversation"}</p><p className="mt-2 text-sm leading-6 text-mute">{ar ? "شارك سؤالًا أو فكرة بتتعلمها. كل الموجودين في المسار يقدروا يشاركوا معاك." : "Share a question or something you just learned. Everyone on this path can join in."}</p></div></div>}
        {messages.map((message, index) => {
          const mine = message.userId === user?.id;
          const initials = message.name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase() || "L";
          return <article key={message.id} className={`study-message-in flex max-w-[94%] gap-2.5 sm:max-w-[82%] ${mine ? "ms-auto flex-row-reverse" : "me-auto"}`} style={{ animationDelay: `${Math.min(index, 8) * 35}ms` }}>
            <span className={`mt-1 grid size-9 shrink-0 place-items-center rounded-xl text-[11px] font-black ${mine ? "bg-brand text-white" : "border border-line bg-surface text-accent"}`} aria-hidden="true">{mine ? (ar ? "أنت" : "ME") : initials}</span>
            <div className={`min-w-0 flex-1 rounded-2xl border px-4 py-3.5 shadow-sm ${mine ? "study-message-mine rounded-tr-md border-accent/20" : "rounded-tl-md border-line bg-surface"}`}>
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1"><p className={`truncate text-xs font-extrabold ${mine ? "text-accent" : "text-ink"}`}>{mine ? (ar ? "أنت" : "You") : message.name}</p><div className="flex items-center gap-2"><time className="shrink-0 text-[10px] font-medium text-mute" dateTime={message.at}>{new Date(message.at).toLocaleTimeString(ar ? "ar-EG" : "en-US", { hour: "2-digit", minute: "2-digit" })}</time>{mine && <button type="button" onClick={() => deleteMessage(message.id)} aria-label={ar ? "احذف رسالتي" : "Delete my message"} className="rounded-lg px-2 py-1 text-[10px] font-bold text-mute transition hover:bg-danger/10 hover:text-danger">{ar ? "حذف" : "Delete"}</button>}</div></div>
              {message.text && <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-7">{message.text}</p>}
              {message.attachments?.map((attachment) => {
                const fileUrl = `/api/study/${domain}/${attachment.id}`;
                return <div key={attachment.id} className="mt-3">{attachment.mimeType.startsWith("image/") ? <a href={fileUrl} target="_blank" rel="noreferrer" className="inline-block overflow-hidden rounded-xl border border-line bg-bg"><img src={fileUrl} alt={attachment.fileName} loading="lazy" className="max-h-72 max-w-full object-contain transition duration-300 hover:scale-[1.02]" /></a> : attachment.mimeType.startsWith("audio/") ? <audio controls preload="none" src={fileUrl} className="h-10 max-w-full" aria-label={ar ? "رسالة صوتية" : "Voice message"} /> : <a href={fileUrl} className="group flex items-center gap-3 rounded-xl border border-line bg-bg/70 px-3.5 py-3 text-sm font-semibold transition hover:border-accent/40 hover:bg-accent/5"><span className="grid size-9 shrink-0 place-items-center rounded-xl bg-accent/10 text-accent" aria-hidden="true">↧</span><span className="min-w-0 flex-1 truncate">{attachment.fileName}</span><span className="shrink-0 text-[11px] text-mute">{(attachment.size / 1024 / 1024).toFixed(1)} MB</span></a>}</div>;
              })}
            </div>
          </article>;
        })}
      </div>

      {error && <p role="alert" className="mx-4 mb-3 rounded-2xl border border-amber-500/20 bg-amber-500/10 px-4 py-3 text-sm leading-6 text-amber-800 dark:text-amber-200 sm:mx-7">{error}{error.includes("Sign in") && <a className="ms-2 font-bold underline underline-offset-4" href="/login">{ar ? "تسجيل الدخول" : "Log in"}</a>}</p>}
      <form onSubmit={send} className="study-composer border-t border-line p-4 sm:p-6">
        {selectedFile && <div className="mb-3 flex items-center justify-between gap-3 rounded-2xl border border-accent/20 bg-accent/5 px-4 py-3 text-xs"><span className="min-w-0 truncate font-semibold">{selectedFile.name} · {(selectedFile.size / 1024 / 1024).toFixed(1)} MB</span><button type="button" onClick={() => setSelectedFile(null)} className="shrink-0 rounded-lg px-2 py-1 font-bold text-danger transition hover:bg-danger/10">{ar ? "إزالة" : "Remove"}</button></div>}
        <div className="study-composer-field flex items-end gap-2 rounded-[1.35rem] border border-line bg-bg p-2 transition focus-within:border-accent/50 focus-within:ring-4 focus-within:ring-accent/10 sm:gap-3 sm:p-2.5">
          <label className="sr-only" htmlFor="study-message">{ar ? "اكتب رسالة" : "Write a message"}</label>
          <textarea id="study-message" value={text} onChange={(event) => setText(event.target.value)} maxLength={1200} rows={2} placeholder={ar ? "اكتب رسالتك للمجموعة…" : "Message your study group…"} className="min-h-12 max-h-36 min-w-0 flex-1 resize-y bg-transparent px-3 py-2 text-sm leading-6 outline-none placeholder:text-mute/80" />
          <button disabled={busy || (!text.trim() && !selectedFile)} className="study-send-button inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-brand px-4 text-sm font-extrabold text-white shadow-lg shadow-accent/15 transition hover:-translate-y-0.5 hover:shadow-accent/25 disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50 sm:px-5">{busy ? (ar ? "جارٍ الإرسال…" : "Sending…") : (ar ? "إرسال" : "Send")}<span aria-hidden>{ar ? "←" : "→"}</span></button>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2"><label className="study-tool-button cursor-pointer"> <span aria-hidden>＋</span>{ar ? "إرفاق ملف" : "Attach file"}<input type="file" accept="image/jpeg,image/png,image/gif,image/webp,audio/webm,audio/ogg,audio/mp4,audio/mpeg,audio/wav,audio/aac,application/pdf,text/plain,text/csv,.docx,.xlsx,.pptx" className="sr-only" onChange={(event) => { const file = event.target.files?.[0]; event.target.value = ""; if (!file) return; if (file.size > 8 * 1024 * 1024) { setError(ar ? "الحد الأقصى لحجم الملف 8 ميجابايت." : "Files must be smaller than 8 MB."); return; } setError(""); setSelectedFile(file); }} /></label><button type="button" disabled={busy} onClick={toggleRecording} className={`study-tool-button ${recording ? "study-recording" : ""}`}>{recording ? <><span className="study-record-dot" />{ar ? "إيقاف التسجيل" : "Stop recording"}</> : <><span aria-hidden>◉</span>{ar ? "تسجيل صوت" : "Record voice"}</>}</button></div>
          <span className="text-[10px] font-medium text-mute">{ar ? "صور، صوت، PDF وملفات Office · حتى 8 MB" : "Images, voice, PDF & Office files · up to 8 MB"}</span>
        </div>
      </form>
    </section>
    <p className="mx-auto max-w-3xl px-2 text-center text-xs leading-6 text-mute">{ar ? "خلي مساحة المذاكرة آمنة ومحترمة. متشاركش كلمات مرور أو بيانات خاصة أو ملفات سرية." : "Keep this a respectful, safe space. Never share passwords, private details, or confidential work."}</p>
  </main>;
}
