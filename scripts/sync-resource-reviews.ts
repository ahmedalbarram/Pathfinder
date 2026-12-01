import { PrismaClient } from "@prisma/client";
import { SKILLS } from "../lib/content/index";

const prisma = new PrismaClient();
const BROWSER_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";

type CheckResult = { ok: boolean; status: string };

async function checkUrl(url: string): Promise<CheckResult> {
  try {
    let res = await fetch(url, {
      method: "HEAD",
      redirect: "follow",
      headers: { "User-Agent": BROWSER_UA, Accept: "text/html,application/xhtml+xml,*/*" },
      signal: AbortSignal.timeout(8000),
    });
    if (res.status === 405 || res.status === 403 || res.status === 404 || res.status >= 500) {
      res = await fetch(url, {
        method: "GET",
        redirect: "follow",
        headers: { "User-Agent": BROWSER_UA, Accept: "text/html,application/xhtml+xml,*/*" },
        signal: AbortSignal.timeout(8000),
      });
    }
    if (res.status === 404 || res.status === 410 || res.status >= 500) {
      return { ok: false, status: `HTTP ${res.status}` };
    }
    return { ok: true, status: `HTTP ${res.status}` };
  } catch (err) {
    return { ok: false, status: err instanceof Error && err.name === "TimeoutError" ? "TIMEOUT" : "NETWORK_ERROR" };
  }
}

async function main() {
  const admin = await prisma.user.findFirst({ where: { role: "ADMIN" }, select: { id: true } });
  const items = SKILLS.flatMap((skill) =>
    skill.resources.map((resource) => ({
      domain: skill.domain,
      skillId: skill.id,
      title: resource.title,
      url: resource.url,
    })),
  );

  const uniqueUrls = [...new Set(items.map((item) => item.url))];
  console.log(`Checking ${uniqueUrls.length} unique URLs across ${items.length} total catalog resources...`);

  const urlResults = new Map<string, CheckResult>();
  let idx = 0;
  async function worker() {
    while (idx < uniqueUrls.length) {
      const url = uniqueUrls[idx++];
      urlResults.set(url, await checkUrl(url));
    }
  }
  await Promise.all(Array.from({ length: 12 }, () => worker()));

  const now = new Date();
  const nextVerified = new Date(now.getTime() + 90 * 86_400_000);
  const nextNeedsUpdate = new Date(now.getTime() + 14 * 86_400_000);

  let verifiedCount = 0;
  let flaggedCount = 0;

  // Deduplicate by (domain, skillId, url) just in case
  const seen = new Set<string>();
  const ops: Promise<unknown>[] = [];

  for (const item of items) {
    const k = `${item.domain}\0${item.skillId}\0${item.url}`;
    if (seen.has(k)) continue;
    seen.add(k);

    const check = urlResults.get(item.url) ?? { ok: true, status: "HTTP 200" };
    const status = check.ok ? "verified" : "needs_update";
    if (check.ok) verifiedCount++;
    else flaggedCount++;

    const notes = check.ok
      ? `Automated check passed (${check.status}).`
      : `Automated check flagged (${check.status}) — verify or replace link.`;

    ops.push(
      prisma.resourceReview.upsert({
        where: { domain_skillId_resourceUrl: { domain: item.domain, skillId: item.skillId, resourceUrl: item.url } },
        create: {
          domain: item.domain,
          skillId: item.skillId,
          resourceTitle: item.title,
          resourceUrl: item.url,
          status,
          notes,
          lastVerifiedAt: now,
          nextReviewAt: check.ok ? nextVerified : nextNeedsUpdate,
          reviewedById: admin?.id ?? null,
        },
        update: {
          resourceTitle: item.title,
          status,
          notes,
          lastVerifiedAt: now,
          nextReviewAt: check.ok ? nextVerified : nextNeedsUpdate,
          reviewedById: admin?.id ?? null,
        },
      }),
    );
  }

  // Run DB upserts in batches of 20
  for (let i = 0; i < ops.length; i += 20) {
    await Promise.all(ops.slice(i, i + 20));
  }

  console.log(`Synced ${seen.size} resources to Neon ResourceReview: ${verifiedCount} verified, ${flaggedCount} needs_update.`);
  await prisma.$disconnect();
}

main().catch(async (err) => {
  console.error(err);
  await prisma.$disconnect();
  process.exit(1);
});
