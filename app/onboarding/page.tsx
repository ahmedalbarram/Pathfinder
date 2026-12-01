import type { Metadata } from "next";
import { OnboardingForm } from "@/components/OnboardingForm";
import { DOMAIN_IDS, type DomainId } from "@/lib/types";

export const metadata: Metadata = { title: "Build your path" };

export default function OnboardingPage({ searchParams }: { searchParams: { domain?: string } }) {
  const initial = DOMAIN_IDS.find((d) => d === searchParams.domain) as DomainId | undefined;
  return <OnboardingForm initialDomain={initial ?? "cybersecurity"} domainChosen={Boolean(initial)} />;
}
