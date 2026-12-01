"use client";

import { useEffect, useState } from "react";

/** A progress bar that fills from empty on first paint and whenever the value changes. */
export function ProgressBar({ percent, label }: { percent: number; label: string }) {
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const id = requestAnimationFrame(() => setWidth(percent));
    return () => cancelAnimationFrame(id);
  }, [percent]);
  return (
    <div className="mt-2 h-2 overflow-hidden rounded-full bg-line" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
      <div className="h-full rounded-full bg-brand transition-[width] duration-1000 ease-out" style={{ width: `${width}%` }} />
    </div>
  );
}
