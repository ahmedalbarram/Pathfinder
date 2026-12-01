import { auth } from "@/auth";
import { json } from "@/lib/api";
import { SKILLS } from "@/lib/content";
import { prisma } from "@/lib/db";
import { getUserEntitlements } from "@/lib/pricing";

const REQUIRED_REVIEWS = 2;
const validReviewFilter = { hidden: false, flags: { none: { status: "open" } } };

function readCompletion(data: unknown, skillId: string) {
  if (!data || typeof data !== "object") return null;
  const progress = data as Record<string, any>;
  const direct = progress.completed?.[skillId];
  if (direct) return direct;
  if (progress.paths && typeof progress.paths === "object") {
    for (const path of Object.values(progress.paths) as Record<string, any>[]) {
      if (path?.completed?.[skillId]) return path.completed[skillId];
    }
  }
  return null;
}

export async function GET() {
  const session = await auth();
  if (!session?.user?.id || session.user.isAdmin) return json({ message: "Learner sign-in required." }, 401);
  const entitlements = await getUserEntitlements(session.user.id);
  if (!entitlements.canUsePeerReview) {
    return json({ message: "Peer Review submissions are included in Pro and Career Plus plans. Visit /pricing to upgrade." }, 403);
  }
  const userId = session.user.id;
  const reviewCredits = await prisma.peerProjectReview.count({ where: { reviewerId: userId, ...validReviewFilter } });
  const [candidates, submissions] = await Promise.all([
    prisma.peerProject.findMany({
      where: { status: "open", ownerId: { not: userId } }, orderBy: { createdAt: "asc" }, take: 80,
      include: { reviews: { where: validReviewFilter, select: { reviewerId: true } } },
    }),
    prisma.peerProject.findMany({
      where: { ownerId: userId }, orderBy: { createdAt: "desc" }, take: 30,
      include: { reviews: { where: { hidden: false }, select: { id: true, ratings: true, feedback: true, createdAt: true, flags: { where: { status: "open" }, select: { id: true } } } } },
    }),
  ]);
  const alreadyReviewed = new Set((await prisma.peerProjectReview.findMany({ where: { reviewerId: userId }, select: { projectId: true } })).map((review) => review.projectId));
  const projects = candidates.filter((project) => project.reviews.length < REQUIRED_REVIEWS && !alreadyReviewed.has(project.id)).slice(0, 24).map((project) => ({
    id: project.id, domain: project.domain, skillId: project.skillId, projectTitle: project.projectTitle, projectOption: project.projectOption,
    summary: project.summary, githubUrl: project.githubUrl, demoUrl: project.demoUrl,
    rubric: JSON.parse(project.rubric) as string[], checklist: JSON.parse(project.checklist) as boolean[],
    receivedReviews: project.reviews.length, createdAt: project.createdAt,
  }));
  const canReadFeedback = reviewCredits >= REQUIRED_REVIEWS;
  const mine = submissions.map((project) => {
    const validReviews = project.reviews.filter((review) => review.flags.length === 0);
    const reviewsUnderModeration = project.reviews.length - validReviews.length;
    return {
    id: project.id, domain: project.domain, skillId: project.skillId, projectTitle: project.projectTitle,
    status: project.status, createdAt: project.createdAt, receivedCount: validReviews.length,
    reviewsRequired: REQUIRED_REVIEWS,
    reviews: canReadFeedback ? validReviews.map((review) => ({ id: review.id, ratings: JSON.parse(review.ratings) as number[], feedback: review.feedback, createdAt: review.createdAt })) : [],
    feedbackLocked: !canReadFeedback && validReviews.length > 0,
    reviewsUnderModeration,
  }; });
  return json({ reviewCredits, reviewsRequired: REQUIRED_REVIEWS, projects, mine });
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id || session.user.isAdmin) return json({ message: "Learner sign-in required." }, 401);
  const entitlements = await getUserEntitlements(session.user.id);
  if (!entitlements.canUsePeerReview) {
    return json({ message: "Peer Review submissions are included in Pro and Career Plus plans. Visit /pricing to upgrade." }, 403);
  }
  let body: unknown;
  try { body = await request.json(); } catch { return json({ message: "Invalid request." }, 400); }
  const skillId = body && typeof body === "object" && "skillId" in body && typeof body.skillId === "string" ? body.skillId.slice(0, 80) : "";
  const skill = SKILLS.find((item) => item.id === skillId && item.project);
  if (!skill?.project) return json({ message: "This learning step has no portfolio project." }, 400);
  const row = await prisma.userData.findUnique({ where: { userId: session.user.id }, select: { json: true } });
  if (!row) return json({ message: "Your project progress has not synced yet. Refresh and try again." }, 409);
  let saved: unknown;
  try { saved = JSON.parse(row.json); } catch { return json({ message: "Your saved progress could not be read." }, 409); }
  const completion = readCompletion(saved, skillId);
  if (!completion || typeof completion.note !== "string" || completion.note.trim().length < 60) return json({ message: "Add a project summary of at least 60 characters before requesting peer feedback." }, 409);
  const option = skill.project.options.find((item) => item.id === completion.projectOptionId) ?? skill.project.options[0];
  const checklist: unknown[] = Array.isArray(completion.checklist) ? completion.checklist : [];
  if (checklist.length !== option.checklist.length || !checklist.every((item) => item === true)) return json({ message: "Complete the project checklist before requesting peer feedback." }, 409);
  const githubUrl = typeof completion.githubUrl === "string" ? completion.githubUrl : null;
  const demoUrl = typeof completion.demoUrl === "string" ? completion.demoUrl : null;
  if (!githubUrl && !demoUrl) return json({ message: "Add a public GitHub or demo link before requesting peer feedback." }, 409);
  if (completion.projectLinksVerified === false) return json({ message: "Confirm that your project link opens publicly and shows the submitted work." }, 409);
  const existing = await prisma.peerProject.findFirst({ where: { ownerId: session.user.id, skillId, status: "open" }, include: { reviews: { where: validReviewFilter, select: { id: true } } }, orderBy: { createdAt: "desc" } });
  if (existing?.reviews.length) return json({ message: "Peers have already submitted accepted reviews for this version. Keep the project open while more feedback arrives." }, 409);
  const data = {
    domain: skill.domain, projectTitle: skill.project.title, projectOption: option.title,
    summary: completion.note.trim().slice(0, 4000), githubUrl, demoUrl,
    rubric: JSON.stringify(option.checklist), checklist: JSON.stringify(checklist), status: "open",
  };
  const project = existing
    ? await prisma.peerProject.update({ where: { id: existing.id }, data })
    : await prisma.peerProject.create({ data: { ...data, ownerId: session.user.id, skillId } });
  return json({ ok: true, id: project.id }, existing ? 200 : 201);
}
