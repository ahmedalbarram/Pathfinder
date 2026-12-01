import { getAdminSession } from "@/lib/admin";
import { json } from "@/lib/api";
import { prisma } from "@/lib/db";

export async function GET() {
  if (!await getAdminSession()) return json({ message: "Admin access required." }, 403);
  const reports = await prisma.peerReviewFlag.findMany({
    orderBy: [{ status: "asc" }, { createdAt: "desc" }], take: 100,
    include: { reporter: { select: { name: true, email: true } }, review: { include: { project: { select: { projectTitle: true, domain: true, skillId: true, owner: { select: { name: true, email: true } } } }, reviewer: { select: { name: true, email: true } } } } },
  });
  return json({ reports });
}
