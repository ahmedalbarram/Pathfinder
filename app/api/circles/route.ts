import { z } from "zod";
import { auth } from "@/auth";
import { json, readJson } from "@/lib/api";
import { DOMAIN_IDS } from "@/lib/types";
import { getWeekKey } from "@/lib/weekly-challenge";
import { prisma } from "@/lib/db";

const domainSchema = z.enum(DOMAIN_IDS);
const createSchema = z.object({ domain: domainSchema, name: z.string().trim().min(3).max(60), goalHours: z.number().int().min(1).max(30) });

export async function GET(request: Request) {
  const session = await auth();
  if (!session?.user?.id || session.user.isAdmin) return json({ message: "Learner sign-in required." }, 401);
  const domain = domainSchema.safeParse(new URL(request.url).searchParams.get("domain"));
  if (!domain.success) return json({ message: "Choose a learning track." }, 400);
  const weekKey = getWeekKey();
  const [circles, membership] = await Promise.all([
    prisma.studyCircle.findMany({ where: { domain: domain.data, weekKey }, orderBy: { createdAt: "desc" }, take: 40, include: { _count: { select: { members: true } }, members: { where: { userId: session.user.id }, select: { id: true } } } }),
    prisma.studyCircleMember.findFirst({ where: { userId: session.user.id, circle: { weekKey } }, include: { circle: { include: { members: { select: { userId: true } }, tasks: { orderBy: { createdAt: "asc" } }, pins: { orderBy: { createdAt: "desc" } }, logs: { where: { weekKey }, select: { userId: true, minutes: true } } } } } }),
  ]);
  const own = membership?.circle.domain === domain.data ? membership.circle : null;
  return json({ weekKey, circles: circles.map((circle) => ({ id: circle.id, name: circle.name, goalHours: circle.goalHours, memberCount: circle._count.members, joined: circle.members.length > 0 })), myCircle: own ? {
    id: own.id, name: own.name, goalHours: own.goalHours, memberCount: own.members.length,
    tasks: own.tasks.map(({ id, title, done }) => ({ id, title, done })),
    pins: own.pins.map(({ id, title, url, skillId }) => ({ id, title, url, skillId })),
    totalMinutes: own.logs.reduce((sum, log) => sum + log.minutes, 0),
    myMinutes: own.logs.filter((log) => log.userId === session.user.id).reduce((sum, log) => sum + log.minutes, 0),
  } : null });
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id || session.user.isAdmin) return json({ message: "Learner sign-in required." }, 401);
  const parsed = createSchema.safeParse(await readJson(request));
  if (!parsed.success) return json({ message: "Choose a track, name the circle, and set a weekly goal from 1 to 30 hours." }, 400);
  const weekKey = getWeekKey();
  const existing = await prisma.studyCircleMember.findFirst({ where: { userId: session.user.id, circle: { weekKey } } });
  if (existing) return json({ message: "You have already joined a study circle this week." }, 409);
  const circle = await prisma.studyCircle.create({ data: { ...parsed.data, weekKey, leaderId: session.user.id, members: { create: { userId: session.user.id } } }, select: { id: true } });
  return json({ ok: true, id: circle.id }, 201);
}
