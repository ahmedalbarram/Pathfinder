import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { auth } from "@/auth";
import { CompletionPanel } from "@/components/CompletionPanel";
import { SkillLearningTools } from "@/components/SkillLearningTools";
import { UpgradeGateCard } from "@/components/UpgradeGateCard";
import { WorkSimulation } from "@/components/WorkSimulation";
import { PracticeLab } from "@/components/PracticeLab";
import { DomainBadge } from "@/components/DomainIcon";
import { Icon } from "@/components/icons";
import { Reveal } from "@/components/motion/Reveal";
import { ResourceCard } from "@/components/ResourceCard";
import { DOMAINS } from "@/lib/config";
import { SKILLS } from "@/lib/content";
import { getCatalogSkill, getCatalogSkills } from "@/lib/content/catalog";
import { evaluateAccess, getUserAccessContext } from "@/lib/pricing";
import { PHASES } from "@/lib/types";

export const dynamic = "force-dynamic";

export function generateStaticParams() {
  return SKILLS.map((s) => ({ id: s.id }));
}

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  const skill = await getCatalogSkill(params.id);
  return { title: skill?.title ?? "Skill", description: skill?.summary };
}

export default async function SkillPage({ params }: { params: { id: string } }) {
  const skill = await getCatalogSkill(params.id);
  if (!skill) notFound();
  const [allSkills, session] = await Promise.all([getCatalogSkills(), auth()]);
  const accessCtx = await getUserAccessContext(session?.user?.id);
  const access = evaluateAccess({
    isSignedIn: accessCtx.isSignedIn,
    entitlements: accessCtx.entitlements,
    activeDomains: accessCtx.activeDomains,
    domain: skill.domain,
    phase: skill.phase,
  });
  const prereqs = skill.prerequisites.map((id) => allSkills.find((item) => item.id === id)).filter((s) => s !== undefined);
  const unlocks = allSkills.filter((s) => s.prerequisites.includes(skill.id));
  const domain = DOMAINS[skill.domain];
  const phase = PHASES.find((p) => p.id === skill.phase);

  return (
    <article className="fade-up mx-auto max-w-3xl space-y-10">
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm font-semibold text-mute">
        <Link href="/dashboard" className="hover:text-accent">My paths</Link>
        <span aria-hidden>/</span>
        <Link href={`/tracks/${skill.domain}`} className="hover:text-accent">{domain.title}</Link>
      </nav>

      <header className="flex items-start gap-4">
        <DomainBadge id={skill.domain} />
        <div>
          <p className="text-xs font-bold uppercase tracking-wide text-accent">{phase?.title}</p>
          <h1 className="text-3xl font-extrabold tracking-tight">{skill.title}</h1>
          <p className="mt-2 text-mute">{skill.summary}</p>
          <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-tint px-3 py-1 text-xs font-semibold">
            <Icon name="clock" className="size-3.5" /> About {skill.hours} hours
          </p>
        </div>
      </header>

      {skill.outcome && (
        <Reveal as="section" className="card border-accent/30 bg-tint p-5">
          <h2 className="flex items-center gap-2 font-bold"><Icon name="flag" className="size-4 text-accent" /> After this skill you can</h2>
          <p className="mt-2">{skill.outcome}</p>
        </Reveal>
      )}

      {skill.topics && skill.topics.length > 0 && (
        <Reveal as="section" aria-labelledby="topics">
          <h2 id="topics" className="text-xl font-extrabold">What you will cover</h2>
          <ol className="mt-4 grid gap-3 sm:grid-cols-2">
            {skill.topics.map((t, i) => (
              <Reveal as="li" key={t} delay={(i % 2) * 70}>
                <div className="card flex h-full items-center gap-3 px-4 py-3 text-sm font-semibold transition duration-200 hover:-translate-y-0.5 hover:border-accent">
                  <span className="grid size-7 shrink-0 place-items-center rounded-full bg-brand text-xs font-bold text-on-brand">{i + 1}</span>
                  {t}
                </div>
              </Reveal>
            ))}
          </ol>
        </Reveal>
      )}

      {access.allowed && <Reveal><PracticeLab skill={skill} /></Reveal>}

      {access.allowed && <Reveal><WorkSimulation skill={skill} /></Reveal>}

      {prereqs.length > 0 && (
        <Reveal as="section" aria-labelledby="before">
          <h2 id="before" className="text-xl font-extrabold">Before you start</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {prereqs.map((p) => (
              <li key={p.id}><Link href={`/skills/${p.id}`} className="card inline-block px-3 py-1.5 text-sm font-semibold hover:border-accent">{p.title}</Link></li>
            ))}
          </ul>
        </Reveal>
      )}

      <Reveal as="section" aria-labelledby="resources">
        <h2 id="resources" className="text-xl font-extrabold">Resources</h2>
        {access.allowed ? (
          <ul className="mt-4 space-y-3">
            {skill.resources.map((res, i) => <ResourceCard key={res.url + res.title} resource={res} domain={skill.domain} skillId={skill.id} delay={i * 70} />)}
          </ul>
        ) : (
          <div className="mt-4">
            <UpgradeGateCard reason={access.reason ?? "track_limit"} trackTitle={domain.title} />
          </div>
        )}
      </Reveal>

      {access.allowed && (
        <Reveal as="section" aria-labelledby="progress">
          <h2 id="progress" className="mb-3 text-xl font-extrabold">Your progress</h2>
          <CompletionPanel skill={skill} />
        </Reveal>
      )}

      {unlocks.length > 0 && (
        <Reveal as="section" aria-labelledby="next">
          <h2 id="next" className="text-xl font-extrabold">This unlocks</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {unlocks.map((u) => (
              <li key={u.id}><Link href={`/skills/${u.id}`} className="card inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-semibold hover:border-accent">{u.title} <Icon name="arrow" className="size-3.5 text-accent" /></Link></li>
            ))}
          </ul>
        </Reveal>
      )}

      {access.allowed && <SkillLearningTools skillId={skill.id} />}
    </article>
  );
}
