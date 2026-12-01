import { notFound } from "next/navigation";
import { QuizRunner } from "@/components/QuizRunner";
import { getPhaseQuiz } from "@/lib/content/quizzes";
import { DOMAIN_IDS, PHASES } from "@/lib/types";
import type { DomainId, PhaseId } from "@/lib/types";

export function generateStaticParams() {
  return DOMAIN_IDS.flatMap((domain) => PHASES.map((phase) => ({ domain, phase: phase.id })));
}

export default function QuizPage({ params }: { params: { domain: string; phase: string } }) {
  if (!DOMAIN_IDS.includes(params.domain as DomainId) || !PHASES.some((item) => item.id === params.phase)) notFound();
  const domain = params.domain as DomainId;
  const phase = params.phase as PhaseId;
  return <QuizRunner domain={domain} phase={phase} questions={getPhaseQuiz(domain, phase)} />;
}
