import { json } from "@/lib/api";
import { getEffectivePricing } from "@/lib/pricing";

export const runtime = "nodejs";
export const revalidate = 30;

export async function GET() {
  return json({ pricing: await getEffectivePricing() });
}
