import { z } from "zod";
import { getAdminSession } from "@/lib/admin";
import { firstIssue, json, readJson } from "@/lib/api";
import { getCatalogSkills } from "@/lib/content/catalog";
import { prisma } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const updateSchema = z.object({
  domain: z.string().max(40),
  skillId: z.string().max(80),
  title: z.string().trim().min(1).max(180),
  url: z.string().url().max(1000).refine((value) => /^https?:\/\//i.test(value)),
  status: z.enum(["verified", "needs_update", "broken"]),
  replacementUrl: z.union([z.string().url().max(1000).refine((value) => /^https?:\/\//i.test(value)), z.literal("")]).optional(),
  nextReviewAt: z.union([z.string().date(), z.literal("")]).optional(),
  notes: z.string().trim().max(1200).optional(),
});

const key = (domain: string, skillId: string, url: string) => `${domain}\u0000${skillId}\u0000${url}`;

export async function GET() {
  if (!await getAdminSession()) return json({ message: "Admin access required." }, 403);
  const now = new Date();
  const [reviews, reports] = await Promise.all([
    prisma.resourceReview.findMany(),
    prisma.resourceReport.groupBy({ by: ["domain", "skillId", "resourceUrl"], where: { status: "open" }, _count: { _all: true } }),
  ]);
  const reviewMap = new Map(reviews.map((review) => [key(review.domain, review.skillId, review.resourceUrl), review]));
  const reportMap = new Map(reports.map((report) => [key(report.domain, report.skillId, report.resourceUrl), report._count._all]));
  const resources = (await getCatalogSkills()).flatMap((skill) => skill.resources.map((resource) => {
    const review = reviewMap.get(key(skill.domain, skill.id, resource.url));
    const due = Boolean(review?.nextReviewAt && review.nextReviewAt <= now);
    return {
      domain: skill.domain, skillId: skill.id, skillTitle: skill.title,
      title: resource.title, url: resource.url,
      status: due && review?.status === "verified" ? "due" : review?.status ?? "unreviewed",
      replacementUrl: review?.replacementUrl ?? null,
      notes: review?.notes ?? null,
      lastVerifiedAt: review?.lastVerifiedAt?.toISOString() ?? null,
      nextReviewAt: review?.nextReviewAt?.toISOString() ?? null,
      reportCount: reportMap.get(key(skill.domain, skill.id, resource.url)) ?? 0,
    };
  })).sort((a, b) => {
    const priority = (status: string, reportCount: number) => reportCount ? 0 : status === "unreviewed" ? 1 : status === "due" ? 2 : status === "broken" || status === "needs_update" ? 3 : 4;
    return priority(a.status, a.reportCount) - priority(b.status, b.reportCount) || a.title.localeCompare(b.title);
  });
  return json({ resources });
}

export async function PUT(request: Request) {
  const admin = await getAdminSession();
  if (!admin?.user?.id) return json({ message: "Admin access required." }, 403);
  const parsed = updateSchema.safeParse(await readJson(request));
  if (!parsed.success) return json(firstIssue(parsed.error), 400);
  const { domain, skillId, title, url, status, replacementUrl, nextReviewAt, notes } = parsed.data;
  const skill = (await getCatalogSkills()).find((item) => item.id === skillId && item.domain === domain);
  if (!skill || !skill.resources.some((resource) => resource.url === url && resource.title === title)) return json({ message: "This resource is not in the catalog." }, 400);
  const now = new Date();
  const defaultDays = status === "verified" ? 90 : 30;
  const nextDate = nextReviewAt ? new Date(`${nextReviewAt}T00:00:00.000Z`) : new Date(now.getTime() + defaultDays * 86_400_000);
  const review = await prisma.resourceReview.upsert({
    where: { domain_skillId_resourceUrl: { domain, skillId, resourceUrl: url } },
    create: { domain, skillId, resourceTitle: title, resourceUrl: url, status, replacementUrl: replacementUrl || null, notes: notes || null, lastVerifiedAt: now, nextReviewAt: nextDate, reviewedById: admin.user.id },
    update: { resourceTitle: title, status, replacementUrl: replacementUrl || null, notes: notes || null, lastVerifiedAt: now, nextReviewAt: nextDate, reviewedById: admin.user.id },
  });
  return json({ ok: true, review: { status: review.status, replacementUrl: review.replacementUrl, notes: review.notes, lastVerifiedAt: review.lastVerifiedAt?.toISOString() ?? null, nextReviewAt: review.nextReviewAt?.toISOString() ?? null } });
}
