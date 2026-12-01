"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Counts up to `value` the first time it scrolls into view, then tweens whenever `value` changes.
 * The server renders the final number, so nothing is missing without JavaScript.
 */
export function CountUp({ value, suffix = "", duration = 1100, className }: { value: number; suffix?: string; duration?: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [shown, setShown] = useState(value);
  const current = useRef(value);
  const started = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let raf = 0;
    let io: IntersectionObserver | undefined;

    const run = (from: number) => {
      const t0 = performance.now();
      const tick = (t: number) => {
        const p = Math.min(1, (t - t0) / duration);
        current.current = Math.round(from + (value - from) * (1 - Math.pow(1 - p, 4)));
        setShown(current.current);
        if (p < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    };

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      current.current = value;
      setShown(value);
    } else if (started.current) {
      run(current.current);
    } else {
      current.current = 0;
      setShown(0);
      io = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) return;
        started.current = true;
        io?.disconnect();
        run(0);
      });
      io.observe(el);
    }
    return () => {
      cancelAnimationFrame(raf);
      io?.disconnect();
    };
  }, [value, duration]);

  return (
    <>
      <span ref={ref} aria-hidden className={`tabular-nums ${className ?? ""}`}>{shown}{suffix}</span>
      <span className="sr-only">{value}{suffix}</span>
    </>
  );
}
