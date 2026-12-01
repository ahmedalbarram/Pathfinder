import { auth } from "@/auth";
import { json } from "@/lib/api";
import { prisma } from "@/lib/db";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { getWeeklyChallenge } from "@/lib/weekly-challenge";

export async function POST(request: Request, context: { params: { id: string } }) {
  const session = await auth();
  if (!session?.user?.id || session.user.isAdmin) return json({ message: "Learner sign-in required." }, 401);
  if (!(await rateLimit(`challenge-vote:${session.user.id}:${clientIp(request)}`, 60, 60 * 60 * 1000))) return json({ message: "You have voted several times. Try again later." }, 429);
  const entry = await prisma.challengeEntry.findUnique({ where: { id: context.params.id }, select: { id: true, userId: true, domain: true, weekKey: true } });
  if (!entry) return json({ message: "Challenge entry not found." }, 404);
  const challenge = getWeeklyChallenge(entry.domain as Parameters<typeof getWeeklyChallenge>[0]);
  if (!challenge || challenge.weekKey !== entry.weekKey) return json({ message: "Voting has closed for this challenge." }, 409);
  if (entry.userId === session.user.id) return json({ message: "You cannot vote for your own solution." }, 403);
  const existing = await prisma.challengeVote.findUnique({ where: { entryId_userId: { entryId: entry.id, userId: session.user.id } } });
  if (existing) await prisma.challengeVote.delete({ where: { id: existing.id } });
  else await prisma.challengeVote.create({ data: { entryId: entry.id, userId: session.user.id } });
  return json({ voted: !existing });
}
