import type { Metadata } from "next";
import { auth } from "@/auth";
import { OnboardingForm } from "@/components/OnboardingForm";
import { UpgradeGateCard } from "@/components/UpgradeGateCard";
import { DOMAINS } from "@/lib/config";
import { evaluateAccess, getUserAccessContext } from "@/lib/pricing";
import { DOMAIN_IDS, type DomainId } from "@/lib/types";

export const metadata: Metadata = { title: "Build your path" };
export const dynamic = "force-dynamic";

export default async function OnboardingPage({ searchParams }: { searchParams: { domain?: string } }) {
  const initial = DOMAIN_IDS.find((d) => d === searchParams.domain) as DomainId | undefined;
  const session = await auth();
  let lockedDomains: DomainId[] = [];
  if (session?.user?.id) {
    const accessCtx = await getUserAccessContext(session.user.id);
    lockedDomains = DOMAIN_IDS.filter(
      (d) =>
        !evaluateAccess({
          isSignedIn: accessCtx.isSignedIn,
          entitlements: accessCtx.entitlements,
          activeDomains: accessCtx.activeDomains,
          domain: d,
        }).allowed,
    );
    if (initial && lockedDomains.includes(initial)) {
      return (
        <div className="mx-auto max-w-2xl py-6">
          <UpgradeGateCard reason="track_limit" trackTitle={DOMAINS[initial].title} />
        </div>
      );
    }
  }
  return <OnboardingForm initialDomain={initial ?? "cybersecurity"} domainChosen={Boolean(initial)} lockedDomains={lockedDomains} />;
}
