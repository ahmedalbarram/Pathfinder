import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { auth } from "@/auth";
import { DomainIcon } from "@/components/DomainIcon";
import { Icon } from "@/components/icons";
import { CountUp } from "@/components/motion/CountUp";
import { Reveal } from "@/components/motion/Reveal";
import { UpgradeGateCard } from "@/components/UpgradeGateCard";
import { DOMAINS } from "@/lib/config";
import { getCatalogSkills } from "@/lib/content/catalog";
import { cssVars } from "@/lib/css";
import { evaluateAccess, getUserAccessContext } from "@/lib/pricing";
import { TrackVideoGate } from "@/components/TrackVideoGate";
import { orderSkills, schedule, selectSkills } from "@/lib/roadmap";
import { DOMAIN_IDS, PHASES, type DomainId } from "@/lib/types";

export const dynamic = "force-dynamic";

const isDomain = (v: string): v is DomainId => (DOMAIN_IDS as readonly string[]).includes(v);

const TRACK_LABEL = { core: "", soc: "SOC specialization", pentest: "Pentest specialization", explore: "For undecided learners" } as const;

export function generateStaticParams() {
  return DOMAIN_IDS.map((domain) => ({ domain }));
}

export function generateMetadata({ params }: { params: { domain: string } }): Metadata {
  return isDomain(params.domain) ? { title: `${DOMAINS[params.domain].title} roadmap`, description: DOMAINS[params.domain].blurb } : {};
}

export default async function TrackPage({ params }: { params: { domain: string } }) {
  if (!isDomain(params.domain)) notFound();
  const id = params.domain;
  const info = DOMAINS[id];
  const [skills, session] = await Promise.all([getCatalogSkills(id), auth()]);
  const accessCtx = await getUserAccessContext(session?.user?.id);
  const trackAccess = evaluateAccess({
    isSignedIn: accessCtx.isSignedIn,
    entitlements: accessCtx.entitlements,
    activeDomains: accessCtx.activeDomains,
    domain: id,
  });
  const sample = schedule(orderSkills(selectSkills(skills, { domain: id, level: "beginner", track: "undecided", hoursPerWeek: 8 })), 8);

  return (
    <TrackVideoGate domain={id}>
    <div className="fade-up space-y-14">
      <section
        className="relative isolate overflow-hidden rounded-3xl p-8 text-white md:p-12"
        style={{ backgroundImage: `linear-gradient(135deg, ${info.from}, ${info.to})` }}
      >
        <div aria-hidden className="pointer-events-none absolute -end-10 -top-10 size-56 rounded-full bg-white/15 blur-2xl float" />
        <div aria-hidden className="pointer-events-none absolute -bottom-16 start-1/3 size-64 rounded-full bg-white/10 blur-3xl float" style={{ animationDelay: "-3s" }} />
        <div className="relative flex flex-col gap-6 md:flex-row md:items-center">
          <span className="float grid size-16 shrink-0 place-items-center rounded-2xl bg-white/20 backdrop-blur"><DomainIcon id={id} className="size-9" /></span>
          <div>
            <p className="text-sm font-semibold text-white/80">Learning track</p>
            <h1 className="text-3xl font-extrabold tracking-tight md:text-5xl">{info.title}</h1>
            <p className="mt-3 max-w-2xl text-white/90">{info.blurb}</p>
          </div>
        </div>
        <dl className="relative mt-8 grid grid-cols-3 gap-4 text-center md:max-w-lg">
          {([[skills.length, "", "", "skills"], [sample.totalHours, "h", "", "of guided learning"], [sample.totalWeeks, "", "~", "weeks at 8h/week"]] as const).map(([v, suffix, prefix, l]) => (
            <div key={l} className="rounded-xl bg-white/15 px-3 py-3 backdrop-blur">
              <dd className="text-2xl font-extrabold">{prefix}<CountUp value={v} suffix={suffix} /></dd>
              <dt className="text-xs text-white/80">{l}</dt>
            </div>
          ))}
        </dl>
        {trackAccess.reason === "track_limit" ? (
          <Link href="/pricing" className="group relative mt-8 inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-bold text-ink shadow-lg transition duration-200 hover:-translate-y-0.5 hover:shadow-xl active:scale-[.98]">
            <Icon name="lock" className="size-4 text-accent" /> Unlock this track (View Plans) <Icon name="arrow" className="size-4 transition group-hover:translate-x-1" />
          </Link>
        ) : (
          <Link href={`/onboarding?domain=${id}`} className="group relative mt-8 inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-bold text-ink shadow-lg transition duration-200 hover:-translate-y-0.5 hover:shadow-xl active:scale-[.98]">
            Start this track <Icon name="arrow" className="size-4 transition group-hover:translate-x-1" />
          </Link>
        )}
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        <Reveal className="h-full">
          <div className="card h-full p-6">
            <h2 className="font-extrabold">Who it is for</h2>
            <p className="mt-2 text-sm text-mute">{info.forWho}</p>
          </div>
        </Reveal>
        <Reveal delay={100} className="h-full">
          <div className="card h-full p-6">
            <h2 className="font-extrabold">Roles this prepares you for</h2>
            <ul className="mt-3 flex flex-wrap gap-2">
              {info.roles.map((r, i) => <li key={r} className="rise rounded-full bg-tint px-3 py-1 text-xs font-semibold" style={cssVars({ "--i": i + 4 })}>{r}</li>)}
            </ul>
          </div>
        </Reveal>
      </section>

      <section aria-labelledby="roadmap">
        <Reveal><h2 id="roadmap" className="text-2xl font-extrabold">The full roadmap</h2></Reveal>
        {!trackAccess.allowed && trackAccess.reason && (
          <div className="mt-4">
            <UpgradeGateCard reason={trackAccess.reason} trackTitle={info.title} compact />
          </div>
        )}
        <div className="mt-6 space-y-10">
          {PHASES.map((phase) => {
            const list = skills.filter((s) => s.phase === phase.id);
            if (list.length === 0) return null;
            const phaseAccess = evaluateAccess({
              isSignedIn: accessCtx.isSignedIn,
              entitlements: accessCtx.entitlements,
              activeDomains: accessCtx.activeDomains,
              domain: id,
              phase: phase.id,
            });
            const isPhaseLocked = trackAccess.allowed && !phaseAccess.allowed;
            return (
              <div key={phase.id}>
                <Reveal>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-lg font-extrabold">{phase.title}</h3>
                    {isPhaseLocked && (
                      <Link href="/pricing" className="inline-flex items-center gap-1 rounded-full border border-accent/35 bg-accent/10 px-2.5 py-0.5 text-[11px] font-bold text-accent hover:bg-accent/20">
                        <Icon name="lock" className="size-3" /> Plus / Pro
                      </Link>
                    )}
                  </div>
                  <p className="mb-4 text-sm text-mute">{phase.blurb}</p>
                </Reveal>
                {isPhaseLocked && phaseAccess.reason && (
                  <div className="mb-4">
                    <UpgradeGateCard reason={phaseAccess.reason} trackTitle={info.title} compact />
                  </div>
                )}
                <ul className="grid gap-4 md:grid-cols-2">
                  {list.map((s, i) => (
                    <Reveal as="li" key={s.id} delay={(i % 2) * 80}>
                      <Link href={`/skills/${s.id}`} className="card block h-full p-5 transition duration-200 hover:-translate-y-0.5 hover:border-accent hover:shadow-md">
                        <div className="flex items-start justify-between gap-3">
                          <h4 className="font-bold">{s.title}</h4>
                          <span className="flex shrink-0 items-center gap-1 text-xs font-semibold text-mute"><Icon name="clock" className="size-3.5" />{s.hours}h</span>
                        </div>
                        {TRACK_LABEL[s.track] && <p className="mt-1 text-xs font-bold text-accent">{TRACK_LABEL[s.track]}</p>}
                        <p className="mt-2 text-sm text-mute">{s.summary}</p>
                        {s.topics && (
                          <ul className="mt-3 flex flex-wrap gap-1.5">
                            {s.topics.slice(0, 4).map((t) => <li key={t} className="rounded-md bg-tint px-2 py-1 text-xs">{t}</li>)}
                          </ul>
                        )}
                        <p className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-mute">
                          {(!trackAccess.allowed || isPhaseLocked) && <Icon name="lock" className="size-3.5 text-accent" />}
                          {s.resources.length} resources
                          {!trackAccess.allowed || isPhaseLocked
                            ? trackAccess.reason === "auth_required"
                              ? " · Sign in to unlock"
                              : " · Plus / Pro"
                            : ""}
                        </p>
                      </Link>
                    </Reveal>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </section>
    </div>
    </TrackVideoGate>
  );
}
