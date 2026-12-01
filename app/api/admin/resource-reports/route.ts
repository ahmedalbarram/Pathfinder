import { getAdminSession } from "@/lib/admin";
import { json } from "@/lib/api";
import { prisma } from "@/lib/db";

export async function GET() {
  if (!await getAdminSession()) return json({ message: "Admin access required." }, 403);
  const reports = await prisma.resourceReport.findMany({
    orderBy: [{ status: "asc" }, { createdAt: "desc" }], take: 100,
    select: { id: true, domain: true, skillId: true, resourceTitle: true, resourceUrl: true, reason: true, details: true, replacementUrl: true, nextReviewAt: true, status: true, createdAt: true, updatedAt: true, user: { select: { name: true, email: true } } },
  });
  return json({ reports });
}
