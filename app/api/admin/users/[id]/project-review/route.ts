import { z } from "zod";
import { getAdminSession } from "@/lib/admin";
import { firstIssue, json, readJson } from "@/lib/api";
import { prisma } from "@/lib/db";

const reviewSchema = z.object({ skillId: z.string().min(1).max(80), feedback: z.string().trim().min(20).max(3000) });

export async function POST(request: Request, context: { params: { id: string } }) {
  if (!await getAdminSession()) return json({ message: "Admin access required." }, 403);
  const parsed = reviewSchema.safeParse(await readJson(request));
  if (!parsed.success) return json(firstIssue(parsed.error), 400);
  const user = await prisma.user.findUnique({ where: { id: context.params.id }, select: { role: true } });
  if (!user || user.role !== "USER") return json({ message: "Learner account not found." }, 404);
  const row = await prisma.userData.findUnique({ where: { userId: context.params.id }, select: { json: true } });
  if (!row) return json({ message: "No learning record exists for this learner." }, 404);

  let progress: Record<string, any>;
  try { progress = JSON.parse(row.json); } catch { return json({ message: "The learner progress record could not be read." }, 409); }
  const { skillId, feedback } = parsed.data;
  let updated = false;
  const addFeedback = (path: Record<string, any> | null | undefined) => {
    if (!path) return;
    const completion = path?.completed?.[skillId];
    if (!completion?.humanReviewRequested) return;
    path.completed[skillId] = { ...completion, humanReview: feedback, humanReviewAt: Date.now() };
    updated = true;
  };
  addFeedback(progress);
  if (progress.paths && typeof progress.paths === "object") Object.values(progress.paths).forEach((path) => addFeedback(path as Record<string, any>));
  if (!updated) return json({ message: "This project has no open human review request." }, 409);
  await prisma.userData.update({ where: { userId: context.params.id }, data: { json: JSON.stringify(progress) } });
  return json({ ok: true });
}
