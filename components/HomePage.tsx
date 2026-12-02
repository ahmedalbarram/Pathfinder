"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useLang } from "@/lib/i18n";
import { DomainBadge } from "@/components/DomainIcon";
import { Icon, type IconName } from "@/components/icons";
import { CountUp } from "@/components/motion/CountUp";
import { Reveal } from "@/components/motion/Reveal";
import { SpotlightGrid } from "@/components/motion/SpotlightGrid";
import { DOMAINS } from "@/lib/config";
import { DOMAIN_IDS, type DomainId } from "@/lib/types";

const FEATURE_ICONS: IconName[] = ["layers", "clock", "check", "flag"];

const FLOATERS: { id: DomainId; className: string; delay: string; duration: string; depth: string; tilt: string }[] = [
  { id: "cybersecurity", className: "-start-24 top-14", delay: "0s", duration: "5.4s", depth: "18px", tilt: "6deg" },
  { id: "web", className: "-start-8 top-72", delay: "-2s", duration: "6.8s", depth: "-14px", tilt: "-5deg" },
  { id: "genai", className: "-end-24 top-24", delay: "-4s", duration: "7.6s", depth: "-22px", tilt: "7deg" },
  { id: "cloud", className: "-end-10 top-80", delay: "-1s", duration: "6.1s", depth: "16px", tilt: "-6deg" },
];

function PathPreviewStrip({ ar }: { ar: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [visible, setVisible] = useState(false);

  const steps = ar
    ? [
        { title: "التراك", detail: "اختار مجالك ومستواك" },
        { title: "المراحل", detail: "خطة أسبوعية مرنة" },
        { title: "الكويز", detail: "تقييم عملي وتصحيح" },
        { title: "البورتفوليو", detail: "مشروع وشهادة إنجاز" },
      ]
    : [
        { title: "Track", detail: "Pick field & level" },
        { title: "Phases", detail: "Adaptive weekly plan" },
        { title: "Quiz", detail: "Practice & review" },
        { title: "Portfolio", detail: "Verified proof" },
      ];

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.25 });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    if (!visible) return;
    const id = window.setInterval(() => setActive((s) => (s + 1) % steps.length), 1800);
    return () => window.clearInterval(id);
  }, [visible, steps.length]);

  return (
    <div ref={ref} className="mx-auto mt-7 max-w-2xl rounded-2xl border border-line bg-surface/75 p-2.5 shadow-sm backdrop-blur-md sm:mt-10 sm:p-4">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
        {steps.map((step, i) => {
          const isCurrent = i === active;
          const isDone = i < active;
          return (
            <button
              key={step.title}
              type="button"
              onClick={() => setActive(i)}
              onMouseEnter={() => setActive(i)}
              className={`group relative flex h-full flex-col items-start rounded-xl border p-3 text-start transition duration-300 ${
                isCurrent
                  ? "border-accent bg-accent/10 shadow-sm -translate-y-0.5"
                  : isDone
                    ? "border-emerald-500/35 bg-emerald-500/5"
                    : "border-line/70 bg-bg/50 opacity-80 hover:opacity-100"
              }`}
            >
              <div className="flex w-full items-center justify-between gap-2">
                <span className={`grid size-6 place-items-center rounded-full text-[11px] font-extrabold transition ${
                  isCurrent ? "bg-brand text-on-brand" : isDone ? "bg-emerald-500 text-white" : "bg-tint text-mute"
                }`}>
                  {isDone ? "✓" : i + 1}
                </span>
                {i < steps.length - 1 && (
                  <span aria-hidden className={`hidden text-xs font-bold sm:inline ${isCurrent ? "text-accent" : "text-mute/50"}`}>
                    {ar ? "←" : "→"}
                  </span>
                )}
              </div>
              <span className="mt-2 text-xs font-extrabold text-ink sm:text-sm">{step.title}</span>
              <span className="mt-0.5 text-[11px] leading-4 text-mute">{step.detail}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function TracksMotionBackdrop() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let visible = true;
    const obs = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; }, { threshold: 0.05 });
    obs.observe(canvas);

    let w = 0;
    let h = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      w = Math.max(1, rect.width);
      h = Math.max(1, rect.height);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const nodes = Array.from({ length: 18 }, (_, i) => ({
      x: ((i * 73) % 100) / 100,
      y: ((i * 41) % 100) / 100,
      vx: (((i % 5) - 2) * 0.00022) || 0.00018,
      vy: (((i % 3) - 1) * 0.0002) || -0.00016,
      r: 2 + (i % 3),
    }));

    let raf = 0;
    let t = 0;
    let last = 0;
    const draw = (now: number) => {
      raf = requestAnimationFrame(draw);
      if (!visible || now - last < 33) return;
      last = now;
      t += 0.02;
      ctx.clearRect(0, 0, w, h);

      for (const n of nodes) {
        n.x += n.vx;
        n.y += n.vy;
        if (n.x < 0.02 || n.x > 0.98) n.vx *= -1;
        if (n.y < 0.02 || n.y > 0.98) n.vy *= -1;
      }

      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        const ax = a.x * w;
        const ay = a.y * h;
        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j];
          const bx = b.x * w;
          const by = b.y * h;
          const dist = Math.hypot(ax - bx, ay - by);
          if (dist < 210) {
            const alpha = (1 - dist / 210) * 0.22;
            ctx.strokeStyle = `rgba(99, 102, 241, ${alpha.toFixed(3)})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(ax, ay);
            ctx.lineTo(bx, by);
            ctx.stroke();

            if ((i + j) % 7 === 0) {
              const p = (t * 0.55 + i * 0.17) % 1;
              ctx.fillStyle = `rgba(34, 211, 238, ${(alpha * 2.4).toFixed(3)})`;
              ctx.beginPath();
              ctx.arc(ax + (bx - ax) * p, ay + (by - ay) * p, 1.8, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }

        ctx.fillStyle = "rgba(139, 92, 246, 0.35)";
        ctx.beginPath();
        ctx.arc(ax, ay, a.r, 0, Math.PI * 2);
        ctx.fill();
      }
    };
    raf = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      obs.disconnect();
    };
  }, []);

  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden rounded-[2rem]">
      <canvas ref={canvasRef} className="size-full opacity-80" />
      <div className="absolute inset-0 bg-gradient-to-b from-bg/75 via-transparent to-bg/85" />
    </div>
  );
}

function TrackPill({ id, hidden }: { id: DomainId; hidden?: boolean }) {
  return (
    <Link
      href={`/tracks/${id}`}
      tabIndex={hidden ? -1 : undefined}
      className="flex shrink-0 items-center gap-2.5 rounded-full border border-line bg-surface py-1.5 pe-4 ps-1.5 text-sm font-semibold transition hover:border-accent hover:shadow-md"
    >
      <DomainBadge id={id} size="size-8" />
      {DOMAINS[id].title}
    </Link>
  );
}

export function HomePage({ skillCounts, resourceCount }: { skillCounts: Partial<Record<DomainId, number>>; resourceCount: number }) {
  const { t, lang } = useLang();
  const heroRef = useRef<HTMLElement>(null);
  const rafRef = useRef<number | null>(null);
  const stats: [number, string][] = [
    [DOMAIN_IDS.length, t.home.statTracks],
    [DOMAIN_IDS.reduce((count, id) => count + (skillCounts[id] ?? 0), 0), t.home.statSkills],
    [resourceCount, t.home.statResources],
  ];

  function handleMouseMove(e: React.MouseEvent<HTMLElement>) {
    const el = heroRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    const px = `${((e.clientX - rect.left) / rect.width) * 100}%`;
    const py = `${((e.clientY - rect.top) / rect.height) * 100}%`;
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      el.style.setProperty("--mx", nx.toFixed(3));
      el.style.setProperty("--my", ny.toFixed(3));
      el.style.setProperty("--px", px);
      el.style.setProperty("--py", py);
    });
  }

  function handleMouseLeave() {
    const el = heroRef.current;
    if (!el) return;
    el.style.setProperty("--mx", "0");
    el.style.setProperty("--my", "0");
  }

  const headlineWords = t.home.headline1.split(/\s+/).filter(Boolean);

  return (
    <div className="space-y-16 sm:space-y-24">
      <section
        ref={heroRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        className="home-hero relative isolate mx-auto max-w-5xl px-1 pt-4 pb-4 text-center sm:px-5 sm:pt-8 sm:pb-5"
      >
        <div aria-hidden className="home-hero-dotgrid pointer-events-none absolute inset-y-[-3rem] left-1/2 w-screen -translate-x-1/2 -z-20" />
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-20 overflow-visible">
          <span className="home-hero-blob home-hero-blob-1" />
          <span className="home-hero-blob home-hero-blob-2" />
          <span className="home-hero-blob home-hero-blob-3" />
        </div>
        <div aria-hidden className="home-hero-orbit pointer-events-none absolute -top-32 bottom-[-5rem] left-1/2 w-screen -translate-x-1/2 -z-10" />
        <div aria-hidden className="home-floaters pointer-events-none absolute inset-0 hidden lg:block">
          {FLOATERS.map((f) => (
            <span
              key={f.id}
              className={`home-floater-wrap absolute ${f.className}`}
              style={{ "--depth": f.depth, "--tilt": f.tilt } as React.CSSProperties}
            >
              <span className="float block opacity-90" style={{ animationDelay: f.delay, animationDuration: f.duration }}>
                <DomainBadge id={f.id} size="size-14" />
              </span>
            </span>
          ))}
        </div>

        <div className="home-hero-content seq mx-auto max-w-4xl">
          <p className="home-hero-badge mx-auto inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[11px] font-semibold leading-4 sm:px-4 sm:text-xs">
            <span className="home-live-dot size-1.5 shrink-0 rounded-full" />
            {t.home.badge(DOMAIN_IDS.length)}
          </p>
          <h1 className="mt-5 text-[2rem] font-extrabold leading-[1.15] tracking-tight sm:mt-7 sm:text-5xl md:text-6xl lg:text-7xl">
            {headlineWords.map((word, idx) => (
              <span key={`${word}-${idx}`} className="word-rise me-[0.25em]" style={{ animationDelay: `${idx * 80}ms` }}>
                {word}
              </span>
            ))}
            <span className="word-rise hero-shimmer" style={{ animationDelay: `${headlineWords.length * 80 + 60}ms` }}>
              {t.home.headline2}
            </span>
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-6 text-mute sm:mt-6 sm:text-lg sm:leading-8">{t.home.subtitle}</p>
          <div className="mx-auto mt-6 flex max-w-xs flex-col items-stretch justify-center gap-3 sm:mt-8 sm:max-w-none sm:flex-row sm:items-center">
            <Link href="/onboarding" className="btn w-full justify-center !px-8 !py-3.5 text-base transition-transform duration-200 hover:scale-[1.04] active:scale-[0.98] sm:w-auto">{t.home.cta1}</Link>
            <Link href="#tracks" className="w-full justify-center rounded-xl border border-line bg-surface px-6 py-3.5 text-center text-base font-semibold transition duration-200 hover:-translate-y-0.5 hover:border-accent hover:shadow-md sm:w-auto">{t.home.cta2}</Link>
          </div>
          <p className="mt-3 text-sm text-mute">
            {t.home.free}{" "}
            <Link href="/login" className="font-semibold text-accent underline-offset-4 hover:underline">{t.nav.login}</Link>
          </p>
          <PathPreviewStrip ar={lang === "ar"} />
          <dl className="home-hero-stats mx-auto mt-10 grid max-w-2xl grid-cols-3 gap-2.5 sm:gap-4">
            {stats.map(([v, l]) => (
              <div key={l} className="home-stat rounded-2xl px-2 py-4 sm:px-4 sm:py-5">
                <dd className="text-xl font-extrabold text-brand sm:text-3xl"><CountUp value={v} /></dd>
                <dt className="mt-1 text-[10px] font-semibold text-mute sm:text-xs">{l}</dt>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section aria-label="All tracks" className="fade-in marquee">
        <div className="marquee-track">{DOMAIN_IDS.map((id) => <TrackPill key={id} id={id} />)}</div>
        <div className="marquee-track" aria-hidden="true">{DOMAIN_IDS.map((id) => <TrackPill key={id} id={id} hidden />)}</div>
      </section>

      <section aria-labelledby="tracks" className="relative isolate scroll-mt-24 overflow-hidden rounded-[2rem] border border-line/60 bg-surface/35 px-4 py-8 sm:px-7 sm:py-10">
        <TracksMotionBackdrop />
        <Reveal>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="home-section-kicker">{lang === "ar" ? "المسارات التعليمية" : "CAREER ROADMAPS"}</span>
              <h2 id="tracks" className="mt-2 text-2xl font-extrabold md:text-3xl">{t.home.tracksTitle}</h2>
              <p className="mt-2 max-w-xl text-mute">{t.home.tracksBlurb}</p>
            </div>
            <span className="rounded-full border border-line bg-surface/80 px-3 py-1.5 text-xs font-bold text-accent backdrop-blur-sm">
              {DOMAIN_IDS.length} {t.home.statTracks}
            </span>
          </div>
        </Reveal>
        <SpotlightGrid className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {DOMAIN_IDS.map((id, i) => (
            <Reveal key={id} delay={(i % 4) * 75} className="h-full">
              <Link data-spot href={`/tracks/${id}`} className="track-card card spot group relative flex h-full min-h-60 flex-col overflow-hidden rounded-3xl p-5 transition duration-500 hover:-translate-y-2 hover:shadow-2xl focus-visible:-translate-y-1" style={{ "--track-from": DOMAINS[id].from, "--track-to": DOMAINS[id].to } as React.CSSProperties}>
                <span aria-hidden className="track-card-glow pointer-events-none absolute -end-12 -top-14 size-40 rounded-full opacity-20 blur-3xl transition duration-500 group-hover:opacity-60" />
                <div className="relative flex items-start justify-between gap-3">
                  <span className="track-card-icon grid size-14 place-items-center rounded-2xl text-white shadow-lg transition duration-500 group-hover:rotate-[-6deg] group-hover:scale-110" style={{ backgroundImage: `linear-gradient(135deg, ${DOMAINS[id].from}, ${DOMAINS[id].to})` }}>
                    <DomainBadge id={id} size="size-9" />
                  </span>
                  <span className="rounded-full border border-line/80 bg-surface/80 px-2.5 py-1 text-[11px] font-bold text-mute backdrop-blur-sm">{skillCounts[id] ?? 0} {t.home.statSkills}</span>
                </div>
                <h3 className="relative mt-5 text-lg font-extrabold tracking-tight transition-colors group-hover:text-accent">{DOMAINS[id].title}</h3>
                <p className="relative mt-2 flex-1 text-sm leading-6 text-mute">{DOMAINS[id].blurb}</p>
                <span className="relative mt-5 flex items-center justify-between border-t border-line/70 pt-4 text-sm font-bold text-accent">
                  {t.home.viewRoadmap}
                  <span className="grid size-8 place-items-center rounded-full bg-tint transition duration-300 group-hover:translate-x-1 group-hover:bg-accent group-hover:text-white"><Icon name="arrow" className="size-4" /></span>
                </span>
              </Link>
            </Reveal>
          ))}
        </SpotlightGrid>
      </section>

      <section aria-labelledby="why" className="home-why-section relative isolate overflow-hidden rounded-[2rem] border border-line/70 bg-surface/45 px-5 py-8 sm:px-8 sm:py-10">
        <div aria-hidden className="home-section-orb home-section-orb-one" />
        <div aria-hidden className="home-section-orb home-section-orb-two" />
        <Reveal className="relative z-10">
          <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
            <div><span className="home-section-kicker">PATHFINDER METHOD</span><h2 id="why" className="mt-2 text-2xl font-extrabold tracking-tight md:text-3xl">{t.home.whyTitle}</h2></div>
            <span className="hidden rounded-full border border-line bg-surface/80 px-3 py-1.5 text-xs font-semibold text-mute sm:inline-flex">{lang === "ar" ? "خطتك، من البداية للإنجاز" : "A clear plan, from start to finish"}</span>
          </div>
        </Reveal>
        <SpotlightGrid className="relative z-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {t.home.features.map((f, i) => (
            <Reveal key={f.title} delay={i * 80} className="h-full">
              <div data-spot className="home-feature-card card spot group relative h-full overflow-hidden rounded-3xl p-5 sm:p-6">
                <span aria-hidden className="home-feature-number">0{i + 1}</span>
                <span className="home-feature-icon relative grid size-12 place-items-center rounded-2xl bg-tint text-accent transition duration-500 group-hover:scale-110 group-hover:-rotate-6">
                  <Icon name={FEATURE_ICONS[i]} className="size-5" />
                </span>
                <h3 className="relative mt-5 text-base font-extrabold tracking-tight">{f.title}</h3>
                <p className="relative mt-2 text-sm leading-6 text-mute">{f.body}</p>
                <span aria-hidden className="home-feature-rule mt-5 block h-1 w-10 rounded-full bg-accent/60 transition-all duration-500 group-hover:w-20" />
              </div>
            </Reveal>
          ))}
        </SpotlightGrid>
      </section>

      <section aria-labelledby="how" className="home-how-section relative overflow-hidden rounded-[2rem] bg-brand-animated px-5 py-8 text-on-brand sm:px-8 sm:py-10">
        <div aria-hidden className="home-how-grid" />
        <Reveal className="relative z-10">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div><span className="home-how-kicker">YOUR NEXT CHAPTER</span><h2 id="how" className="mt-2 text-2xl font-extrabold tracking-tight md:text-3xl">{t.home.howTitle}</h2></div>
            <p className="max-w-sm text-sm leading-6 text-white/75">{lang === "ar" ? "خطوات بسيطة وواضحة تحوّل هدفك إلى تقدم تقدر تشوفه." : "A few clear steps turn your goal into progress you can see."}</p>
          </div>
        </Reveal>
        <ol className="home-how-list relative z-10 mt-8 grid gap-4 md:grid-cols-3">
          <div aria-hidden className="home-how-beam pointer-events-none absolute inset-x-12 top-1/2 hidden h-0.5 -translate-y-1/2 rounded-full opacity-50 md:block" />
          {t.home.steps.map((s, i) => (
            <Reveal as="li" key={s.title} delay={i * 130}>
              <div className="home-how-card group relative h-full rounded-3xl border border-white/15 bg-white/[.08] p-5 backdrop-blur-sm transition duration-500 hover:-translate-y-2 hover:border-white/35 hover:bg-white/[.13] sm:p-6">
                <div className="flex items-center justify-between"><span className="home-how-number transition-transform duration-300 group-hover:scale-110">0{i + 1}</span><span className="home-how-arrow transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden>↗</span></div>
                <h3 className="mt-6 text-lg font-extrabold tracking-tight">{s.title}</h3>
                <p className="mt-2 text-sm leading-6 text-white/75">{s.body}</p>
                <span aria-hidden className="home-how-progress mt-6 block h-px w-full bg-white/20"><i style={{ width: `${(i + 1) * 33}%` }} /></span>
              </div>
            </Reveal>
          ))}
        </ol>
      </section>

      <Reveal variant="scale">
        <section className="bg-brand-animated relative overflow-hidden rounded-3xl p-10 text-center text-on-brand md:p-14">
          <div aria-hidden className="home-cta-ring pointer-events-none absolute left-1/2 top-1/2 size-[28rem] -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/10" />
          <div aria-hidden className="pointer-events-none absolute -start-16 -top-16 size-56 rounded-full bg-white/15 blur-2xl float" />
          <div aria-hidden className="pointer-events-none absolute -bottom-20 -end-10 size-64 rounded-full bg-white/10 blur-3xl float" style={{ animationDelay: "-3s" }} />
          <div className="relative">
            <h2 className="text-2xl font-extrabold md:text-3xl">{t.home.ctaTitle}</h2>
            <p className="mx-auto mt-2 max-w-md opacity-90">{t.home.ctaBody}</p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link href="/onboarding" className="group inline-flex items-center gap-2 rounded-xl bg-surface px-7 py-3.5 text-sm font-bold text-ink shadow-lg transition duration-200 hover:-translate-y-0.5 hover:scale-[1.04] hover:shadow-xl active:scale-[.98]">
                {t.home.cta1} <Icon name="arrow" className="size-4 transition group-hover:translate-x-1" />
              </Link>
              <Link href="/signup" className="rounded-xl border border-white/40 px-7 py-3.5 text-sm font-bold transition duration-200 hover:-translate-y-0.5 hover:bg-white/10 active:scale-[.98]">
                {t.home.ctaCreateAccount}
              </Link>
            </div>
          </div>
        </section>
      </Reveal>
    </div>
  );
}
