"use client";

import type { ReactNode } from "react";

/** A container whose [data-spot] children glow where the pointer is. Pair with the .spot class. */
export function SpotlightGrid({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div
      className={className}
      onPointerMove={(e) => {
        e.currentTarget.querySelectorAll<HTMLElement>("[data-spot]").forEach((card) => {
          const r = card.getBoundingClientRect();
          card.style.setProperty("--mx", `${e.clientX - r.left}px`);
          card.style.setProperty("--my", `${e.clientY - r.top}px`);
        });
      }}
    >
      {children}
    </div>
  );
}
