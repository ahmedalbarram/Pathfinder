import { json } from "@/lib/api";
import { getCatalogSkills } from "@/lib/content/catalog";
import { DOMAIN_IDS } from "@/lib/types";

export const runtime = "nodejs";
export const revalidate = 60;

export async function GET(request: Request) {
  const requested = new URL(request.url).searchParams.get("domain") ?? undefined;
  const domain = requested && (DOMAIN_IDS as readonly string[]).includes(requested) ? requested as Parameters<typeof getCatalogSkills>[0] : undefined;
  const res = json({ skills: await getCatalogSkills(domain) });
  res.headers.set("Cache-Control", "public, max-age=60, stale-while-revalidate=300");
  return res;
}
