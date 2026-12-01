"use client";

import { useEffect, useRef, useState, type ElementType, type HTMLAttributes } from "react";
import clsx from "clsx";

type Props = HTMLAttributes<HTMLElement> & {
  as?: ElementType;
  /** Milliseconds to wait after entering the viewport. Use index * 60 to stagger a list. */
  delay?: number;
  variant?: "up" | "scale" | "slide-left" | "slide-right";
};

/** Fades and lifts its content into place the first time it scrolls into view. */
export function Reveal({ as: Tag = "div", delay = 0, variant = "up", className, style, children, ...rest }: Props) {
  const ref = useRef<HTMLElement>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShown(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShown(true);
          io.disconnect();
        }
      },
      { rootMargin: "0px 0px -6% 0px", threshold: 0.06 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <Tag
      ref={ref}
      data-v={variant === "up" ? undefined : variant}
      className={clsx("reveal", shown && "in", className)}
      style={delay ? { transitionDelay: `${delay}ms`, ...style } : style}
      {...rest}
    >
      {children}
    </Tag>
  );
}
