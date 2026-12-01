import { z } from "zod";
import { auth } from "@/auth";
import { json, readJson } from "@/lib/api";
import { DOMAIN_IDS } from "@/lib/types";
import { getWeeklyChallenge } from "@/lib/weekly-challenge";
import { prisma } from "@/lib/db";
import { clientIp, rateLimit } from "@/lib/rate-limit";

const querySchema = z.enum(DOMAIN_IDS);
const entrySchema = z.object({ domain: querySchema, summary: z.string().trim().min(30).max(1800), url: z.string().trim().url().max(500).optional().or(z.literal("")) });
const contactPattern = /(?:https?:\/\/|www\.)|[\w.+-]+@[\w.-]+\.[a-z]{2,}|\+?\d[\d\s().-]{7,}\d/i;

export async function GET(request: Request) {
  const session = await auth();
  if (!session?.user?.id || session.user.isAdmin) return json({ message: "Learner sign-in required." }, 401);
  const requested = new URL(request.url).searchParams.get("domain") ?? "";
  const parsedDomain = querySchema.safeParse(requested);
  if (!parsedDomain.success) return json({ message: "Choose one of the available learning tracks." }, 400);
  const challenge = getWeeklyChallenge(parsedDomain.data);
  if (!challenge) return json({ message: "No weekly challenge is available for this track yet." }, 404);
  const entries = await prisma.challengeEntry.findMany({
    where: { domain: challenge.domain, weekKey: challenge.weekKey },
    orderBy: [{ votes: { _count: "desc" } }, { createdAt: "asc" }], take: 50,
    include: { _count: { select: { votes: true } }, votes: { where: { userId: session.user.id }, select: { id: true } } },
  });
  return json({ challenge, entries: entries.map(({ id, skillId, userId, summary, url, createdAt, _count, votes }) => ({ id, skillId, summary, url, createdAt, votes: _count.votes, voted: votes.length > 0, isMine: userId === session.user.id })) });
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id || session.user.isAdmin) return json({ message: "Learner sign-in required." }, 401);
  if (!(await rateLimit(`weekly-challenge:${session.user.id}:${clientIp(request)}`, 8, 60 * 60 * 1000))) return json({ message: "You have submitted several challenge updates. Try again later." }, 429);
  const parsed = entrySchema.safeParse(await readJson(request));
  if (!parsed.success) return json({ message: "Add a track, a useful explanation (30–1800 characters), and an optional valid URL." }, 400);
  if (contactPattern.test(parsed.data.summary)) return json({ message: "Keep contact details and outside links out of the solution notes. Use the optional project link field instead." }, 400);
  if (parsed.data.url && !["https:", "http:"].includes(new URL(parsed.data.url).protocol)) return json({ message: "Use an HTTP or HTTPS project link." }, 400);
  const challenge = getWeeklyChallenge(parsed.data.domain);
  if (!challenge) return json({ message: "Challenge unavailable." }, 404);
  const entry = await prisma.challengeEntry.upsert({
    where: { domain_weekKey_userId: { domain: challenge.domain, weekKey: challenge.weekKey, userId: session.user.id } },
    create: { domain: challenge.domain, weekKey: challenge.weekKey, skillId: challenge.skillId, userId: session.user.id, summary: parsed.data.summary, url: parsed.data.url || null },
    update: { skillId: challenge.skillId, summary: parsed.data.summary, url: parsed.data.url || null },
    select: { id: true },
  });
  return json({ ok: true, id: entry.id });
}
