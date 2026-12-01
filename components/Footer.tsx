"use client";

import Link from "next/link";
import { useLang } from "@/lib/i18n";
import { FounderAvatar } from "./FounderAvatar";
import { Logo } from "./Logo";
import { Reveal } from "./motion/Reveal";
import { APP_NAME, DOMAINS } from "@/lib/config";
import { DOMAIN_IDS } from "@/lib/types";

export function Footer() {
  const { t, lang } = useLang();
  const ar = lang === "ar";

  const platformLinks = ar
    ? [
        { href: "/onboarding", label: "ابنِ مسارك" },
        { href: "/dashboard", label: "لوحة التعلم" },
        { href: "/challenges", label: "التحديات الأسبوعية" },
        { href: "/circles", label: "دوائر المذاكرة" },
        { href: "/peer-review", label: "مراجعة الأقران" },
        { href: "/portfolio", label: "البورتفوليو" },
      ]
    : [
        { href: "/onboarding", label: "Build my path" },
        { href: "/dashboard", label: "Dashboard" },
        { href: "/challenges", label: "Weekly challenges" },
        { href: "/circles", label: "Study circles" },
        { href: "/peer-review", label: "Peer review" },
        { href: "/portfolio", label: "Portfolio" },
      ];

  return (
    <footer className="site-footer relative isolate overflow-hidden border-t border-line bg-surface/75 backdrop-blur-md">
      <div aria-hidden className="footer-glow-line absolute inset-x-0 top-0 h-[2px] opacity-80" />
      <div aria-hidden className="footer-orb -bottom-24 -start-16 size-72 bg-indigo-500" />
      <div aria-hidden className="footer-orb -top-20 -end-16 size-64 bg-cyan-400" style={{ animationDelay: "-7s" }} />

      <div className="relative mx-auto max-w-6xl px-5 py-14 sm:px-7 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-[1.15fr_0.75fr_1.6fr]">
          <Reveal className="space-y-4">
            <Logo />
            <p className="max-w-xs text-sm leading-6 text-mute">{t.footer.tagline}</p>
            <div className="inline-flex items-center gap-2 rounded-full border border-line bg-bg/70 px-3 py-1 text-xs font-semibold text-mute">
              <span className="home-live-dot size-1.5 rounded-full" />
              <span>{ar ? `${DOMAIN_IDS.length} مسارًا تعليميًا متاحًا` : `${DOMAIN_IDS.length} career tracks live`}</span>
            </div>
            <div className="pt-1">
              <FounderAvatar size={34} label={t.footer.meetFounder} className="text-sm text-mute transition hover:translate-x-0.5 hover:text-accent" />
            </div>
            <div className="pt-2">
              <Link
                href="/onboarding"
                className="btn inline-flex items-center gap-2 !px-5 !py-2.5 text-xs transition-transform duration-200 hover:scale-[1.03]"
              >
                {ar ? "ابدأ مسارك الآن" : "Start your path"}
                <span aria-hidden>{ar ? "←" : "→"}</span>
              </Link>
            </div>
          </Reveal>

          <Reveal delay={80} className="space-y-3">
            <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-accent">
              {ar ? "المنصة" : "Platform"}
            </p>
            <nav aria-label="Platform" className="flex flex-col gap-1.5 text-sm">
              {platformLinks.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="group flex items-center gap-2 rounded-lg px-2 py-1.5 font-medium text-mute transition hover:bg-tint hover:text-accent"
                >
                  <span className="size-1.5 rounded-full bg-accent/40 transition group-hover:scale-125 group-hover:bg-accent" />
                  <span className="transition-transform duration-200 group-hover:translate-x-0.5">{item.label}</span>
                </Link>
              ))}
            </nav>
          </Reveal>

          <Reveal delay={140} className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-accent">
                {ar ? "المسارات التعليمية" : "Career Tracks"}
              </p>
              <Link href="/#tracks" className="text-xs font-bold text-mute transition hover:text-accent">
                {ar ? "عرض الكل" : "View all"}
              </Link>
            </div>
            <nav aria-label="Tracks" className="grid grid-cols-2 gap-1.5 text-xs sm:grid-cols-3">
              {DOMAIN_IDS.map((id) => (
                <Link
                  key={id}
                  href={`/tracks/${id}`}
                  className="footer-track-link group flex items-center gap-2 rounded-lg border border-transparent px-2.5 py-1.5 font-medium text-mute transition duration-200 hover:border-line hover:bg-bg/80 hover:text-ink hover:shadow-sm"
                >
                  <span
                    aria-hidden
                    className="size-2 shrink-0 rounded-full transition-transform duration-200 group-hover:scale-125"
                    style={{ backgroundColor: DOMAINS[id].from }}
                  />
                  <span className="truncate">{DOMAINS[id].title}</span>
                </Link>
              ))}
            </nav>
          </Reveal>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-line/80 pt-6 text-xs text-mute md:flex-row">
          <div className="space-y-1 text-center md:text-start">
            <p className="font-semibold text-ink/80">© {new Date().getFullYear()} {APP_NAME}. {ar ? "جميع الحقوق محفوظة." : "All rights reserved."}</p>
            <p>{t.footer.disclaimer}</p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <Link href="/privacy" className="transition hover:text-accent hover:underline">
              {ar ? "سياسة الخصوصية" : "Privacy Policy"}
            </Link>
            <span aria-hidden>·</span>
            <Link href="/terms" className="transition hover:text-accent hover:underline">
              {ar ? "الشروط والأحكام" : "Terms of Service"}
            </Link>
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
              className="group inline-flex items-center gap-1.5 rounded-full border border-line bg-bg/80 px-3 py-1.5 font-bold text-ink transition hover:-translate-y-0.5 hover:border-accent hover:text-accent"
            >
              <span>{ar ? "للأعلى" : "Top"}</span>
              <span aria-hidden className="transition-transform duration-200 group-hover:-translate-y-0.5">↑</span>
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
