import { json } from "@/lib/api";
import { getCatalogSkills } from "@/lib/content/catalog";
import { prisma } from "@/lib/db";

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const domain = params.get("domain") ?? "";
  const skillId = params.get("skillId") ?? "";
  const url = params.get("url") ?? "";
  const skill = (await getCatalogSkills()).find((item) => item.domain === domain && item.id === skillId && item.resources.some((resource) => resource.url === url));
  if (!skill) return json({ message: "Resource not found." }, 404);
  const [reports, review] = await Promise.all([
    prisma.resourceReport.findMany({ where: { domain, skillId, resourceUrl: url }, orderBy: { createdAt: "desc" }, take: 30, select: { status: true, replacementUrl: true, nextReviewAt: true, updatedAt: true } }),
    prisma.resourceReview.findUnique({ where: { domain_skillId_resourceUrl: { domain, skillId, resourceUrl: url } }, select: { status: true, replacementUrl: true, notes: true, lastVerifiedAt: true, nextReviewAt: true } }),
  ]);
  const openReports = reports.filter((report) => report.status === "open");
  const active = openReports.length > 0;
  const replacement = review?.replacementUrl ?? reports.find((report) => report.status === "reviewed" && report.replacementUrl)?.replacementUrl ?? null;
  const reviewed = reports.find((report) => report.status === "reviewed");
  const now = new Date();
  const due = Boolean((review?.nextReviewAt ?? reviewed?.nextReviewAt) && (review?.nextReviewAt ?? reviewed?.nextReviewAt)! <= now);
  const status = active ? "reported" : review?.status === "broken" || review?.status === "needs_update" ? review.status : due ? "due" : review?.lastVerifiedAt || reviewed ? "reviewed" : "unreviewed";
  return json({ status, replacementUrl: replacement, lastCheckedAt: review?.lastVerifiedAt ?? reviewed?.updatedAt ?? null, nextReviewAt: review?.nextReviewAt ?? reviewed?.nextReviewAt ?? null, reviewNotes: review?.notes ?? null, openReportCount: openReports.length });
}
