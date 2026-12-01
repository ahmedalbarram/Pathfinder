"use client";

import { useSyncExternalStore } from "react";
import clsx from "clsx";
import { useHydrated } from "@/lib/hooks";
import { Icon } from "./icons";

const KEY = "pf-theme";

function currentTheme(): "light" | "dark" {
  const set = document.documentElement.dataset.theme;
  if (set === "light" || set === "dark") return set;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function subscribe(onChange: () => void) {
  window.addEventListener("pf-theme-change", onChange);
  return () => window.removeEventListener("pf-theme-change", onChange);
}

export function ThemeToggle() {
  const hydrated = useHydrated();
  // Server snapshot is "light"; the real value is read from the DOM on the client.
  const theme = useSyncExternalStore(subscribe, currentTheme, () => "light");
  const dark = hydrated && theme === "dark";

  function toggle() {
    const next = currentTheme() === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem(KEY, next); } catch { /* storage can be blocked; the choice just won't persist */ }
    window.dispatchEvent(new Event("pf-theme-change"));
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
      className="grid size-9 place-items-center rounded-lg text-mute transition hover:bg-tint hover:text-ink active:scale-90"
    >
      <span className="relative block size-5">
        <Icon name="sun" className={clsx("absolute inset-0 size-5 transition duration-300", dark ? "rotate-0 scale-100 opacity-100" : "-rotate-90 scale-50 opacity-0")} />
        <Icon name="moon" className={clsx("absolute inset-0 size-5 transition duration-300", dark ? "rotate-90 scale-50 opacity-0" : "rotate-0 scale-100 opacity-100")} />
      </span>
    </button>
  );
}
