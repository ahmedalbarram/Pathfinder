import type { Metadata } from "next";
import { PricingHub } from "@/components/PricingHub";
import { getEffectivePricing } from "@/lib/pricing";

export const metadata: Metadata = {
  title: "Pricing & Plans",
  description: "Choose a Pathfinder plan or unlock individual career tracks with Vodafone Cash or InstaPay.",
};

export const revalidate = 30;

export default async function PricingPage() {
  const pricing = await getEffectivePricing();
  return <PricingHub initialPricing={pricing} />;
}
