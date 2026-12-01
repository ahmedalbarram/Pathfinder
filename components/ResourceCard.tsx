"use client";

import { useEffect, useState } from "react";
import { Icon, KIND_ICON } from "./icons";
import { Reveal } from "./motion/Reveal";
import type { DomainId, Resource } from "@/lib/types";
import { useLang } from "@/lib/i18n";
import { useStore } from "@/lib/store";

const COST = { free: "Free", freemium: "Free tier + paid", paid: "Paid" } as const;
const KIND = { video: "Video", course: "Course", lab: "Hands-on lab", docs: "Documentation", book: "Book" } as const;

export function ResourceCard({ resource, domain, skillId, delay = 0 }: { resource: Resource; domain: DomainId; skillId: string; delay?: number }) {
  const { lang } = useLang();
  const arabic = lang === "ar";
  const [reportOpen, setReportOpen] = useState(false);
  const [reason, setReason] = useState("not_found");
  const [details, setDetails] = useState("");
  const [reportState, setReportState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [reportMessage, setReportMessage] = useState("");
  const triedResources = useStore((state) => state.triedResources ?? []);
  const toggleTriedResource = useStore((state) => state.toggleTriedResource);
  const resourceKey = `${domain}:${skillId}:${resource.url}`;
  const tried = triedResources.includes(resourceKey);
  const [health, setHealth] = useState<{ status: "reported" | "reviewed" | "due" | "unreviewed" | "needs_update" | "broken"; replacementUrl: string | null; lastCheckedAt: string | null; nextReviewAt: string | null; reviewNotes: string | null; openReportCount: number } | null>(null);
  useEffect(() => {
    let active = true;
    const query = new URLSearchParams({ domain, skillId, url: resource.url });
    fetch(`/api/resources/health?${query}`, { cache: "no-store" }).then(async (response) => {
      if (!response.ok) return null;
      return await response.json() as { status: "reported" | "reviewed" | "due" | "unreviewed" | "needs_update" | "broken"; replacementUrl: string | null; lastCheckedAt: string | null; nextReviewAt: string | null; reviewNotes: string | null; openReportCount: number };
    }).then((result) => { if (active && result) setHealth(result); }).catch(() => {});
    return () => { active = false; };
  }, [domain, skillId, resource.url]);
  const level = resource.level ? ({ beginner: arabic ? "مبتدئ" : "Beginner", intermediate: arabic ? "متوسط" : "Intermediate", advanced: arabic ? "متقدم" : "Advanced", all: arabic ? "كل المستويات" : "All levels" } as const)[resource.level] : null;
  const duration = resource.durationMinutes ? (arabic ? `${resource.durationMinutes} دقيقة` : `${resource.durationMinutes} min`) : null;
  const language = resource.language ? ({ ar: arabic ? "عربي" : "Arabic", en: arabic ? "إنجليزي" : "English", other: arabic ? "لغة أخرى" : "Other language" } as const)[resource.language] : null;
  const verification = health?.status === "reported" ? (arabic ? "بلاغ قيد المراجعة" : "Learner report under review") : health?.status === "broken" ? (arabic ? "الرابط متوقف" : "Source marked unavailable") : health?.status === "needs_update" ? (arabic ? "المحتوى يحتاج تحديثًا" : "Content needs an update") : health?.status === "due" ? (arabic ? "حان موعد إعادة الفحص" : "Review due") : health?.lastCheckedAt ? `${arabic ? "آخر مراجعة" : "Last reviewed"} ${new Date(health.lastCheckedAt).toLocaleDateString(arabic ? "ar-EG" : "en-US")}` : resource.lastVerified ? `${arabic ? "تمت المراجعة" : "Verified"} ${resource.lastVerified}` : (arabic ? "لم تتم مراجعة المصدر بعد" : "Not reviewed yet");
  const sourceUnavailable = Boolean((health?.status === "broken" || health?.status === "needs_update") && !health.replacementUrl);
  const healthColor = health?.status === "reviewed" ? "text-emerald-600" : health?.status === "broken" || health?.status === "needs_update" ? "text-danger" : "text-amber-600";
  return (
    <Reveal as="li" delay={delay}>
      <div>
      <a
        href={health?.replacementUrl ?? resource.url}
        aria-disabled={sourceUnavailable}
        onClick={(event) => { if (sourceUnavailable) event.preventDefault(); }}
        target="_blank"
        rel="noopener noreferrer"
        className="card group flex items-center gap-4 px-4 py-3 transition duration-200 hover:-translate-y-0.5 hover:border-accent hover:shadow-md"
      >
        <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-tint text-accent">
          <Icon name={KIND_ICON[resource.kind]} className="size-5" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-semibold">{resource.title}</span>
          <span className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-mute">
            <span>{arabic ? ({ video: "فيديو", course: "كورس", lab: "تدريب عملي", docs: "توثيق", book: "كتاب" } as const)[resource.kind] : KIND[resource.kind]}</span><span aria-hidden>·</span>
            <span>{arabic ? ({ free: "مجاني", freemium: "مجاني ومدفوع", paid: "مدفوع" } as const)[resource.cost] : COST[resource.cost]}</span>
            <span aria-hidden>·</span><span>{language ?? (arabic ? "اللغة غير محددة" : "Language not listed")}</span>
            <span aria-hidden>·</span><span>{level ?? (arabic ? "المستوى غير محدد" : "Level not listed")}</span>
            <span aria-hidden>·</span><span>{duration ?? (arabic ? "المدة غير محددة" : "Duration not listed")}</span>
          </span>
          <span className={`mt-1 block text-[10px] font-semibold ${health ? healthColor : resource.lastVerified ? "text-emerald-600" : "text-amber-600"}`}>{verification}</span>
          {health?.nextReviewAt && <span className="mt-0.5 block text-[10px] text-mute">{arabic ? "إعادة المراجعة:" : "Review again:"} {new Date(health.nextReviewAt).toLocaleDateString(arabic ? "ar-EG" : "en-US")}</span>}
        </span>
        <Icon name="arrow" className="size-4 text-mute transition group-hover:translate-x-1 group-hover:text-accent" />
        <span className="sr-only">(opens in a new tab)</span>
      </a>
      {health?.replacementUrl && <p className="mt-2 rounded-lg bg-emerald-500/5 px-3 py-2 text-[11px] leading-5 text-emerald-700 dark:text-emerald-300">{arabic ? "تم توفير رابط بديل بعد مراجعته." : "A replacement link was added during review."}</p>}
      {sourceUnavailable && <p className="mt-2 rounded-lg bg-amber-500/5 px-3 py-2 text-[11px] leading-5 text-mute">{arabic ? "المصدر متوقف حاليًا، ولم يُضف بديل بعد." : "This source is unavailable and no replacement has been added yet."}</p>}
      {health?.reviewNotes && <p className="mt-2 rounded-lg border border-line bg-surface px-3 py-2 text-[11px] leading-5 text-mute"><strong className="text-ink">{arabic ? "ملاحظة المراجعة:" : "Review note:"}</strong> {health.reviewNotes}</p>}
      {health?.openReportCount ? <p className="mt-2 text-[10px] font-semibold text-amber-700 dark:text-amber-300">{arabic ? `بلاغات متعلمين مفتوحة: ${health.openReportCount} · يجري فحص المصدر` : `${health.openReportCount} open learner report${health.openReportCount === 1 ? "" : "s"} · source is being checked`}</p> : null}
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2"><p className={`text-[10px] font-semibold ${tried ? "text-emerald-700 dark:text-emerald-300" : "text-mute"}`}>{tried ? (arabic ? "جرّبت هذا المصدر" : "You marked this source as tried") : (arabic ? "تتبّع تجربتك مع المصدر" : "Track your own experience with this source")}</p><button type="button" aria-pressed={tried} onClick={() => toggleTriedResource(resourceKey)} className={`rounded-lg border px-3 py-1.5 text-[10px] font-bold transition ${tried ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300" : "border-line text-mute hover:border-accent hover:text-accent"}`}>{tried ? (arabic ? "تمت التجربة ✓" : "Tried ✓") : (arabic ? "جرّبته" : "I tried it")}</button></div>
      <div className="mt-2 flex justify-end">
        <button type="button" onClick={() => { setReportOpen((open) => !open); setReportMessage(""); }} className="text-[11px] font-semibold text-mute underline decoration-dotted underline-offset-4 hover:text-accent">{arabic ? "الإبلاغ عن مشكلة في الرابط" : "Report a problem with this link"}</button>
      </div>
      {reportOpen && <form className="mt-3 space-y-3 rounded-xl border border-line bg-surface p-4" onSubmit={async (event) => {
        event.preventDefault(); setReportState("sending"); setReportMessage("");
        try {
          const response = await fetch("/api/resource-reports", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ domain, skillId, title: resource.title, url: resource.url, reason, details }) });
          const payload = await response.json() as { message?: string; duplicate?: boolean };
          if (!response.ok) throw new Error(payload.message ?? "Could not send the report.");
          setReportState("sent"); setHealth((current) => current ? { ...current, status: "reported", openReportCount: current.openReportCount + (payload.duplicate ? 0 : 1) } : current); setReportMessage(arabic ? "شكرًا، وصل البلاغ لفريق Pathfinder." : "Thanks, your report was sent to the Pathfinder team.");
        } catch (error) { setReportState("error"); setReportMessage(error instanceof Error ? error.message : (arabic ? "تعذر إرسال البلاغ." : "Could not send the report.")); }
      }}>
        <label className="block text-xs font-bold" htmlFor={`resource-report-${skillId}-${encodeURIComponent(resource.url)}`}>{arabic ? "إيه المشكلة؟" : "What is wrong?"}</label>
        <select id={`resource-report-${skillId}-${encodeURIComponent(resource.url)}`} value={reason} onChange={(event) => setReason(event.target.value)} disabled={reportState === "sent"} className="w-full rounded-lg border border-line bg-bg px-3 py-2 text-sm">
          <option value="not_found">{arabic ? "الرابط لا يعمل" : "Link is broken"}</option><option value="wrong_content">{arabic ? "المحتوى لا يناسب المهارة" : "Content does not match this skill"}</option><option value="paywall">{arabic ? "المحتوى مدفوع أو مقفول" : "Content is behind a paywall"}</option><option value="unsafe">{arabic ? "الموقع يبدو غير آمن" : "The site seems unsafe"}</option><option value="other">{arabic ? "سبب آخر" : "Other issue"}</option>
        </select>
        <textarea value={details} onChange={(event) => setDetails(event.target.value)} maxLength={500} rows={2} placeholder={arabic ? "تفاصيل إضافية (اختياري)" : "Extra details (optional)"} disabled={reportState === "sent"} className="w-full rounded-lg border border-line bg-bg px-3 py-2 text-sm" />
        <div className="flex items-center justify-between gap-3"><p role="status" className={`text-xs ${reportState === "error" ? "text-danger" : "text-mute"}`}>{reportMessage || (arabic ? "يتطلب تسجيل الدخول لإرسال البلاغ." : "Sign in to submit a report.")}</p><button type="submit" disabled={reportState === "sending" || reportState === "sent"} className="btn px-3 py-2 text-xs">{reportState === "sending" ? (arabic ? "جارٍ الإرسال…" : "Sending…") : reportState === "sent" ? (arabic ? "تم الإرسال" : "Sent") : (arabic ? "إرسال البلاغ" : "Send report")}</button></div>
      </form>}
      </div>
    </Reveal>
  );
}
