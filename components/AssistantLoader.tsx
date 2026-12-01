"use client";

import { lazy, Suspense, useState } from "react";
import { useLang } from "@/lib/i18n";

const PathfinderAssistant = lazy(() => import("@/components/PathfinderAssistant").then((module) => ({ default: module.PathfinderAssistant })));

export function AssistantLoader() {
  const [started, setStarted] = useState(false);
  const { lang } = useLang();
  const arabic = lang === "ar";

  if (started) return <Suspense fallback={<button type="button" disabled aria-label={arabic ? "جاري فتح المساعد" : "Opening assistant"} className="assistant-launcher assistant-launcher-loading fixed bottom-5 end-5 z-[51] grid size-14 place-items-center rounded-full text-white shadow-xl"><span aria-hidden className="assistant-loader-mark">✦</span></button>}><PathfinderAssistant initialOpen /></Suspense>;

  return <button type="button" onClick={() => setStarted(true)} aria-label={arabic ? "افتح مساعد Pathfinder" : "Open Pathfinder AI"} className="assistant-launcher fixed bottom-5 end-5 z-[51] grid size-14 place-items-center rounded-full text-white shadow-xl transition duration-300 hover:-translate-y-1 hover:scale-105 focus-visible:outline-offset-4">
    <span className="assistant-launch-glow" aria-hidden />
    <svg viewBox="0 0 32 32" className="relative z-10 size-7" fill="none" aria-hidden><path d="M16 4a11 11 0 0 0-9.3 16.9L5.5 27l6.2-1.7A11 11 0 1 0 16 4Z" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round"/><path d="M12 14v.1m8-.1v.1m-8 4.1c2.2 2.1 5.8 2.1 8 0" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"/><path d="M24.8 4.5v4m-2-2h4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/></svg>
  </button>;
}
