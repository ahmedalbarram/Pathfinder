import { z } from "zod";
import { auth } from "@/auth";
import { firstIssue, json, readJson } from "@/lib/api";
import { prisma } from "@/lib/db";
import { clientIp, rateLimit } from "@/lib/rate-limit";

const schema = z.object({ reviewId: z.string().min(1).max(40), reason: z.enum(["low_quality", "irrelevant", "personal_info", "harassment", "spam", "other"]), details: z.string().trim().max(500).optional() });

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id || session.user.isAdmin) return json({ message: "Learner sign-in required." }, 401);
  if (!(await rateLimit(`peer-review-report:${session.user.id}:${clientIp(request)}`, 8, 60 * 60 * 1000))) return json({ message: "Try again later." }, 429);
  const parsed = schema.safeParse(await readJson(request));
  if (!parsed.success) return firstIssue(parsed.error) ? json(firstIssue(parsed.error), 400) : json({ message: "Invalid report." }, 400);
  const review = await prisma.peerProjectReview.findUnique({ where: { id: parsed.data.reviewId }, include: { project: { select: { ownerId: true } } } });
  if (!review || review.project.ownerId !== session.user.id) return json({ message: "Review not found." }, 404);
  try {
    await prisma.peerReviewFlag.create({ data: { reviewId: review.id, reporterId: session.user.id, reason: parsed.data.reason, details: parsed.data.details || null } });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") return json({ message: "This review has already been reported." }, 409);
    throw error;
  }
  return json({ ok: true }, 201);
}
