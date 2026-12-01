"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { DOMAIN_IDS } from "@/lib/types";
import { DOMAINS } from "@/lib/config";
import { getSkill, skillsInDomain } from "@/lib/content";
import { fullPlan, useStore } from "@/lib/store";
import { useAuth } from "@/lib/use-auth";
import { useLang } from "@/lib/i18n";

type Message = { role: "user" | "assistant"; content: string };
type RecognitionResult = { transcript: string; isFinal?: boolean };
type RecognitionAlternative = ArrayLike<RecognitionResult> & { isFinal?: boolean };
type RecognitionEvent = { results: ArrayLike<RecognitionAlternative>; resultIndex?: number };
type SpeechRecognizer = {
  lang: string; continuous: boolean; interimResults: boolean;
  start: () => void; stop: () => void;
  onresult: ((event: RecognitionEvent) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  onstart: (() => void) | null;
};
type SpeechRecognizerConstructor = new () => SpeechRecognizer;

const COPY = {
  en: {
    name: "Pathfinder AI", tagline: "Your learning companion", open: "Open Pathfinder AI", close: "Close Pathfinder AI",
    welcome: "Hi! I can help explain this step, give you an example, or point you to a useful resource. What are you stuck on?",
    placeholder: "Ask about this step…", send: "Send message", signIn: "Sign in to chat with Pathfinder AI", signInButton: "Sign in",
    recording: "Listening… speak your question", processing: "Thinking through your question…", microphone: "Ask by voice", stop: "Stop listening",
    voiceChat: "Start voice chat", endVoiceChat: "End voice chat", voiceListening: "Listening to you", voiceThinking: "Preparing a reply", voiceSpeaking: "Pathfinder is speaking", voiceHint: "Speak naturally. Browser speech recognition hears you; Pathfinder AI prepares each reply.",
    read: "Read answer aloud", stopReading: "Stop reading", voiceMissing: "No Arabic speech voice is installed in Windows yet. Install an Arabic text-to-speech voice, then reopen the browser.", config: "The AI service is not configured yet. Please try again later.",
    denied: "Microphone access was blocked. Allow it in your browser settings, or type your question instead.", unsupported: "Voice input is not supported here. You can still type your question.",
    speechError: "Voice recognition is unavailable right now. Check your connection or try Chrome or Edge.",
  },
  ar: {
    name: "مساعد Pathfinder", tagline: "رفيقك في التعلّم", open: "افتح مساعد Pathfinder", close: "أغلق المساعد",
    welcome: "أهلًا! أقدر أشرحلك الخطوة دي، أديك مثال، أو أرشحلك مصدر مناسب. إيه اللي واقف معاك؟",
    placeholder: "اسأل عن الخطوة دي…", send: "إرسال السؤال", signIn: "سجّل دخولك عشان تتكلم مع مساعد Pathfinder", signInButton: "تسجيل الدخول",
    recording: "بسمع سؤالك… اتكلم", processing: "بفكر في سؤالك…", microphone: "اسأل بصوتك", stop: "أوقف الاستماع",
    voiceChat: "ابدأ محادثة صوتية", endVoiceChat: "إنهاء المحادثة الصوتية", voiceListening: "سامعك… اتكلم براحتك", voiceThinking: "بجهزلك الرد", voiceSpeaking: "Pathfinder بيرد عليك", voiceHint: "اتكلم براحتك. المتصفح بيتعرف على كلامك، ومساعد Pathfinder بيجهز الرد.",
    read: "اسمع الإجابة", stopReading: "أوقف القراءة", voiceMissing: "مش لاقي صوت عربي مثبت في ويندوز. نزّل صوت تحويل النص العربي لكلام وبعدها افتح المتصفح تاني.", config: "خدمة المساعد مش متظبطة دلوقت. جرّب تاني بعد شوية.",
    denied: "إذن الميكروفون مرفوض. فعّله من إعدادات المتصفح أو اكتب سؤالك.", unsupported: "الإدخال الصوتي مش مدعوم هنا. تقدر تكتب سؤالك.",
    speechError: "التعرف على الكلام مش متاح حاليًا. اتأكد من الاتصال وجرب Chrome أو Edge.",
  },
} as const;

function AssistantMark({ className = "size-6" }: { className?: string }) {
  return <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden><path d="M16 4a11 11 0 0 0-9.3 16.9L5.5 27l6.2-1.7A11 11 0 1 0 16 4Z" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round"/><path d="M12 14v.1m8-.1v.1m-8 4.1c2.2 2.1 5.8 2.1 8 0" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"/><path d="M24.8 4.5v4m-2-2h4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/></svg>;
}

export function PathfinderAssistant({ initialOpen = false }: { initialOpen?: boolean }) {
  const pathname = usePathname();
  const { lang } = useLang();
  const copy = COPY[lang];
  const user = useAuth((state) => state.user);
  const authLoading = useAuth((state) => state.loading);
  const profile = useStore((state) => state.profile);
  const completed = useStore((state) => state.completed);
  const [open, setOpen] = useState(initialOpen);
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [recording, setRecording] = useState(false);
  const [voiceChat, setVoiceChat] = useState(false);
  const [voiceListening, setVoiceListening] = useState(false);
  const [voiceDraft, setVoiceDraft] = useState("");
  const [speakingIndex, setSpeakingIndex] = useState<number | null>(null);
  const [error, setError] = useState("");
  const messagesRef = useRef<Message[]>([]);
  const listRef = useRef<HTMLDivElement>(null);
  const recognizerRef = useRef<SpeechRecognizer | null>(null);
  const voiceChatRef = useRef(false);
  const voiceProcessingRef = useRef(false);
  const voiceRestartTimerRef = useRef<number | null>(null);
  const voiceSilenceTimerRef = useRef<number | null>(null);

  const pageContext = useMemo(() => {
    const segments = pathname.split("/").filter(Boolean);
    const routeDomain = segments[0] === "tracks" && DOMAIN_IDS.includes(segments[1] as (typeof DOMAIN_IDS)[number]) ? segments[1] as (typeof DOMAIN_IDS)[number] : undefined;
    const requestedSkill = segments[0] === "skills" ? getSkill(segments[1] ?? "") : undefined;
    const currentProfile = profile;
    const plan = currentProfile ? fullPlan(currentProfile) : [];
    const routePhase = segments[0] === "tracks" && segments[2] === "quiz" ? segments[3] : undefined;
    const domainSkills = routeDomain ? skillsInDomain(routeDomain) : [];
    const activeSkill = requestedSkill ?? (routePhase ? domainSkills.find((skill) => skill.phase === routePhase && !completed[skill.id]) ?? domainSkills.find((skill) => skill.phase === routePhase) : undefined) ?? (routeDomain ? domainSkills.find((skill) => !completed[skill.id]) ?? domainSkills[0] : undefined) ?? plan.find((skill) => !completed[skill.id]);
    const domain = routeDomain ?? requestedSkill?.domain ?? currentProfile?.domain;
    const phase = routePhase ?? activeSkill?.phase;
    return { domain, skillId: activeSkill?.id, skillTitle: activeSkill?.title, phase };
  }, [pathname, profile, completed]);

  useEffect(() => {
    if (!open) return;
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, open, busy]);

  useEffect(() => { messagesRef.current = messages; }, [messages]);

  useEffect(() => () => {
    voiceChatRef.current = false;
    if (voiceRestartTimerRef.current !== null) window.clearTimeout(voiceRestartTimerRef.current);
    if (voiceSilenceTimerRef.current !== null) window.clearTimeout(voiceSilenceTimerRef.current);
    recognizerRef.current?.stop();
    if (typeof window !== "undefined") window.speechSynthesis?.cancel();
  }, []);

  function resumeVoiceListening() {
    if (!voiceChatRef.current) return;
    voiceProcessingRef.current = false;
    if (voiceRestartTimerRef.current !== null) window.clearTimeout(voiceRestartTimerRef.current);
    voiceRestartTimerRef.current = window.setTimeout(() => {
      if (voiceChatRef.current && !voiceProcessingRef.current) startRecognition(true);
    }, 450);
  }

  async function requestAnswer(history: Message[], voiceReply = false, voiceMode = false) {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/assistant", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ messages: history, ...(voiceMode ? { mode: "voice-chat" } : {}), ...pageContext }),
        });
      const data = await response.json() as { answer?: string; message?: string };
      if (!response.ok || !data.answer) throw new Error(data.message ?? "I couldn't answer that just now. Please try again.");
      const nextMessages = [...history, { role: "assistant" as const, content: data.answer }];
      messagesRef.current = nextMessages.slice(-12);
      setMessages(nextMessages.slice(-12));
      if (voiceReply) speak(data.answer, nextMessages.length - 1, voiceChatRef.current);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "I couldn't answer that just now. Please try again.");
      if (voiceReply && voiceChatRef.current) resumeVoiceListening();
    } finally {
      setBusy(false);
    }
  }

  function speak(text: string, index = -1, resumeAfter = false) {
    if (!window.speechSynthesis) {
      if (resumeAfter) { setError(copy.unsupported); resumeVoiceListening(); }
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    const voices = window.speechSynthesis.getVoices();
    const isArabic = /[\u0600-\u06FF]/.test(text);
    if (isArabic) {
      utterance.lang = "ar-EG";
      const arabicVoice = voices.find((voice) => voice.lang.toLowerCase() === "ar-eg")
        ?? voices.find((voice) => voice.lang.toLowerCase().startsWith("ar"))
        ?? null;
      if (!arabicVoice) { setError(copy.voiceMissing); setSpeakingIndex(null); if (resumeAfter) resumeVoiceListening(); return; }
      utterance.voice = arabicVoice;
    } else {
      utterance.lang = "en-US";
      utterance.voice = voices.find((voice) => voice.lang.toLowerCase().startsWith("en-us"))
        ?? voices.find((voice) => voice.lang.toLowerCase().startsWith("en"))
        ?? null;
    }
    utterance.rate = 1.04;
    utterance.onstart = () => setSpeakingIndex(index);
    utterance.onend = () => { setSpeakingIndex(null); if (resumeAfter) resumeVoiceListening(); };
    utterance.onerror = () => { setSpeakingIndex(null); if (resumeAfter) resumeVoiceListening(); };
    setSpeakingIndex(index);
    window.speechSynthesis.speak(utterance);
  }

  function toggleSpeaking(text: string, index: number) {
    if (speakingIndex === index) {
      window.speechSynthesis?.cancel();
      setSpeakingIndex(null);
      return;
    }
    speak(text, index);
  }

  function submitVoiceTurn(text: string) {
    const content = text.trim();
    if (!content || !voiceChatRef.current || voiceProcessingRef.current) return;
    voiceProcessingRef.current = true;
    setVoiceDraft("");
    if (voiceSilenceTimerRef.current !== null) window.clearTimeout(voiceSilenceTimerRef.current);
    voiceSilenceTimerRef.current = null;
    recognizerRef.current?.stop();
    const next = [...messagesRef.current, { role: "user" as const, content }].slice(-10);
    messagesRef.current = next;
    setMessages(next);
    void requestAnswer(next, true, true);
  }

  function startRecognition(forVoiceChat: boolean) {
    const speechWindow = window as typeof window & { SpeechRecognition?: SpeechRecognizerConstructor; webkitSpeechRecognition?: SpeechRecognizerConstructor };
    const Recognition = speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;
    if (!Recognition) {
      setError(copy.unsupported);
      if (forVoiceChat) { voiceChatRef.current = false; setVoiceChat(false); }
      return;
    }
    const recognizer = new Recognition();
    recognizer.lang = lang === "ar" ? "ar-EG" : "en-US";
    recognizer.continuous = forVoiceChat;
    recognizer.interimResults = forVoiceChat;
    recognizer.onstart = () => {
      if (forVoiceChat) setVoiceListening(true);
      else setRecording(true);
    };
    recognizer.onresult = (event) => {
      const transcripts: string[] = [];
      let hasFinalResult = false;
      const startAt = forVoiceChat ? 0 : Math.max(0, event.resultIndex ?? 0);
      for (let index = startAt; index < event.results.length; index += 1) {
        const result = event.results[index];
        if (result?.[0]?.transcript && (forVoiceChat || result.isFinal !== false)) transcripts.push(result[0].transcript);
        if (result?.isFinal) hasFinalResult = true;
      }
      const content = transcripts.join(" ").trim();
      if (!content || (forVoiceChat && (!voiceChatRef.current || voiceProcessingRef.current))) return;
      if (forVoiceChat) {
        setVoiceDraft(content);
        if (voiceSilenceTimerRef.current !== null) window.clearTimeout(voiceSilenceTimerRef.current);
        // Interim results arrive while the learner is speaking. Submit as soon
        // as a short pause is detected instead of waiting for recognition to end.
        voiceSilenceTimerRef.current = window.setTimeout(() => submitVoiceTurn(content), hasFinalResult ? 240 : 650);
        return;
      }
      recognizer.stop();
      const next = [...messagesRef.current, { role: "user" as const, content }].slice(-10);
      messagesRef.current = next;
      setMessages(next);
      void requestAnswer(next, true);
    };
    recognizer.onerror = (event) => {
      if (event.error === "no-speech") return;
      setError(event.error === "not-allowed" || event.error === "service-not-allowed" ? copy.denied : copy.speechError);
      if (forVoiceChat) { voiceChatRef.current = false; voiceProcessingRef.current = false; setVoiceChat(false); }
      setVoiceListening(false);
      setRecording(false);
    };
    recognizer.onend = () => {
      if (recognizerRef.current === recognizer) recognizerRef.current = null;
      setVoiceListening(false);
      setRecording(false);
      if (forVoiceChat && voiceChatRef.current && !voiceProcessingRef.current && voiceSilenceTimerRef.current === null) resumeVoiceListening();
    };
    recognizerRef.current = recognizer;
    try { recognizer.start(); }
    catch {
      recognizerRef.current = null;
      setError(copy.denied);
      if (forVoiceChat) { voiceChatRef.current = false; setVoiceChat(false); }
      setVoiceListening(false);
      setRecording(false);
    }
  }

  function toggleVoiceChat() {
    if (voiceChatRef.current) {
      voiceChatRef.current = false;
      voiceProcessingRef.current = false;
      if (voiceRestartTimerRef.current !== null) window.clearTimeout(voiceRestartTimerRef.current);
      if (voiceSilenceTimerRef.current !== null) window.clearTimeout(voiceSilenceTimerRef.current);
      voiceRestartTimerRef.current = null;
      voiceSilenceTimerRef.current = null;
      recognizerRef.current?.stop();
      window.speechSynthesis?.cancel();
      setVoiceChat(false);
      setVoiceListening(false);
      setVoiceDraft("");
      setSpeakingIndex(null);
      return;
    }
    setError("");
    voiceProcessingRef.current = false;
    voiceChatRef.current = true;
    setVoiceChat(true);
    setVoiceDraft("");
    startRecognition(true);
  }

  async function sendText(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const content = draft.trim();
    if (!content || busy || !user) return;
    const next = [...messages, { role: "user" as const, content }].slice(-10);
    messagesRef.current = next;
    setMessages(next);
    setDraft("");
    await requestAnswer(next);
  }

  async function askQuick(prompt: string) {
    if (!user || busy) return;
    const next = [...messages, { role: "user" as const, content: prompt }].slice(-10);
    messagesRef.current = next;
    setMessages(next);
    await requestAnswer(next);
  }

  async function toggleRecording() {
    if (recording) { recognizerRef.current?.stop(); setRecording(false); return; }
    setError("");
    startRecognition(false);
  }

  return <>
    {open && <section aria-label={copy.name} className="assistant-panel fixed inset-x-3 bottom-20 z-50 flex max-h-[min(76vh,660px)] flex-col overflow-hidden rounded-3xl border border-line bg-surface shadow-2xl sm:inset-x-auto sm:end-6 sm:w-[390px]">
      <header className="assistant-header flex items-center gap-2 px-3 py-3.5 text-white sm:gap-3 sm:px-4">
        <span className="grid size-10 shrink-0 place-items-center rounded-2xl border border-white/20 bg-white/10"><AssistantMark /></span>
        <div className="min-w-0 flex-1"><h2 className="truncate text-sm font-extrabold">{copy.name}</h2><p className="text-xs text-white/75">{pageContext.skillTitle ?? (pageContext.domain ? DOMAINS[pageContext.domain].title : copy.tagline)}</p></div>
        {user && <button type="button" onClick={toggleVoiceChat} disabled={busy && !voiceChat} aria-label={voiceChat ? copy.endVoiceChat : copy.voiceChat} title={voiceChat ? copy.endVoiceChat : copy.voiceChat} className={`flex shrink-0 items-center gap-1.5 rounded-xl px-2.5 py-2 text-[10px] font-extrabold transition sm:text-xs ${voiceChat ? "bg-rose-400/20 text-white ring-1 ring-white/20" : "bg-white/10 text-white hover:bg-white/20 disabled:opacity-50"}`}><span aria-hidden>{voiceChat ? "■" : "♫"}</span><span className="max-w-24 truncate">{voiceChat ? copy.endVoiceChat : copy.voiceChat}</span></button>}
        <button type="button" onClick={() => { if (voiceChatRef.current) toggleVoiceChat(); setOpen(false); }} aria-label={copy.close} className="grid size-9 shrink-0 place-items-center rounded-xl text-xl text-white/75 transition hover:bg-white/10 hover:text-white">×</button>
      </header>
      {voiceChat && <div className="assistant-voice-mode flex items-center gap-3 border-b border-line px-4 py-3" dir={lang === "ar" ? "rtl" : "ltr"} aria-live="polite">
        <span className={`assistant-voice-orb ${voiceListening && !busy ? "is-listening" : busy || speakingIndex !== null ? "is-speaking" : ""}`} aria-hidden><i /><i /><i /><i /><i /></span>
        <div className="min-w-0 flex-1"><p className="text-xs font-extrabold">{busy ? copy.voiceThinking : speakingIndex !== null ? copy.voiceSpeaking : copy.voiceListening}</p><p className="mt-0.5 text-[10px] leading-4 text-mute">{copy.voiceHint}</p>{voiceDraft && <p dir="auto" className="mt-1 max-h-10 overflow-hidden text-[11px] leading-5 text-accent">{voiceDraft}</p>}</div>
      </div>}
      <div ref={listRef} className="assistant-messages flex-1 space-y-3 overflow-y-auto px-4 py-4" aria-live="polite">
        {messages.length === 0 && <div className="assistant-welcome rounded-[22px] border border-line bg-tint/70 p-4 text-sm leading-7"><span className="mb-2 inline-flex items-center gap-2 font-bold text-accent"><AssistantMark className="size-5" />{copy.name}</span><p>{copy.welcome}</p><div className="assistant-suggestions mt-4 flex flex-wrap gap-2"><button type="button" disabled={!user || busy || voiceChat} onClick={() => void askQuick(lang === "ar" ? "اشرحلي الفكرة الأساسية في الخطوة الحالية ببساطة." : "Explain the main idea in my current step simply.")}>{lang === "ar" ? "اشرحلي الفكرة" : "Explain this concept"}</button><button type="button" disabled={!user || busy || voiceChat} onClick={() => void askQuick(lang === "ar" ? "اديني مثال عملي مرتبط بالخطوة الحالية." : "Give me a practical example related to this step.")}>{lang === "ar" ? "اديني مثال" : "Give me an example"}</button><button type="button" disabled={!user || busy || voiceChat} onClick={() => void askQuick(lang === "ar" ? "اختبرني بسؤال تدريبي واحد عن الخطوة الحالية، واستنى إجابتي قبل ما تشرح." : "Quiz me with one practice question about this step and wait for my answer before explaining.")}>{lang === "ar" ? "اختبرني" : "Quiz me"}</button></div></div>}
        {messages.map((message, index) => <article dir="auto" key={`${index}-${message.role}`} className={`assistant-bubble max-w-[92%] whitespace-pre-wrap rounded-[20px] px-4 py-3 text-[13px] leading-7 ${message.role === "user" ? "assistant-user-bubble ms-auto bg-accent text-white" : "assistant-reply-bubble border border-line bg-surface text-ink"}`}>
          <div className="assistant-message-copy">{message.content}</div>
          {message.role === "assistant" && <button type="button" onClick={() => toggleSpeaking(message.content, index)} title={speakingIndex === index ? copy.stopReading : copy.read} aria-label={speakingIndex === index ? copy.stopReading : copy.read} className="assistant-speak-button mt-2 inline-flex size-8 items-center justify-center rounded-xl text-accent transition hover:bg-tint">{speakingIndex === index ? <svg viewBox="0 0 24 24" className="size-4" fill="currentColor" aria-hidden><path d="M6 6h12v12H6z"/></svg> : <svg viewBox="0 0 24 24" className="size-4" fill="currentColor" aria-hidden><path d="M3 9v6h4l5 4V5L7 9H3Zm13.5 3a4.5 4.5 0 0 0-2.5-4.03v8.05A4.5 4.5 0 0 0 16.5 12Zm-2.5-9v2.06a7 7 0 0 1 0 13.88V21a9 9 0 0 0 0-18Z"/></svg>}</button>}
        </article>)}
        {busy && <p className="flex items-center gap-2 text-xs font-medium text-mute"><span className="assistant-thinking"><i/><i/><i/></span>{copy.processing}</p>}
        {error && <p role="alert" className="rounded-xl border border-danger/25 bg-danger/5 px-3 py-2 text-xs leading-5 text-danger">{error.includes("OPENAI_API_KEY") ? copy.config : error}</p>}
      </div>
      {!user ? <div className="border-t border-line p-4 text-center">{authLoading ? <span className="text-sm text-mute">…</span> : <><p className="text-sm text-mute">{copy.signIn}</p><Link href="/login" className="btn mt-3 inline-flex px-5 py-2.5">{copy.signInButton}</Link></>}</div> : <form onSubmit={sendText} className="assistant-composer border-t border-line p-3">
        {recording && <p className="mb-2 flex items-center gap-2 px-2 text-xs font-semibold text-danger"><span className="assistant-record-dot" />{copy.recording}</p>}
        <div className="assistant-input-wrap flex items-end gap-2 rounded-[20px] border border-line bg-bg p-2 transition">
          <textarea dir={lang === "ar" ? "rtl" : "ltr"} value={draft} onChange={(event) => setDraft(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); event.currentTarget.form?.requestSubmit(); } }} rows={2} maxLength={4000} placeholder={copy.placeholder} aria-label={copy.placeholder} className="assistant-textarea max-h-28 min-h-12 flex-1 resize-none rounded-xl bg-transparent px-2 py-2 text-sm leading-6 outline-none placeholder:text-mute/70" disabled={busy || recording || voiceChat} />
          <button type="button" onClick={() => void toggleRecording()} disabled={busy || voiceChat} title={recording ? copy.stop : copy.microphone} aria-label={recording ? copy.stop : copy.microphone} className={`grid size-10 shrink-0 place-items-center rounded-xl transition ${recording ? "assistant-recording bg-danger text-white" : "text-mute hover:bg-tint hover:text-accent"}`}>
            <svg viewBox="0 0 24 24" className="size-5" fill="currentColor" aria-hidden>{recording ? <path d="M7 7h10v10H7z"/> : <path d="M12 14a3 3 0 0 0 3-3V5a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3Zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.93V21h2v-3.07A7 7 0 0 0 19 11h-2Z"/>}</svg>
          </button>
          <button type="submit" disabled={busy || recording || voiceChat || !draft.trim()} title={copy.send} aria-label={copy.send} className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand text-on-brand shadow-sm transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-40">
            <svg viewBox="0 0 24 24" className="size-5" fill="currentColor" aria-hidden><path d="M3.4 20.4 21 12 3.4 3.6 3 10.1l12 1.9-12 1.9.4 6.5Z"/></svg>
          </button>
        </div>
        <p className="mt-2 px-1 text-[10px] leading-4 text-mute">{lang === "ar" ? "الصوت بيتحول لنص من المتصفح، والمساعد بيرد بصوت." : "Voice input is transcribed by your browser; Pathfinder replies aloud."}</p>
      </form>}
    </section>}
    <button type="button" onClick={() => { if (open && voiceChatRef.current) toggleVoiceChat(); setOpen((value) => !value); }} aria-label={open ? copy.close : copy.open} aria-expanded={open} className="assistant-launcher fixed bottom-5 end-5 z-[51] grid size-14 place-items-center rounded-full text-white shadow-xl transition duration-300 hover:-translate-y-1 hover:scale-105 focus-visible:outline-offset-4">
      {open ? <span className="text-3xl leading-none">×</span> : <><span className="assistant-launch-glow" /><AssistantMark className="relative z-10 size-7" /></>}
    </button>
  </>;
}
