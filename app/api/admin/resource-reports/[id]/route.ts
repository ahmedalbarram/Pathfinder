import { z } from "zod";
import { getAdminSession } from "@/lib/admin";
import { firstIssue, json, readJson } from "@/lib/api";
import { prisma } from "@/lib/db";

const statusSchema = z.object({
  status: z.enum(["open", "reviewed", "dismissed"]).optional(),
  replacementUrl: z.union([z.string().url().max(1000).refine((value) => /^https?:\/\//i.test(value)), z.literal("")]).optional(),
  nextReviewAt: z.union([z.string().date(), z.literal("")]).optional(),
}).refine((body) => body.status || body.replacementUrl !== undefined || body.nextReviewAt !== undefined);

export async function PATCH(request: Request, context: { params: { id: string } }) {
  const admin = await getAdminSession();
  if (!admin?.user?.id) return json({ message: "Admin access required." }, 403);
  const parsed = statusSchema.safeParse(await readJson(request));
  if (!parsed.success) return json(firstIssue(parsed.error), 400);
  const existing = await prisma.resourceReport.findUnique({ where: { id: context.params.id } });
  if (!existing) return json({ message: "Report not found." }, 404);
  await prisma.resourceReport.update({ where: { id: context.params.id }, data: {
    ...(parsed.data.status ? { status: parsed.data.status } : {}),
    ...(parsed.data.replacementUrl !== undefined ? { replacementUrl: parsed.data.replacementUrl || null } : {}),
    ...(parsed.data.nextReviewAt !== undefined ? { nextReviewAt: parsed.data.nextReviewAt ? new Date(`${parsed.data.nextReviewAt}T00:00:00.000Z`) : null } : {}),
  } });
  if (parsed.data.status === "reviewed") {
    const replacementUrl = parsed.data.replacementUrl !== undefined ? parsed.data.replacementUrl || null : existing.replacementUrl;
    const status = replacementUrl ? "needs_update" : "verified";
    const now = new Date();
    const nextReviewAt = parsed.data.nextReviewAt
      ? new Date(`${parsed.data.nextReviewAt}T00:00:00.000Z`)
      : existing.nextReviewAt ?? new Date(now.getTime() + (status === "verified" ? 90 : 30) * 86_400_000);
    await prisma.resourceReview.upsert({
      where: { domain_skillId_resourceUrl: { domain: existing.domain, skillId: existing.skillId, resourceUrl: existing.resourceUrl } },
      create: { domain: existing.domain, skillId: existing.skillId, resourceTitle: existing.resourceTitle, resourceUrl: existing.resourceUrl, status, replacementUrl, notes: existing.details, lastVerifiedAt: now, nextReviewAt, reviewedById: admin.user.id },
      update: { resourceTitle: existing.resourceTitle, status, replacementUrl, notes: existing.details, lastVerifiedAt: now, nextReviewAt, reviewedById: admin.user.id },
    });
  }
  return json({ ok: true });
}
