"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";

type NoticeKind = "challenge" | "review" | "circle" | "reminder";
type Notice = { id: string; kind: NoticeKind; title: string; body: string; href: string; at: string };
type ApiNotice = Notice;
type Props = { userId?: string; arabic: boolean };

export function NotificationCenter({ userId, arabic }: Props) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Notice[]>([]);
  const [readIds, setReadIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!userId) return;
    setReadIds([]);
    setItems([]);
    setError("");
  }, [userId]);

  useEffect(() => {
    if (!userId || !open) return;
    let alive = true;
    const refresh = async () => {
      try {
        const response = await fetch(`/api/notifications?lang=${arabic ? "ar" : "en"}`, { cache: "no-store" });
        const payload = await response.json() as { notifications?: ApiNotice[]; readIds?: string[]; message?: string };
        if (!response.ok) throw new Error(payload.message ?? "Notifications could not be loaded.");
        if (alive) { setItems((payload.notifications ?? []).sort((a, b) => Date.parse(b.at) - Date.parse(a.at))); setReadIds(payload.readIds ?? []); setError(""); }
      } catch (cause) { if (alive) setError(cause instanceof Error ? cause.message : "Notifications could not be loaded."); }
      finally { if (alive) setLoading(false); }
    };
    setLoading(true);
    void refresh();
    const timer = window.setInterval(() => void refresh(), 120_000);
    const refreshOnReminderChange = () => void refresh();
    window.addEventListener("pathfinder-reminder-change", refreshOnReminderChange);
    return () => { alive = false; window.clearInterval(timer); window.removeEventListener("pathfinder-reminder-change", refreshOnReminderChange); };
  }, [userId, open, arabic]);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: MouseEvent) => { if (root.current && !root.current.contains(event.target as Node)) setOpen(false); };
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onPointer); document.removeEventListener("keydown", onKey); };
  }, [open]);

  if (!userId) return null;
  const unread = items.filter((item) => !readIds.includes(item.id)).length;
  const saveRead = (ids: string[]) => {
    const next = [...new Set([...readIds, ...ids])];
    setReadIds(next);
    void fetch("/api/notifications", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ids }) }).catch(() => {});
  };
  const icon = (kind: NoticeKind) => kind === "challenge" ? "⚡" : kind === "review" ? "✎" : kind === "circle" ? "◉" : "◷";
  const relativeDate = (date: string) => new Date(date).toLocaleDateString(arabic ? "ar-EG" : "en-US", { month: "short", day: "numeric" });

  return <div className="notification-center" ref={root}>
    <button type="button" className="notification-bell" aria-label={arabic ? `مركز الإشعارات، ${unread} غير مقروء` : `Notifications, ${unread} unread`} aria-expanded={open} aria-controls="notification-panel" onClick={() => setOpen((value) => !value)}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" /></svg>
      {unread > 0 && <span className="notification-count">{unread > 9 ? "9+" : unread}</span>}
    </button>
    {open && <section className="notification-panel" id="notification-panel" aria-label={arabic ? "مركز الإشعارات" : "Notification center"}>
      <header className="notification-panel-heading"><div><p>{arabic ? "كل اللي محتاج تتابعه" : "YOUR UPDATES"}</p><h2>{arabic ? "مركز الإشعارات" : "Notifications"}</h2></div><span>{unread} {arabic ? "جديد" : "new"}</span></header>
      {unread > 0 && <button type="button" className="notification-read-all" onClick={() => saveRead(items.map((item) => item.id))}>{arabic ? "تحديد الكل كمقروء" : "Mark all as read"}</button>}
      <div className="notification-list" aria-live="polite">
        {loading && items.length === 0 && <p className="notification-empty">{arabic ? "بنحمّل تحديثاتك…" : "Loading your updates…"}</p>}
        {error && <p className="notification-error" role="status">{arabic ? "تعذر تحميل بعض الإشعارات. جرّب تفتح المركز مرة تانية." : error}</p>}
        {!loading && !error && items.length === 0 && <div className="notification-empty"><span aria-hidden>✦</span><strong>{arabic ? "كله تمام، مفيش جديد" : "You’re all caught up"}<small>{arabic ? "هنجمع هنا مواعيد التحديات وملاحظات المشاريع ومهام دائرتك." : "Challenge deadlines, project feedback, and circle tasks will appear here."}</small></strong></div>}
        {items.map((item) => {
          const isRead = readIds.includes(item.id);
          return <Link key={item.id} href={item.href} onClick={() => { saveRead([item.id]); setOpen(false); }} className={`notification-item ${isRead ? "notification-item-read" : ""}`}>
            <span className={`notification-item-icon notification-kind-${item.kind}`} aria-hidden>{icon(item.kind)}</span>
            <span className="notification-item-content"><strong>{item.title}</strong><span>{item.body}</span><small>{relativeDate(item.at)}</small></span>
            {!isRead && <i className="notification-unread-dot" aria-label={arabic ? "غير مقروء" : "Unread"} />}
          </Link>;
        })}
      </div>
      <footer className="notification-panel-footer">{arabic ? "إعدادات التذكير وحالة الإشعارات محفوظة في حسابك وتظهر على أجهزتك. إشعار سطح المكتب نفسه يعتمد على إذن المتصفح ووجود Pathfinder مفتوحًا على الجهاز." : "Reminder settings and read status sync with your account. Desktop alerts still depend on browser permission and Pathfinder being open on that device."}</footer>
    </section>}
  </div>;
}
