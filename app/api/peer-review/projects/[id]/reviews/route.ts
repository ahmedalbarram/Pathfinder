import { auth } from "@/auth";
import { json } from "@/lib/api";
import { prisma } from "@/lib/db";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { z } from "zod";

const commentSchema = z.string().trim().min(25).max(500).refine((value) => value.split(/\s+/).filter((word) => word.length > 2).length >= 4);
const feedbackSchema = z.object({ ratings: z.array(z.number().int().min(1).max(5)).min(1).max(12), strength: commentSchema, evidence: commentSchema, improvement: commentSchema });
const contactPattern = /(?:https?:\/\/|www\.)|[\w.+-]+@[\w.-]+\.[a-z]{2,}|\+?\d[\d\s().-]{7,}\d/i;

export async function POST(request: Request, context: { params: { id: string } }) {
  const session = await auth();
  if (!session?.user?.id || session.user.isAdmin) return json({ message: "Learner sign-in required." }, 401);
  const userId = session.user.id;
  if (!(await rateLimit(`peer-review:${userId}:${clientIp(request)}`, 10, 60 * 60 * 1000))) return json({ message: "You have submitted several reviews recently. Try again later." }, 429);
  let body: unknown;
  try { body = await request.json(); } catch { return json({ message: "Invalid review." }, 400); }
  const parsed = feedbackSchema.safeParse(body);
  if (!parsed.success) return json({ message: "Rate every criterion and give a concrete strength, project evidence, and actionable next step (at least 25 characters each)." }, 400);
  const comments = [parsed.data.strength, parsed.data.evidence, parsed.data.improvement];
  const normalizedComments = comments.map((value) => value.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim());
  if (new Set(normalizedComments).size !== normalizedComments.length) return json({ message: "Each feedback field needs a different, specific observation." }, 400);
  if (comments.some((comment) => contactPattern.test(comment))) return json({ message: "For everyone's privacy, keep contact details, phone numbers and outside links out of review comments." }, 400);
  const project = await prisma.peerProject.findUnique({ where: { id: context.params.id }, include: { reviews: { where: { hidden: false, flags: { none: { status: "open" } } }, select: { id: true } } } });
  if (!project || project.status !== "open") return json({ message: "This project is no longer accepting reviews." }, 404);
  if (project.ownerId === userId) return json({ message: "You cannot review your own project." }, 403);
  if (project.reviews.length >= 2) return json({ message: "This project already has two accepted reviews." }, 409);
  const rubric = JSON.parse(project.rubric) as string[];
  if (parsed.data.ratings.length !== rubric.length) return json({ message: "Submit one score for every project criterion." }, 400);
  const feedback = `What works well:\n${parsed.data.strength}\n\nEvidence from the project:\n${parsed.data.evidence}\n\nSuggested next step:\n${parsed.data.improvement}`;
  try {
    await prisma.peerProjectReview.create({ data: { projectId: project.id, reviewerId: userId, ratings: JSON.stringify(parsed.data.ratings), feedback } });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") return json({ message: "You have already reviewed this project." }, 409);
    throw error;
  }
  return json({ ok: true }, 201);
}
