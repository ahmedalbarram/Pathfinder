"use client";

import Image from "next/image";
import Link from "next/link";
import { useLang } from "@/lib/i18n";
import { FacebookIcon, GithubIcon, LinkedinIcon, XIcon } from "@/components/auth/BrandIcons";
import { DomainIcon } from "@/components/DomainIcon";
import { Icon } from "@/components/icons";
import { Logo } from "@/components/Logo";
import { Reveal } from "@/components/motion/Reveal";
import { APP_NAME } from "@/lib/config";
import { FOUNDER, type FounderLinkId } from "@/lib/founder";

const LINK_ICON: Record<FounderLinkId, React.ReactNode> = {
  linkedin: <LinkedinIcon className="size-5" />,
  github: <GithubIcon className="size-5" />,
  x: <XIcon className="size-[18px]" />,
  facebook: <FacebookIcon className="size-5" />,
  email: <Icon name="mail" className="size-5" />,
};

const isExternal = (href: string) => href.startsWith("http");

const ABOUT_ICONS = ["🎓", "🛡️", "🚀"] as const;
const ABOUT_GRADIENTS = [
  "from-blue-500/10 to-indigo-500/10 border-blue-200/40 dark:border-blue-800/40",
  "from-violet-500/10 to-purple-500/10 border-violet-200/40 dark:border-violet-800/40",
  "from-emerald-500/10 to-teal-500/10 border-emerald-200/40 dark:border-emerald-800/40",
];
const ICON_BG = [
  "bg-blue-500/15 text-blue-600 dark:text-blue-400",
  "bg-violet-500/15 text-violet-600 dark:text-violet-400",
  "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
];

export default function CoFounderPage() {
  const { t } = useLang();
  const ft = t.founder;

  const aboutCards = [
    { emoji: ABOUT_ICONS[0], title: ft.card1Title, body: ft.card1Body },
    { emoji: ABOUT_ICONS[1], title: ft.card2Title, body: ft.card2Body },
    { emoji: ABOUT_ICONS[2], title: ft.card3Title, body: ft.card3Body },
  ];

  const stats = [
    { value: "3+", label: ft.stat1 },
    { value: "9", label: ft.stat2 },
    { value: "5+", label: ft.stat3 },
  ];

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: FOUNDER.name,
    jobTitle: "Founder & CEO",
    worksFor: { "@type": "Organization", name: APP_NAME },
    image: FOUNDER.photo,
    sameAs: FOUNDER.links.filter((l) => isExternal(l.href)).map((l) => l.href),
  };

  return (
    <div className="space-y-24">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      {/* Hero */}
      <section aria-labelledby="founder-name" className="grid items-center gap-10 pt-4 md:grid-cols-[1.15fr_1fr] md:gap-14">
        <Reveal variant="slide-left" className="order-2 md:order-1">
          <p className="inline-flex items-center gap-2 rounded-full border border-line bg-surface py-1.5 pe-4 ps-2 text-sm font-semibold text-mute">
            <Logo size={22} withName={false} /> {ft.meetBadge(APP_NAME)}
          </p>
          <h1 id="founder-name" className="mt-6 text-4xl font-extrabold leading-[1.1] tracking-tight md:text-5xl">
            <span className="text-brand-animated">Ahmed Mahmoud</span>
            <br />
            Mohamed Elbarram
          </h1>
          <p className="mt-4 text-lg font-semibold">{FOUNDER.title}</p>
          <p className="mt-1 text-mute">{ft.tagline}</p>
          <p className="mt-6 max-w-lg text-lg text-mute">{ft.vision}</p>

          <ul className="mt-8 flex flex-wrap items-center gap-2.5" aria-label="Social and contact links">
            {FOUNDER.links.map((l) => (
              <li key={l.id}>
                <a
                  href={l.href}
                  {...(isExternal(l.href) ? { target: "_blank", rel: "noopener noreferrer me" } : {})}
                  aria-label={l.id === "email" ? `Email ${FOUNDER.shortName}` : `${l.label} profile (opens in a new tab)`}
                  title={l.label}
                  className="grid size-11 place-items-center rounded-xl border border-line bg-surface text-mute shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-accent hover:text-accent hover:shadow-md active:scale-95"
                >
                  {LINK_ICON[l.id]}
                </a>
              </li>
            ))}
          </ul>
        </Reveal>

        <Reveal variant="slide-right" delay={80} className="order-1 mx-auto w-full max-w-sm md:order-2 md:max-w-none">
          <div className="founder-portrait relative">
            <div aria-hidden className="founder-plate bg-brand-animated" />
            <div className="relative aspect-[4/5] overflow-hidden rounded-[2rem] border border-line bg-surface shadow-xl">
              <Image
                src={FOUNDER.photo}
                alt={FOUNDER.photoAlt}
                fill
                priority
                sizes="(min-width: 768px) 40vw, 90vw"
                className="object-cover object-[50%_30%]"
              />
            </div>
            <div className="card float absolute -bottom-5 -start-3 flex items-center gap-3 px-4 py-3 shadow-lg sm:-start-6">
              <Logo size={34} withName={false} />
              <div className="leading-tight">
                <p className="text-sm font-extrabold">{APP_NAME}</p>
                <p className="text-xs text-mute">{ft.founderCeo}</p>
              </div>
            </div>
          </div>
        </Reveal>
      </section>

      {/* About — Professional Redesign */}
      <section aria-labelledby="about" className="space-y-10">
        {/* Heading — centered */}
        <Reveal className="text-center">
          <h2 id="about" className="text-2xl font-extrabold md:text-3xl">{ft.aboutTitle}</h2>
          <p className="mx-auto mt-2 max-w-xl text-mute">{ft.tagline}</p>
        </Reveal>

        {/* Vision Quote — modern editorial style, no box */}
        <Reveal delay={60}>
          <div className="group relative mx-auto max-w-4xl">
            {/* Animated background glow on hover */}
            <div aria-hidden className="pointer-events-none absolute -inset-6 rounded-3xl opacity-0 blur-2xl transition-opacity duration-700 group-hover:opacity-100"
              style={{ background: "radial-gradient(ellipse at center, color-mix(in srgb, var(--accent) 8%, transparent), transparent 70%)" }}
            />

            <div className="relative flex flex-col gap-6 md:flex-row md:items-start md:gap-10">
              {/* Giant animated quote mark */}
              <div
                aria-hidden
                className="shrink-0 select-none text-[7rem] font-black leading-none md:text-[9rem]"
                style={{
                  background: "linear-gradient(135deg, var(--accent), var(--accent2))",
                  WebkitBackgroundClip: "text",
                  backgroundClip: "text",
                  color: "transparent",
                  lineHeight: 0.8,
                }}
              >
                ❝
              </div>

              {/* Text block */}
              <div className="flex-1 pt-2">
                <span className="mb-4 inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em] text-accent">
                  <span aria-hidden className="inline-block size-1.5 rounded-full bg-accent" />
                  {ft.quoteLabel}
                </span>

                <p className="text-2xl font-bold leading-snug text-ink md:text-3xl lg:text-4xl">
                  {ft.vision}
                </p>

                {/* Footer with animated line */}
                <footer className="mt-6 flex items-center gap-4">
                  <div
                    aria-hidden
                    className="h-[2px] w-10 rounded-full transition-all duration-500 group-hover:w-20"
                    style={{ background: "linear-gradient(90deg, var(--accent), var(--accent2))" }}
                  />
                  <span className="text-sm font-semibold text-mute">{FOUNDER.shortName}</span>
                  <span aria-hidden className="text-xs text-line">·</span>
                  <span className="text-xs font-bold uppercase tracking-widest text-mute/60">Founder & CEO</span>
                </footer>
              </div>
            </div>
          </div>
        </Reveal>


        {/* Three cards — equal columns, each animates independently */}
        <div className="grid gap-5 sm:grid-cols-3">
          {aboutCards.map((card, i) => (
            <Reveal key={card.title} delay={i * 110}>
              <div className={`group relative flex h-full flex-col overflow-hidden rounded-3xl border p-6 transition-shadow duration-300 hover:shadow-lg bg-gradient-to-br ${ABOUT_GRADIENTS[i]}`}>
                {/* Top glow */}
                <div aria-hidden className="pointer-events-none absolute inset-x-0 -top-6 h-20 rounded-full bg-white/10 blur-2xl" />
                {/* Icon */}
                <span className={`mb-4 inline-flex size-12 items-center justify-center self-start rounded-2xl text-2xl shadow-sm transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110 ${ICON_BG[i]}`}>
                  {card.emoji}
                </span>
                <h3 className="mb-2 text-base font-bold leading-tight">{card.title}</h3>
                <p className="flex-1 text-sm leading-relaxed text-mute">{card.body}</p>
                {/* Bottom accent line */}
                <div aria-hidden className={`mt-5 h-0.5 w-10 rounded-full transition-all duration-300 group-hover:w-full ${ICON_BG[i]}`} />
              </div>
            </Reveal>
          ))}
        </div>

        {/* Stats bar — centered */}
        <Reveal delay={80}>
          <div className="mx-auto grid max-w-lg grid-cols-3 overflow-hidden rounded-2xl border border-line bg-surface shadow-sm">
            {stats.map((s, i) => (
              <div
                key={s.label}
                className={`flex flex-col items-center gap-1 py-5 text-center ${i < stats.length - 1 ? "border-e border-line" : ""}`}
              >
                <span className="text-3xl font-extrabold text-brand">{s.value}</span>
                <span className="text-xs font-medium text-mute">{s.label}</span>
              </div>
            ))}
          </div>
        </Reveal>
      </section>

      {/* Skills */}
      <section aria-labelledby="skills">
        <Reveal>
          <h2 id="skills" className="text-2xl font-extrabold md:text-3xl">{ft.skillsTitle}</h2>
          <p className="mt-2 max-w-xl text-mute">{ft.skillsBlurb}</p>
        </Reveal>
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          {FOUNDER.skills.map((g, i) => (
            <Reveal key={g.group} delay={(i % 2) * 90} className={"featured" in g && g.featured ? "md:col-span-2" : undefined}>
              <div
                className={
                  "featured" in g && g.featured
                    ? "card relative overflow-hidden p-6 md:p-7"
                    : "card h-full p-6"
                }
              >
                {"featured" in g && g.featured && (
                  <div aria-hidden className="pointer-events-none absolute -end-16 -top-20 size-64 rounded-full bg-brand opacity-[0.12] blur-2xl" />
                )}
                <div className="relative flex items-center gap-3">
                  {"featured" in g && g.featured && (
                    <span
                      className="grid size-11 place-items-center rounded-xl text-white shadow-md"
                      style={{ backgroundImage: "linear-gradient(135deg, #4f46e5, #7c3aed)" }}
                    >
                      <DomainIcon id="cybersecurity" className="size-6" />
                    </span>
                  )}
                  <h3 className="text-lg font-bold">{g.group}</h3>
                </div>
                <ul className="relative mt-5 flex flex-wrap gap-2">
                  {g.items.map((s) => (
                    <li
                      key={s}
                      className={
                        "featured" in g && g.featured
                          ? "rounded-full border border-accent/30 bg-tint px-3.5 py-1.5 text-sm font-semibold"
                          : "rounded-full border border-line bg-bg px-3.5 py-1.5 text-sm font-medium"
                      }
                    >
                      {s}
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Story */}
      <section aria-labelledby="story">
        {/* Section header — centered */}
        <Reveal className="mb-12 text-center">
          <span className="mb-3 inline-flex h-7 items-center gap-1.5 rounded-full border border-line bg-surface px-4 text-[11px] font-bold uppercase tracking-widest text-mute">
            🧭 {APP_NAME}
          </span>
          <h2 id="story" className="text-2xl font-extrabold md:text-3xl">{ft.storyTitle(APP_NAME)}</h2>
          <p className="mx-auto mt-3 max-w-md border-s-4 border-accent ps-4 text-start text-lg font-semibold leading-snug text-mute md:text-center md:border-s-0 md:border-b-0 md:ps-0">
            {ft.storyQuote}
          </p>
        </Reveal>

        {/* Timeline */}
        <div className="relative mx-auto max-w-3xl">
          {/* Vertical line */}
          <div aria-hidden className="absolute start-6 top-0 hidden h-full w-px bg-gradient-to-b from-accent/40 via-accent2/30 to-transparent md:block" />

          <div className="space-y-8">
            {ft.story.map((p, i) => (
              <Reveal key={i} variant={i % 2 === 0 ? "slide-left" : "slide-right"} delay={i * 120}>
                <div className="group relative flex gap-6">
                  {/* Timeline node */}
                  <div className="relative hidden shrink-0 md:flex">
                    <span
                      className="relative z-10 grid size-12 place-items-center rounded-full border-2 border-accent/30 bg-surface text-sm font-extrabold text-accent shadow-md transition-all duration-300 group-hover:border-accent group-hover:shadow-accent/20 group-hover:shadow-lg"
                      style={{ background: `color-mix(in srgb, var(--accent) ${i === 0 ? 10 : 6}%, var(--surface))` }}
                    >
                      {String(i + 1).padStart(2, "0")}
                    </span>
                  </div>

                  {/* Card */}
                  <div className="flex-1 overflow-hidden rounded-2xl border border-line bg-surface p-6 shadow-sm transition-all duration-300 group-hover:-translate-y-0.5 group-hover:border-accent/40 group-hover:shadow-md md:p-7">
                    {/* Top accent stripe */}
                    <div
                      aria-hidden
                      className="mb-4 h-0.5 w-12 rounded-full transition-all duration-500 group-hover:w-24"
                      style={{ background: `linear-gradient(90deg, var(--accent), var(--accent2))` }}
                    />
                    <p className="text-base leading-relaxed text-mute md:text-lg">{p}</p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>


      {/* Contact + CTA */}
      <Reveal variant="scale">
        <section aria-labelledby="touch" className="bg-brand-animated relative overflow-hidden rounded-3xl p-8 text-on-brand md:p-12">
          <div aria-hidden className="pointer-events-none absolute -bottom-20 -end-10 size-64 rounded-full bg-white/10 blur-3xl float" />
          <div className="relative grid gap-8 md:grid-cols-[1.2fr_1fr] md:items-center">
            <div>
              <h2 id="touch" className="text-2xl font-extrabold md:text-3xl">{ft.touchTitle}</h2>
              <p className="mt-2 max-w-md opacity-90">{ft.touchBody(APP_NAME)}</p>
              <a
                href="mailto:albarramahmed8@gmail.com"
                className="group mt-6 inline-flex items-center gap-2 rounded-xl bg-surface px-6 py-3.5 text-sm font-bold text-ink shadow-lg transition duration-200 hover:-translate-y-0.5 hover:shadow-xl active:scale-[.98]"
              >
                <Icon name="mail" className="size-4" /> albarramahmed8@gmail.com
              </a>
            </div>
            <div className="flex flex-wrap gap-3 md:justify-end">
              <Link href="/onboarding" className="inline-flex items-center gap-2 rounded-xl border border-white/40 px-6 py-3.5 text-sm font-bold transition duration-200 hover:-translate-y-0.5 hover:bg-white/10 active:scale-[.98]">
                {ft.buildPath} <Icon name="arrow" className="size-4" />
              </Link>
            </div>
          </div>
        </section>
      </Reveal>
    </div>
  );
}
