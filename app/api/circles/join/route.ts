import { z } from "zod";
import { auth } from "@/auth";
import { json, readJson } from "@/lib/api";
import { getWeekKey } from "@/lib/weekly-challenge";
import { prisma } from "@/lib/db";

const schema = z.object({ circleId: z.string().min(1).max(40) });

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id || session.user.isAdmin) return json({ message: "Learner sign-in required." }, 401);
  const parsed = schema.safeParse(await readJson(request));
  if (!parsed.success) return json({ message: "Choose a study circle." }, 400);
  const weekKey = getWeekKey();
  const current = await prisma.studyCircleMember.findFirst({ where: { userId: session.user.id, circle: { weekKey } } });
  if (current) return json({ message: "You are already in a study circle this week." }, 409);
  const circle = await prisma.studyCircle.findUnique({ where: { id: parsed.data.circleId }, include: { _count: { select: { members: true } } } });
  if (!circle || circle.weekKey !== weekKey) return json({ message: "This circle is no longer open." }, 404);
  if (circle._count.members >= 5) return json({ message: "This circle is full. Choose another one." }, 409);
  await prisma.studyCircleMember.create({ data: { circleId: circle.id, userId: session.user.id } });
  return json({ ok: true });
}
