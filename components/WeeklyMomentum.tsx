"use client";

import { useEffect, useMemo, useState } from "react";
import type { LearningActivity } from "@/lib/types";

type StudyRecord = { minutesByDay: Record<string, number>; reminderEnabled: boolean; reminderDay: number; reminderTime: string; timezone: string };
const blank: StudyRecord = { minutesByDay: {}, reminderEnabled: false, reminderDay: 3, reminderTime: "18:00", timezone: "UTC" };
const dayKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
const getTimezone = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"; } catch { return "UTC"; } };
const DAY_MS = 86_400_000;

function weekStart(date: Date) {
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  return start;
}

type MomentumPayload = { minutesByDay?: Record<string, number>; settings?: Partial<StudyRecord> & { activeStartedAt?: number | null } };

export function WeeklyMomentum({ userId, targetHours, activities, arabic = false }: { userId: string; targetHours: number; activities: LearningActivity[]; arabic?: boolean }) {
  const storageKey = `pathfinder-weekly-momentum:${userId}`;
  const [record, setRecord] = useState<StudyRecord>(blank);
  const [ready, setReady] = useState(false);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [permission, setPermission] = useState<NotificationPermission | "unsupported">("default");
  const authenticated = Boolean(userId && userId !== "guest");

  const applyPayload = (payload: MomentumPayload) => {
    const settings = payload.settings ?? {};
    setRecord({
      ...blank,
      minutesByDay: payload.minutesByDay ?? {},
      reminderEnabled: settings.reminderEnabled ?? false,
      reminderDay: settings.reminderDay ?? 3,
      reminderTime: settings.reminderTime ?? "18:00",
      timezone: settings.timezone ?? getTimezone(),
    });
    setStartedAt(settings.activeStartedAt ?? null);
  };

  useEffect(() => {
    let cancelled = false;
    setReady(false);
    setStartedAt(null);
    if (authenticated) {
      void fetch("/api/momentum", { cache: "no-store" }).then(async (response) => {
        let payload = await response.json() as MomentumPayload & { message?: string; hasData?: boolean };
        if (!response.ok) throw new Error(payload.message ?? "Study data could not be loaded.");
        if (!payload.hasData) {
          try {
            const legacy = JSON.parse(localStorage.getItem(storageKey) ?? "null") as (Partial<StudyRecord> & { startedAt?: number | null }) | null;
            if (legacy) {
              const minutesByDay = Object.entries(legacy.minutesByDay ?? {}).flatMap(([key, value]) => /^\d{4}-\d{2}-\d{2}$/.test(key) && Number.isInteger(value) && value > 0 ? [{ dayKey: key, minutes: Math.min(1440, value) }] : []).slice(-400);
              const imported = await fetch("/api/momentum", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "import", minutesByDay, reminderEnabled: legacy.reminderEnabled === true, reminderDay: Number.isInteger(legacy.reminderDay) ? legacy.reminderDay : 3, reminderTime: /^\d{2}:\d{2}$/.test(legacy.reminderTime ?? "") ? legacy.reminderTime : "18:00", timezone: legacy.timezone || getTimezone() }) });
              if (imported.ok || imported.status === 409) {
                const refreshed = await fetch("/api/momentum", { cache: "no-store" });
                if (refreshed.ok) payload = await refreshed.json() as MomentumPayload & { hasData?: boolean };
              }
            }
          } catch { /* Keep server data usable if a legacy local record is malformed. */ }
        }
        if (!cancelled) applyPayload(payload);
      }).catch(() => {
        if (!cancelled) setNotice(arabic ? "تعذر مزامنة جلساتك حاليًا. جرّب تحديث الصفحة." : "Your study data could not sync right now. Refresh to try again.");
      }).finally(() => { if (!cancelled) setReady(true); });
      setPermission("Notification" in window ? Notification.permission : "unsupported");
    } else {
      try {
        const saved = localStorage.getItem(storageKey);
        if (saved) {
          const parsed = JSON.parse(saved) as Partial<StudyRecord> & { startedAt?: number | null };
          setRecord({ ...blank, ...parsed });
          setStartedAt(parsed.startedAt ?? null);
        } else setRecord({ ...blank, timezone: getTimezone() });
        setPermission("Notification" in window ? Notification.permission : "unsupported");
      } catch { setRecord({ ...blank, timezone: getTimezone() }); }
      setReady(true);
    }
    return () => { cancelled = true; };
  }, [authenticated, storageKey, arabic]);

  useEffect(() => {
    if (ready && !authenticated) {
      try { localStorage.setItem(storageKey, JSON.stringify({ ...record, startedAt })); } catch { /* Guest mode remains available for this visit. */ }
    }
  }, [authenticated, ready, record, startedAt, storageKey]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 15_000);
    return () => window.clearInterval(timer);
  }, []);

  // Refresh account state while the dashboard is open so another signed-in device's
  // completed session or reminder edits appear without requiring a manual reload.
  useEffect(() => {
    if (!ready || !authenticated) return;
    let cancelled = false;
    const refresh = async () => {
      try {
        const response = await fetch("/api/momentum", { cache: "no-store" });
        if (!response.ok) return;
        const payload = await response.json() as MomentumPayload;
        if (!cancelled) applyPayload(payload);
      } catch { /* The last synced data remains visible while offline. */ }
    };
    const timer = window.setInterval(() => void refresh(), 60_000);
    const onFocus = () => void refresh();
    window.addEventListener("focus", onFocus);
    return () => { cancelled = true; window.clearInterval(timer); window.removeEventListener("focus", onFocus); };
  }, [authenticated, ready]);

  const weekMinutes = useMemo(() => {
    const start = weekStart(new Date(now));
    return Object.entries(record.minutesByDay).reduce((total, [day, minutes]) => {
      const date = new Date(`${day}T12:00:00`);
      return date >= start && date < new Date(start.getTime() + 7 * DAY_MS) ? total + minutes : total;
    }, 0);
  }, [record.minutesByDay, now]);
  const activityDays = useMemo(() => new Set(activities.map((item) => dayKey(new Date(item.at)))), [activities]);
  const streak = useMemo(() => {
    const focusDays = new Set(Object.entries(record.minutesByDay).filter(([, minutes]) => minutes > 0).map(([day]) => day));
    const learnedDays = new Set([...activityDays, ...focusDays]);
    const today = new Date(now);
    const cursor = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    if (!learnedDays.has(dayKey(cursor))) cursor.setDate(cursor.getDate() - 1);
    let count = 0;
    while (learnedDays.has(dayKey(cursor)) && count < 365) { count += 1; cursor.setDate(cursor.getDate() - 1); }
    return count;
  }, [activityDays, now, record.minutesByDay]);
  const targetMinutes = Math.max(60, targetHours * 60);
  const progress = Math.min(100, Math.round((weekMinutes / targetMinutes) * 100));
  const elapsedMinutes = startedAt ? Math.floor(Math.min(now - startedAt, 3 * 60 * 60 * 1000) / 60_000) : 0;

  useEffect(() => {
    if (!ready || !record.reminderEnabled || permission !== "granted") return;
    const [hour, minute] = record.reminderTime.split(":").map(Number);
    const next = new Date();
    next.setHours(hour, minute, 0, 0);
    const daysAhead = (record.reminderDay - next.getDay() + 7) % 7;
    next.setDate(next.getDate() + (daysAhead || (next.getTime() <= Date.now() ? 7 : 0)));
    let timer: number;
    const deliver = () => {
      try {
        if ("Notification" in window && Notification.permission === "granted") new Notification(arabic ? "وقت مذاكرة Pathfinder" : "Pathfinder study reminder", { body: arabic ? `هدفك الأسبوعي ${targetHours} ساعات. خذ خطوة صغيرة اليوم.` : `Your weekly goal is ${targetHours} hours. Make one small step today.` });
      } catch { setNotice(arabic ? "تعذر عرض إشعار المتصفح. راجع إعدادات الإشعارات." : "The browser could not display the notification. Check its notification settings."); }
      setNotice(arabic ? "ظهر التذكير. سيظهر مجددًا في الموعد الأسبوع القادم." : "Reminder delivered. It will repeat next week.");
      timer = window.setTimeout(deliver, 7 * DAY_MS);
    };
    timer = window.setTimeout(deliver, Math.min(next.getTime() - Date.now(), 2_147_000_000));
    return () => window.clearTimeout(timer);
  }, [arabic, permission, ready, record.reminderDay, record.reminderEnabled, record.reminderTime, targetHours]);

  if (!ready) return null;

  const saveSettings = async (patch: Partial<StudyRecord>) => {
    const next = { ...record, ...patch };
    setRecord(next);
    setNotice("");
    if (!authenticated) { window.dispatchEvent(new Event("pathfinder-reminder-change")); return true; }
    try {
      const response = await fetch("/api/momentum", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "settings", reminderEnabled: next.reminderEnabled, reminderDay: next.reminderDay, reminderTime: next.reminderTime, timezone: next.timezone }) });
      if (!response.ok) throw new Error();
      window.dispatchEvent(new Event("pathfinder-reminder-change"));
      return true;
    } catch { setNotice(arabic ? "ماقدرناش نحفظ إعداداتك. جرّب تاني." : "Your settings could not be saved. Please retry."); return false; }
  };

  const beginFocus = async () => {
    setNotice("");
    if (!authenticated) { setStartedAt(Date.now()); return; }
    setBusy(true);
    try {
      const response = await fetch("/api/momentum", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "start", timezone: getTimezone() }) });
      const payload = await response.json() as { activeStartedAt?: number; message?: string };
      if (!response.ok) throw new Error(payload.message);
      setStartedAt(payload.activeStartedAt ?? Date.now());
    } catch (error) {
      setNotice(error instanceof Error && error.message ? error.message : (arabic ? "تعذر بدء الجلسة. جرّب تاني." : "The session could not start. Please retry."));
      if (error instanceof Error && error.message.includes("already active")) void fetch("/api/momentum", { cache: "no-store" }).then((response) => response.json()).then(applyPayload).catch(() => {});
    } finally { setBusy(false); }
  };

  const finishFocus = async () => {
    if (!startedAt) return;
    setBusy(true);
    setNotice("");
    const today = dayKey(new Date());
    let minutes = Math.max(1, Math.round(Math.min(Date.now() - startedAt, 3 * 60 * 60 * 1000) / 60_000));
    if (authenticated) {
      try {
        const response = await fetch("/api/momentum", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "finish", dayKey: today, timezone: getTimezone() }) });
        const payload = await response.json() as { minutes?: number; message?: string };
        if (!response.ok) throw new Error(payload.message);
        minutes = payload.minutes ?? minutes;
      } catch (error) {
        setNotice(error instanceof Error && error.message ? error.message : (arabic ? "تعذر حفظ الجلسة. جرّب تاني." : "The session could not be saved. Please retry."));
        setBusy(false);
        return;
      }
    }
    setRecord((current) => ({ ...current, minutesByDay: { ...current.minutesByDay, [today]: (current.minutesByDay[today] ?? 0) + minutes } }));
    setStartedAt(null);
    setNotice(arabic ? `اتسجلت ${minutes} دقيقة${authenticated ? " في حسابك" : " على هذا الجهاز"}.` : `${minutes} study minutes ${authenticated ? "saved to your account" : "saved on this device"}.`);
    setBusy(false);
  };

  const enableReminder = async () => {
    const saved = await saveSettings({ reminderEnabled: true, timezone: getTimezone() });
    if (!saved) return;
    if (!("Notification" in window)) { setPermission("unsupported"); setNotice(arabic ? "التذكير اتحفظ في حسابك وسيظهر في مركز الإشعارات؛ المتصفح لا يدعم تنبيه سطح المكتب." : "The reminder is saved to your account and will appear in Notification Center; this browser does not support desktop alerts."); return; }
    const result = Notification.permission === "granted" ? "granted" : await Notification.requestPermission();
    setPermission(result);
    setNotice(result === "granted"
      ? (arabic ? "التذكير اتحفظ في حسابك واتفعّل على هذا الجهاز." : "The reminder is saved to your account and enabled on this device.")
      : (arabic ? "التذكير اتحفظ في حسابك. اسمح بإشعارات المتصفح لتفعيل تنبيه سطح المكتب على هذا الجهاز." : "The reminder is saved to your account. Allow browser notifications to enable desktop alerts on this device."));
  };

  return <section className="weekly-momentum card overflow-hidden rounded-3xl p-5 sm:p-6" aria-labelledby="weekly-momentum-title">
    <div className="flex flex-wrap items-start justify-between gap-4"><div><p className="text-xs font-extrabold uppercase tracking-[.15em] text-accent">{arabic ? "استمراريتك" : "YOUR MOMENTUM"}</p><h2 id="weekly-momentum-title" className="mt-1 text-xl font-extrabold">{arabic ? "سلسلة التعلم والهدف الأسبوعي" : "Learning streak & weekly goal"}</h2><p className="mt-1 text-sm text-mute">{arabic ? "سجّل وقت المذاكرة عشان تتابع تقدمك للأسبوع." : "Track your focus time against the hours you chose for this path."}</p></div><div className="streak-pill rounded-2xl px-4 py-3 text-center"><span className="block text-2xl font-black">{streak} <span aria-hidden>🔥</span></span><span className="text-[10px] font-extrabold uppercase tracking-wide">{arabic ? "أيام متتالية" : "day streak"}</span></div></div>
    <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_auto] lg:items-end"><div><div className="flex items-end justify-between gap-4"><div><p className="text-sm font-bold">{arabic ? "هدف هذا الأسبوع" : "This week"}</p><p className="mt-1 text-xs text-mute">{(weekMinutes / 60).toFixed(1)} / {targetHours} {arabic ? "ساعة" : "hours"}</p></div><p className="text-2xl font-black text-accent">{progress}%</p></div><div className="mt-2 h-2.5 overflow-hidden rounded-full bg-tint"><div className="h-full rounded-full bg-gradient-to-r from-accent to-cyan-400 transition-[width] duration-700" style={{ width: `${progress}%` }} /></div><p className="mt-2 text-[11px] text-mute">{authenticated ? (arabic ? "جلساتك وإعداداتك محفوظة في حسابك وتظهر على أجهزتك." : "Your sessions and reminder settings are saved to your account across devices.") : (arabic ? "سجّل الدخول لمزامنة جلساتك بين أجهزتك." : "Sign in to sync your sessions across devices.")}</p></div><button type="button" disabled={busy} onClick={startedAt ? finishFocus : beginFocus} className={startedAt ? "btn-outline min-w-40" : "btn min-w-40"}>{startedAt ? `${arabic ? "إنهاء جلسة المذاكرة" : "Finish focus session"} · ${elapsedMinutes}m` : (arabic ? "ابدأ جلسة مذاكرة" : "Start a focus session")}</button></div>
    <details className="mt-5 rounded-2xl border border-line bg-tint/50 p-4"><summary className="cursor-pointer text-sm font-bold">{arabic ? "ضبط التذكير الأسبوعي" : "Set a weekly reminder"}</summary><div className="mt-4 flex flex-wrap items-end gap-3"><label className="grid gap-1 text-xs font-bold"><span>{arabic ? "اليوم" : "Day"}</span><select value={record.reminderDay} onChange={(event) => void saveSettings({ reminderDay: Number(event.target.value) })} className="rounded-lg border border-line bg-bg px-3 py-2">{(arabic ? ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"] : ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]).map((day, index) => <option key={day} value={index}>{day}</option>)}</select></label><label className="grid gap-1 text-xs font-bold"><span>{arabic ? "الوقت" : "Time"}</span><input type="time" value={record.reminderTime} onChange={(event) => void saveSettings({ reminderTime: event.target.value, timezone: getTimezone() })} className="rounded-lg border border-line bg-bg px-3 py-2" /></label><button type="button" disabled={busy} onClick={() => record.reminderEnabled ? void saveSettings({ reminderEnabled: false }) : void enableReminder()} className="btn-outline px-3 py-2 text-xs">{record.reminderEnabled ? (arabic ? "إيقاف التذكير" : "Turn reminder off") : (arabic ? "تفعيل التذكير" : "Enable reminder")}</button></div><p className="mt-3 text-[11px] text-mute">{arabic ? "موعد التذكير محفوظ لحسابك ويظهر في مركز الإشعارات على أجهزتك. تنبيه سطح المكتب يظل مرتبطًا بإذن المتصفح وفتح المنصة على الجهاز." : "The reminder schedule syncs to your account and Notification Center. Desktop alerts still need browser permission and Pathfinder open on that device."}</p></details>
    {notice && <p role="status" className="mt-3 text-xs font-semibold text-accent">{notice}</p>}
  </section>;
}
