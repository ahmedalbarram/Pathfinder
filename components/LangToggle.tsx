"use client";

import { useLang } from "@/lib/i18n";

export function LangToggle() {
  const { lang, toggle } = useLang();

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={lang === "en" ? "Switch to Arabic" : "التبديل إلى الإنجليزية"}
      title={lang === "en" ? "Switch to Arabic" : "Switch to English"}
      className="grid size-9 place-items-center rounded-lg text-mute transition hover:bg-tint hover:text-ink active:scale-90"
    >
      <span className="relative flex h-5 w-9 items-center justify-center">
        <span className="text-[11px] font-extrabold tracking-wide leading-none">
          {lang === "en" ? "AR" : "EN"}
        </span>
      </span>
    </button>
  );
}
