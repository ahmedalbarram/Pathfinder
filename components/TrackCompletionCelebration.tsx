"use client";

import { useEffect, useState } from "react";

export function TrackCompletionCelebration({ track, completionKey, complete }: { track: string; completionKey: string; complete: boolean }) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (!complete) { setShow(false); return; }
    setShow(localStorage.getItem(`pathfinder-celebrated:${completionKey}`) !== "yes");
  }, [complete, completionKey]);
  if (!show) return null;
  return <section role="status" aria-live="polite" className="track-celebration relative isolate overflow-hidden rounded-3xl border border-indigo-300/30 bg-gradient-to-br from-indigo-700 via-indigo-600 to-cyan-600 p-7 text-white shadow-xl sm:p-9">
    <div className="celebration-confetti" aria-hidden>{Array.from({ length: 24 }, (_, i) => <i key={i} style={{ "--confetti-x": `${(i * 37) % 100}%`, "--confetti-delay": `${(i % 8) * -0.31}s`, "--confetti-duration": `${3.2 + (i % 5) * 0.55}s`, "--confetti-hue": `${(i * 53) % 360}` } as React.CSSProperties} />)}</div>
    <button type="button" aria-label="Dismiss celebration" onClick={() => { localStorage.setItem(`pathfinder-celebrated:${completionKey}`, "yes"); setShow(false); }} className="absolute right-4 top-4 z-10 grid size-9 place-items-center rounded-full border border-white/20 bg-white/10 text-lg transition hover:bg-white/20">×</button>
    <div className="relative z-[1] max-w-2xl"><span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-extrabold uppercase tracking-[.15em]"><span className="animate-pulse">✦</span> Track completed</span><h2 className="mt-4 text-3xl font-black tracking-tight sm:text-5xl">Congratulations!</h2><p className="mt-2 text-xl font-bold text-white/95">You have finished the {track} track.</p><p className="mt-3 max-w-xl text-sm leading-6 text-white/75">Every skill and project is complete. Your certificate is ready to view and share.</p></div>
  </section>;
}
