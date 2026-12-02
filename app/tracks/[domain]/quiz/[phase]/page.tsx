import { notFound } from "next/navigation";
import { auth } from "@/auth";
import { QuizRunner } from "@/components/QuizRunner";
import { UpgradeGateCard } from "@/components/UpgradeGateCard";
import { DOMAINS } from "@/lib/config";
import { getPhaseQuiz } from "@/lib/content/quizzes";
import { evaluateAccess, getUserAccessContext } from "@/lib/pricing";
import { DOMAIN_IDS, PHASES } from "@/lib/types";
import type { DomainId, PhaseId } from "@/lib/types";

export const dynamic = "force-dynamic";

export function generateStaticParams() {
  return DOMAIN_IDS.flatMap((domain) => PHASES.map((phase) => ({ domain, phase: phase.id })));
}

export default async function QuizPage({ params }: { params: { domain: string; phase: string } }) {
  if (!DOMAIN_IDS.includes(params.domain as DomainId) || !PHASES.some((item) => item.id === params.phase)) notFound();
  const domain = params.domain as DomainId;
  const phase = params.phase as PhaseId;
  const session = await auth();
  const accessCtx = await getUserAccessContext(session?.user?.id);
  const access = evaluateAccess({
    isSignedIn: accessCtx.isSignedIn,
    entitlements: accessCtx.entitlements,
    activeDomains: accessCtx.activeDomains,
    domain,
    phase,
  });

  if (!access.allowed) {
    return (
      <div className="mx-auto max-w-2xl py-6">
        <UpgradeGateCard reason={access.reason ?? "track_limit"} trackTitle={DOMAINS[domain].title} />
      </div>
    );
  }

  return <QuizRunner domain={domain} phase={phase} questions={getPhaseQuiz(domain, phase)} />;
}
