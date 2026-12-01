"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useLang } from "@/lib/i18n";
import { useAuth } from "@/lib/use-auth";

type Learner = { id: string; name: string; lastSeen: string };
type RoomCall = { id: string; callerId: string; recipientId: string; status: "ringing" | "accepted"; offer: string; offerReady: boolean; answer: string | null; answerReady: boolean; peerId: string; peerName: string };
type SignaledCandidate = { id: number; candidate: RTCIceCandidateInit };
type Stage = "idle" | "calling" | "incoming" | "connecting" | "connected";

export function StudyPresence({ domain, track }: { domain: string; track: string }) {
  const user = useAuth((state) => state.user);
  const { lang } = useLang();
  const ar = lang === "ar";
  const roomQuery = `?track=${encodeURIComponent(track)}`;
  const [learners, setLearners] = useState<Learner[]>([]);
  const [stage, setStage] = useState<Stage>("idle");
  const [activePeer, setActivePeer] = useState<{ id: string; name: string } | null>(null);
  const [callId, setCallId] = useState("");
  const [message, setMessage] = useState("");
  const [loadingPeer, setLoadingPeer] = useState("");
  const [muted, setMuted] = useState(false);
  const [notificationPermission, setNotificationPermission] = useState<NotificationPermission | "unsupported">("default");
  const peerRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const remoteAudioRef = useRef<HTMLAudioElement | null>(null);
  const pendingLocalCandidatesRef = useRef<RTCIceCandidateInit[]>([]);
  const pendingRemoteCandidatesRef = useRef<RTCIceCandidateInit[]>([]);
  const candidateCursorRef = useRef(0);
  const callIdRef = useRef("");
  const appliedAnswerRef = useRef("");
  const stageRef = useRef<Stage>("idle");
  const busyRef = useRef(false);
  const pollingRef = useRef(false);
  const notifiedCallRef = useRef("");
  const disconnectTimerRef = useRef<number | null>(null);

  const updateStage = useCallback((next: Stage) => { stageRef.current = next; setStage(next); }, []);
  const closePeer = useCallback(() => {
    if (disconnectTimerRef.current !== null) window.clearTimeout(disconnectTimerRef.current);
    disconnectTimerRef.current = null;
    peerRef.current?.getSenders().forEach((sender) => sender.track?.stop());
    peerRef.current?.close(); peerRef.current = null;
    localStreamRef.current?.getTracks().forEach((mediaTrack) => mediaTrack.stop()); localStreamRef.current = null;
    if (remoteAudioRef.current) remoteAudioRef.current.srcObject = null;
    pendingLocalCandidatesRef.current = []; pendingRemoteCandidatesRef.current = []; candidateCursorRef.current = 0;
    appliedAnswerRef.current = "";
  }, []);
  const resetCall = useCallback(() => {
    closePeer(); callIdRef.current = ""; setCallId(""); setActivePeer(null); setMuted(false); updateStage("idle"); busyRef.current = false;
  }, [closePeer, updateStage]);

  async function sendCandidate(callId: string, candidate: RTCIceCandidateInit) {
    try {
      const response = await fetch(`/api/study/${encodeURIComponent(domain)}/calls${roomQuery}`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "candidate", callId, candidate }), cache: "no-store",
      });
      if (!response.ok && callIdRef.current === callId) setMessage(ar ? "في مشكلة مؤقتة في الاتصال. بنحاول نكمل…" : "A connection update failed. Retrying…");
    } catch { /* New candidates are emitted again if ICE restarts; media can proceed meanwhile. */ }
  }

  const applyRemoteCandidate = useCallback(async (candidate: RTCIceCandidateInit) => {
    const pc = peerRef.current;
    if (!pc?.remoteDescription) { pendingRemoteCandidatesRef.current.push(candidate); return; }
    try { await pc.addIceCandidate(candidate); } catch { /* Ignore stale candidates from a call that was just replaced. */ }
  }, []);

  const flushRemoteCandidates = useCallback(async () => {
    const queued = pendingRemoteCandidatesRef.current.splice(0);
    for (const candidate of queued) await applyRemoteCandidate(candidate);
  }, [applyRemoteCandidate]);

  function flushLocalCandidates(callId: string) {
    const queued = pendingLocalCandidatesRef.current.splice(0);
    queued.forEach((candidate) => { void sendCandidate(callId, candidate); });
  }

  const fetchLearners = useCallback(async () => {
    try {
      const response = await fetch(`/api/study/${encodeURIComponent(domain)}/presence${roomQuery}`, { cache: "no-store" });
      const data = await response.json() as { learners?: Learner[] };
      if (response.ok) setLearners(data.learners ?? []);
    } catch { /* Presence is a convenience; chat remains usable if polling fails. */ }
  }, [domain, roomQuery]);

  useEffect(() => {
    setNotificationPermission(typeof Notification === "undefined" ? "unsupported" : Notification.permission);
  }, []);

  useEffect(() => {
    const heartbeat = () => {
      if (user?.id && !user.isAdmin) void fetch(`/api/study/${encodeURIComponent(domain)}/presence${roomQuery}`, { method: "POST", cache: "no-store" }).catch(() => {});
    };
    heartbeat();
    const timer = window.setInterval(heartbeat, 12_000);
    const visible = () => { if (document.visibilityState === "visible") { heartbeat(); void fetchLearners(); } };
    document.addEventListener("visibilitychange", visible);
    return () => { window.clearInterval(timer); document.removeEventListener("visibilitychange", visible); };
  }, [domain, roomQuery, fetchLearners, user?.id, user?.isAdmin]);

  useEffect(() => {
    void fetchLearners();
    const timer = window.setInterval(() => { if (document.visibilityState === "visible") void fetchLearners(); }, 5000);
    return () => window.clearInterval(timer);
  }, [fetchLearners]);

  useEffect(() => () => { closePeer(); }, [closePeer]);

  const pollCalls = useCallback(async () => {
    if (!user?.id || pollingRef.current) return;
    pollingRef.current = true;
    try {
      const signalingQuery = callIdRef.current ? `${roomQuery}&callId=${encodeURIComponent(callIdRef.current)}&candidateAfter=${candidateCursorRef.current}` : roomQuery;
      const response = await fetch(`/api/study/${encodeURIComponent(domain)}/calls${signalingQuery}`, { cache: "no-store" });
      const data = await response.json() as { calls?: RoomCall[]; candidates?: SignaledCandidate[]; message?: string };
      if (!response.ok) { setMessage(data.message ?? (ar ? "تعذر التحقق من حالة المكالمة. جرّب تحديث الصفحة." : "Couldn't check call status. Try refreshing the page.")); return; }
      for (const item of data.candidates ?? []) {
        candidateCursorRef.current = Math.max(candidateCursorRef.current, item.id);
        await applyRemoteCandidate(item.candidate);
      }
      const calls = data.calls ?? [];
      const myCall = calls.find((call) => call.id === callIdRef.current);
      if (callIdRef.current && !myCall && ["calling", "incoming", "connecting", "connected"].includes(stageRef.current)) {
        closePeer(); callIdRef.current = ""; setCallId(""); setActivePeer(null); updateStage("idle"); busyRef.current = false;
        setMessage(ar ? "انتهت المكالمة أو لم يتم الرد." : "The call ended or was not answered.");
        return;
      }
      if (myCall?.callerId === user?.id && myCall.status === "accepted" && stageRef.current === "calling") updateStage("connecting");
      if (myCall && myCall.callerId === user?.id && myCall.status === "accepted" && myCall.answerReady && myCall.answer && peerRef.current && !appliedAnswerRef.current) {
        await peerRef.current.setRemoteDescription({ type: "answer", sdp: myCall.answer });
        appliedAnswerRef.current = myCall.answer;
        await flushRemoteCandidates();
        updateStage("connecting");
      }
      if (stageRef.current === "idle" && !callIdRef.current) {
        const incoming = calls.find((call) => call.recipientId === user?.id && call.status === "ringing" && call.offerReady && call.id !== callIdRef.current && !peerRef.current && !busyRef.current);
        if (incoming && incoming.peerId) {
          callIdRef.current = incoming.id; candidateCursorRef.current = 0; setCallId(incoming.id); setActivePeer({ id: incoming.peerId, name: incoming.peerName }); updateStage("incoming"); setMessage("");
          if (document.visibilityState === "hidden" && notificationPermission === "granted" && notifiedCallRef.current !== incoming.id) {
            notifiedCallRef.current = incoming.id;
            const notice = new Notification(ar ? "مكالمة مذاكرة واردة" : "Incoming study call", { body: ar ? `${incoming.peerName} بيرن عليك في غرفة المذاكرة.` : `${incoming.peerName} is calling you in your study room.`, tag: `pathfinder-call-${incoming.id}` });
            notice.onclick = () => { window.focus(); notice.close(); };
          }
        }
      }
    } catch { if (stageRef.current !== "idle") setMessage(ar ? "الاتصال بالسيرفر انقطع مؤقتًا. بنحاول تاني…" : "The connection dropped briefly. Retrying…"); }
    finally { pollingRef.current = false; }
  }, [applyRemoteCandidate, ar, closePeer, domain, flushRemoteCandidates, notificationPermission, roomQuery, updateStage, user?.id]);

  useEffect(() => {
    let cancelled = false;
    let timer = 0;
    const poll = async () => {
      await pollCalls();
      if (!cancelled) timer = window.setTimeout(poll, stageRef.current === "idle" ? 1600 : 350);
    };
    void poll();
    const onVisible = () => { if (document.visibilityState === "visible") { void pollCalls(); void fetchLearners(); } };
    document.addEventListener("visibilitychange", onVisible);
    return () => { cancelled = true; window.clearTimeout(timer); document.removeEventListener("visibilitychange", onVisible); };
  }, [fetchLearners, pollCalls]);

  useEffect(() => {
    if (!user?.id || !callId || (stage !== "connecting" && stage !== "connected")) return;
    const heartbeat = () => {
      void fetch(`/api/study/${encodeURIComponent(domain)}/calls${roomQuery}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "heartbeat" }), cache: "no-store" }).catch(() => {});
    };
    heartbeat();
    const timer = window.setInterval(heartbeat, 10_000);
    return () => window.clearInterval(timer);
  }, [callId, domain, roomQuery, stage, user?.id]);

  async function enableCallNotifications() {
    if (typeof Notification === "undefined") { setNotificationPermission("unsupported"); return; }
    try { setNotificationPermission(await Notification.requestPermission()); }
    catch { setNotificationPermission("denied"); }
  }

  function createPeer(stream: MediaStream) {
    // Use standard browser Opus processing and echo cancellation. Avoid custom
    // codec/bitrate munging, which can make voices sound clipped or metallic.
    const pc = new RTCPeerConnection({
      iceServers: [
        { urls: "stun:stun.l.google.com:19302" },
        { urls: "stun:stun.cloudflare.com:3478" },
      ],
      iceCandidatePoolSize: 2,
    });
    stream.getAudioTracks().forEach((mediaTrack) => {
      mediaTrack.contentHint = "speech";
      pc.addTrack(mediaTrack, stream);
    });
    pc.onicecandidate = (event) => {
      if (!event.candidate) return;
      const candidate = event.candidate.toJSON();
      if (callIdRef.current) void sendCandidate(callIdRef.current, candidate);
      else pendingLocalCandidatesRef.current.push(candidate);
    };
    pc.ontrack = (event) => {
      if (remoteAudioRef.current) {
        remoteAudioRef.current.volume = 0.85;
        remoteAudioRef.current.srcObject = event.streams[0] ?? new MediaStream([event.track]);
        void remoteAudioRef.current.play().catch(() => setMessage(ar ? "اضغط تشغيل الصوت من المشغل للسماح بسماع الطرف الآخر." : "Press play on the audio player to hear the other learner."));
      }
    };
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === "connected") {
        if (disconnectTimerRef.current !== null) window.clearTimeout(disconnectTimerRef.current);
        disconnectTimerRef.current = null;
        updateStage("connected"); setMessage("");
      }
      if (pc.connectionState === "disconnected" && disconnectTimerRef.current === null) {
        disconnectTimerRef.current = window.setTimeout(() => {
          if (peerRef.current === pc && pc.connectionState !== "connected") {
            const id = callIdRef.current;
            if (id) void postAction("end", id);
            resetCall();
            setMessage(ar ? "انقطع الاتصال. جرّب بدء المكالمة مرة أخرى." : "The connection was lost. Please start the call again.");
          }
        }, 10_000);
      }
      if (pc.connectionState === "failed") {
        const id = callIdRef.current;
        if (id) void postAction("end", id);
        resetCall();
        setMessage(ar ? "تعذر توصيل المكالمة عبر الشبكة الحالية. جرّب شبكة أخرى." : "The call could not connect on this network. Try another network.");
      }
    };
    peerRef.current = pc;
    return pc;
  }

  async function callLearner(learner: Learner) {
    if (busyRef.current || stageRef.current !== "idle") return;
    busyRef.current = true; setLoadingPeer(learner.id); setActivePeer({ id: learner.id, name: learner.name }); updateStage("calling"); setMessage("");
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error(ar ? "المكالمات تحتاج localhost أو موقعًا آمنًا (HTTPS) ومتصفحًا يدعم الميكروفون." : "Calls need localhost or a secure (HTTPS) site and a browser with microphone support.");
      pendingLocalCandidatesRef.current = []; pendingRemoteCandidatesRef.current = []; candidateCursorRef.current = 0;
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: { ideal: true }, noiseSuppression: { ideal: true }, autoGainControl: { ideal: false }, channelCount: { ideal: 1 } } }); localStreamRef.current = stream;
      const pc = createPeer(stream);
      const offer = await pc.createOffer(); await pc.setLocalDescription(offer);
      const response = await fetch(`/api/study/${encodeURIComponent(domain)}/calls${roomQuery}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "start", recipientId: learner.id, offer: pc.localDescription?.sdp }) });
      const data = await response.json() as { callId?: string; message?: string };
      if (!response.ok || !data.callId) throw new Error(data.message ?? (ar ? "تعذر بدء المكالمة." : "Couldn't start the call."));
      callIdRef.current = data.callId; setCallId(data.callId); setActivePeer({ id: learner.id, name: learner.name }); updateStage("calling");
      flushLocalCandidates(data.callId);
    } catch (cause) {
      if (callIdRef.current) await postAction("end", callIdRef.current);
      resetCall();
      setMessage(cause instanceof Error ? cause.message : (ar ? "تعذر بدء المكالمة." : "Couldn't start the call."));
    } finally { setLoadingPeer(""); }
  }

  async function answerCall() {
    if (!callIdRef.current || busyRef.current) return;
    busyRef.current = true; setMessage("");
    try {
      let incoming: RoomCall | undefined;
      const response = await fetch(`/api/study/${encodeURIComponent(domain)}/calls${roomQuery}`, { cache: "no-store" });
      const data = await response.json() as { calls?: RoomCall[]; message?: string };
      if (!response.ok) throw new Error(data.message ?? (ar ? "تعذر تحميل المكالمة." : "Couldn't load the call."));
      incoming = data.calls?.find((call) => call.id === callIdRef.current && call.status === "ringing" && call.offerReady);
      if (!incoming) throw new Error(ar ? "المكالمة لم تعد متاحة." : "This call is no longer available.");
      if (!navigator.mediaDevices?.getUserMedia) throw new Error(ar ? "المكالمات تحتاج localhost أو موقعًا آمنًا (HTTPS)." : "Calls need localhost or a secure (HTTPS) site.");
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: { ideal: true }, noiseSuppression: { ideal: true }, autoGainControl: { ideal: false }, channelCount: { ideal: 1 } } }); localStreamRef.current = stream;
      const pc = createPeer(stream);
      await pc.setRemoteDescription({ type: "offer", sdp: incoming.offer });
      await flushRemoteCandidates();
      const answer = await pc.createAnswer(); await pc.setLocalDescription(answer);
      const acceptResponse = await fetch(`/api/study/${encodeURIComponent(domain)}/calls${roomQuery}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "accept", callId: incoming.id, answer: pc.localDescription?.sdp }) });
      const acceptData = await acceptResponse.json() as { message?: string };
      if (!acceptResponse.ok) throw new Error(acceptData.message ?? (ar ? "تعذر قبول المكالمة." : "Couldn't accept the call."));
      updateStage("connecting");
    } catch (cause) {
      closePeer();
      setMessage(cause instanceof Error ? cause.message : (ar ? "تعذر قبول المكالمة." : "Couldn't accept the call."));
      if (callIdRef.current) void postAction("decline", callIdRef.current);
      callIdRef.current = ""; setCallId(""); setActivePeer(null); updateStage("idle");
    } finally { busyRef.current = false; }
  }

  async function postAction(action: "decline" | "end", id: string) {
    try { await fetch(`/api/study/${encodeURIComponent(domain)}/calls${roomQuery}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, callId: id }) }); } catch { /* Cleanup is local even if the network is gone. */ }
  }

  async function declineCall() {
    const id = callIdRef.current;
    if (id) await postAction("decline", id);
    resetCall();
  }

  async function endCall() {
    const id = callIdRef.current;
    if (id) await postAction("end", id);
    resetCall();
  }

  function toggleMute() {
    const nextMuted = !muted;
    localStreamRef.current?.getAudioTracks().forEach((mediaTrack) => { mediaTrack.enabled = !nextMuted; });
    setMuted(nextMuted);
  }

  const statusText = stage === "calling" ? (ar ? `بيرن على ${activePeer?.name ?? ""}…` : `Calling ${activePeer?.name ?? ""}…`)
    : stage === "incoming" ? (ar ? `${activePeer?.name ?? "طالب"} بيرن عليك` : `${activePeer?.name ?? "A learner"} is calling`)
      : stage === "connecting" ? (ar ? "بنوصل المكالمة…" : "Connecting call…")
        : stage === "connected" ? (ar ? `مكالمة صوتية مع ${activePeer?.name ?? ""}` : `Voice call with ${activePeer?.name ?? ""}`) : "";

  if (!user) return null;

  return <section className="study-presence-card card relative overflow-hidden rounded-[1.75rem]" aria-label={ar ? "المتعلمون المتصلون" : "Online learners"}>
    <div className="study-presence-glow" aria-hidden="true" />
    <div className="relative z-10 flex flex-col gap-5 p-5 sm:p-7 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex items-start gap-4">
        <div className="study-presence-mark grid size-12 shrink-0 place-items-center rounded-2xl text-xl text-accent"><span aria-hidden>✦</span></div>
        <div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h2 className="text-lg font-black tracking-tight sm:text-xl">{ar ? "موجودين معاك دلوقت" : "Learning alongside you"}</h2><span className="study-presence-count"><i />{learners.length + (user.isAdmin ? 0 : 1)} {ar ? "متصل" : "online now"}</span></div><p className="mt-1.5 max-w-xl text-xs leading-5 text-mute">{ar ? "اللي ظاهرين هنا مسجلين في نفس مسارك بس. اختار حد واتصلوا صوتيًا لو حابين تذاكروا سوا." : "Only learners on your path appear here. Pick someone to start a private voice call and study together."}</p></div>
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-2.5">
        {notificationPermission === "default" && <button type="button" onClick={() => void enableCallNotifications()} className="study-tool-button"><span aria-hidden>♧</span>{ar ? "تفعيل تنبيهات المكالمات" : "Enable call alerts"}</button>}
        {notificationPermission === "denied" && <span className="text-[10px] font-medium text-mute">{ar ? "تنبيهات المتصفح مقفولة من إعداداته" : "Browser call alerts are blocked in site settings"}</span>}
        <div className="flex items-center gap-3 rounded-2xl border border-line/80 bg-surface/65 px-4 py-3 backdrop-blur"><div className="flex -space-x-2.5 rtl:space-x-reverse"><span className="study-avatar study-avatar-self z-10" title={ar ? "أنت" : "You"}>{ar ? "أ" : "ME"}</span>{learners.slice(0, 3).map((learner, index) => <span key={learner.id} className={`study-avatar ${index % 2 ? "study-avatar-cyan" : "study-avatar-violet"}`} title={learner.name}>{learner.name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase() || "L"}</span>)}</div><div><p className="text-xs font-extrabold">{learners.length ? (ar ? "مش لوحدك في الرحلة" : "Good company for the journey") : (ar ? "غرفتك جاهزة" : "Your room is ready")}</p><p className="mt-0.5 text-[10px] text-mute">{learners.length ? (ar ? "اضغط رن عشان تبدأوا" : "Call to start studying") : (ar ? "أول ما حد يدخل هيظهر هنا" : "Learners appear here as they join")}</p></div></div>
      </div>
    </div>
    <div className="relative z-10 border-t border-line/70 bg-surface/35 px-4 py-4 sm:px-6 sm:py-5">
      {learners.length ? <div className="flex flex-wrap gap-2.5">{learners.map((learner, index) => <div key={learner.id} className="study-learner-card" style={{ animationDelay: `${Math.min(index, 8) * 45}ms` }}><div className={`study-avatar ${index % 2 ? "study-avatar-cyan" : "study-avatar-violet"}`}>{learner.name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase() || "L"}</div><span className="study-learner-dot" /><div className="min-w-0 flex-1"><p className="max-w-36 truncate text-xs font-extrabold">{learner.name}</p><p className="mt-0.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-300">{ar ? "متصل الآن" : "Online now"}</p></div><button type="button" disabled={stage !== "idle" || Boolean(loadingPeer)} onClick={() => void callLearner(learner)} className="study-call-button" aria-label={`${ar ? "اتصل بـ" : "Call"} ${learner.name}`}>{loadingPeer === learner.id ? <><span className="study-spinner" />{ar ? "اتصال…" : "Calling…"}</> : <><span aria-hidden>☎</span>{ar ? "رن" : "Call"}</>}</button></div>)}</div> : <div className="study-no-learners"><span className="study-no-learners-icon" aria-hidden="true">◌</span><div><p className="text-xs font-extrabold">{ar ? "لسه مفيش حد تاني متصل" : "No one else is online just yet"}</p><p className="mt-1 text-[11px] leading-5 text-mute">{ar ? "ابدأ مذاكرتك، وهنظهرلك زملاءك أول ما يدخلوا غرفة نفس المسار." : "Keep learning. We’ll show your pathmates here as soon as they join the room."}</p></div></div>}
    </div>
    {stage !== "idle" && <div className={`study-call-panel relative z-10 mx-4 mb-4 flex flex-col gap-4 rounded-2xl border p-4 sm:mx-6 sm:mb-6 sm:flex-row sm:items-center sm:justify-between sm:p-5 ${stage === "incoming" ? "study-call-incoming" : ""}`}>
      <div className="flex items-center gap-3.5"><span className={`study-call-icon grid size-12 shrink-0 place-items-center rounded-2xl text-lg text-accent ${stage === "calling" || stage === "incoming" ? "study-call-ringing" : ""}`}>☎</span><div><p className="font-extrabold">{statusText}</p><p className="mt-1 text-xs leading-5 text-mute">{ar ? "مكالمة صوتية فقط · الميكروفون يحتاج إذنك · السماعة تقلل الصدى" : "Voice call · mic access is requested · headphones help prevent echo"}</p></div></div>
      <div className="flex flex-wrap gap-2">{stage === "incoming" ? <><button type="button" onClick={() => void answerCall()} className="study-answer-button">{ar ? "قبول المكالمة" : "Answer call"}</button><button type="button" onClick={() => void declineCall()} className="study-decline-button">{ar ? "رفض" : "Decline"}</button></> : <>{stage === "connected" && <button type="button" onClick={toggleMute} className="study-secondary-call-button">{muted ? (ar ? "تشغيل الميكروفون" : "Unmute mic") : (ar ? "كتم الميكروفون" : "Mute mic")}</button>}<button type="button" onClick={() => void endCall()} className="study-decline-button">{ar ? "إنهاء المكالمة" : "End call"}</button></>}</div>
    </div>}
    {message && <p role="status" className="relative z-10 mx-4 mb-4 rounded-xl border border-amber-500/20 bg-amber-500/10 px-3 py-2.5 text-xs leading-5 text-amber-800 dark:text-amber-200 sm:mx-6">{message}</p>}
    <audio ref={remoteAudioRef} autoPlay playsInline controls={stage === "connected"} className={stage === "connected" ? "relative z-10 mx-4 mb-4 h-10 w-[calc(100%-2rem)] max-w-sm sm:mx-6" : "sr-only"} aria-label={ar ? "صوت الطرف الآخر" : "Other learner's audio"} />
  </section>;
}
