import { getAdminSession } from "@/lib/admin";
import { json } from "@/lib/api";
import { prisma } from "@/lib/db";

export async function PATCH(request: Request, context: { params: { id: string } }) {
  if (!await getAdminSession()) return json({ message: "Admin access required." }, 403);
  let body: unknown;
  try { body = await request.json(); } catch { return json({ message: "Invalid request." }, 400); }
  if (!body || typeof body !== "object") return json({ message: "Invalid request." }, 400);
  const { status, hideReview } = body as { status?: unknown; hideReview?: unknown };
  if (status !== "reviewed" && status !== "dismissed") return json({ message: "Choose a valid report status." }, 400);
  const report = await prisma.peerReviewFlag.findUnique({ where: { id: context.params.id }, select: { id: true, reviewId: true } });
  if (!report) return json({ message: "Report not found." }, 404);
  await prisma.$transaction(async (tx) => {
    await tx.peerReviewFlag.update({ where: { id: report.id }, data: { status } });
    if (hideReview === true) await tx.peerProjectReview.update({ where: { id: report.reviewId }, data: { hidden: true } });
  });
  return json({ ok: true });
}
