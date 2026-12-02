"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import clsx from "clsx";
import { useLang } from "@/lib/i18n";
import { AuthNav, MobileAuthLinks } from "./AuthNav";
import { FounderAvatar } from "./FounderAvatar";
import { LangToggle } from "./LangToggle";
import { Logo } from "./Logo";
import { ThemeToggle } from "./ThemeToggle";
import { useAuth } from "@/lib/use-auth";
import { NotificationCenter } from "@/components/NotificationCenter";


export function Header() {
  const pathname = usePathname();
  const { t, lang } = useLang();
  const user = useAuth((state) => state.user);
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const bar = useRef<HTMLDivElement>(null);

  const LINKS = [
    { href: "/#tracks", label: t.nav.tracks },
    { href: "/dashboard", label: t.nav.myPath },
    { href: "/pricing", label: lang === "ar" ? "الأسعار" : "Pricing" },
  ];

  // Border and shadow after the first scroll, plus a reading-progress line along the bottom edge.
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const y = window.scrollY;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setScrolled(y > 8);
      bar.current?.style.setProperty("--p", max > 0 ? String(Math.min(1, y / max)) : "0");
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(raf);
    };
  }, [pathname]);

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header className="header-glass sticky top-0 z-40" data-scrolled={scrolled}>
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-3 sm:gap-4 sm:px-7 sm:py-3.5 lg:px-8">
        <div className="flex items-center gap-8">
          <Link href="/" aria-label="Pathfinder home"><Logo /></Link>
          <nav aria-label="Main" className="hidden items-center text-sm font-semibold md:flex">
            {LINKS.map((l) => (
              <Link key={l.href} href={l.href} aria-current={pathname === l.href ? "page" : undefined} className="nav-link rounded-lg px-3 py-2 transition hover:text-accent">
                {l.label}
              </Link>
            ))}
          </nav>
        </div>
        <div className="flex items-center gap-1 sm:gap-1.5">
          <FounderAvatar size={36} className="me-1 hidden md:inline-flex" />
          <LangToggle />
          <ThemeToggle />
          {user && !user.isAdmin && <NotificationCenter userId={user.id} arabic={lang === "ar"} />}
          <AuthNav />
          <button
            type="button"
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((o) => !o)}
            className="grid size-9 place-items-center rounded-lg text-mute transition hover:bg-tint hover:text-ink md:hidden"
          >
            <span aria-hidden className="relative block h-3.5 w-5">
              <span className={clsx("absolute inset-x-0 top-0 h-0.5 rounded bg-current transition duration-300", open && "translate-y-[6px] rotate-45")} />
              <span className={clsx("absolute inset-x-0 top-[6px] h-0.5 rounded bg-current transition duration-200", open && "scale-x-0 opacity-0")} />
              <span className={clsx("absolute inset-x-0 bottom-0 h-0.5 rounded bg-current transition duration-300", open && "-translate-y-[6px] -rotate-45")} />
            </span>
          </button>
        </div>
      </div>

      {open && (
        <div id="mobile-menu" className="menu-panel border-t border-line px-5 pb-5 pt-3 md:hidden">
          <nav aria-label="Mobile" className="flex flex-col gap-1 text-base font-semibold">
            {LINKS.map((l) => (
              <Link key={l.href} href={l.href} className="rounded-lg px-3 py-3 transition hover:bg-tint">{l.label}</Link>
            ))}
            <Link href="/profile" className="rounded-lg px-3 py-3 transition hover:bg-tint">Profile</Link>
            <Link href="/portfolio" className="rounded-lg px-3 py-3 transition hover:bg-tint">Portfolio</Link>
            {user?.isAdmin && <Link href="/admin" className="rounded-lg px-3 py-3 font-bold text-accent transition hover:bg-tint">Admin console</Link>}
            <FounderAvatar size={32} label={t.nav.meetFounder} className="rounded-lg px-3 py-2.5 transition hover:bg-tint" />
          </nav>
          <MobileAuthLinks />
        </div>
      )}

      <div ref={bar} aria-hidden className="scroll-progress" />
    </header>
  );
}
