import { z } from "zod";
import { auth } from "@/auth";
import { json, readJson } from "@/lib/api";
import { getCatalogSkills } from "@/lib/content/catalog";
import { getWeekKey } from "@/lib/weekly-challenge";
import { prisma } from "@/lib/db";
import { clientIp, rateLimit } from "@/lib/rate-limit";

const schema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("task"), title: z.string().trim().min(3).max(120) }),
  z.object({ action: z.literal("toggleTask"), taskId: z.string().min(1).max(40) }),
  z.object({ action: z.literal("log"), minutes: z.number().int().min(15).max(240) }),
  z.object({ action: z.literal("pin"), skillId: z.string().max(80), url: z.string().url().max(1000) }),
]);
const unsafeText = /(?:https?:\/\/|www\.)|[\w.+-]+@[\w.-]+\.[a-z]{2,}|\+?\d[\d\s().-]{7,}\d/i;

export async function POST(request: Request, context: { params: { id: string } }) {
  const session = await auth();
  if (!session?.user?.id || session.user.isAdmin) return json({ message: "Learner sign-in required." }, 401);
  if (!(await rateLimit(`study-circle:${session.user.id}:${clientIp(request)}`, 30, 60 * 60 * 1000))) return json({ message: "You have updated this circle many times. Try again later." }, 429);
  const parsed = schema.safeParse(await readJson(request));
  if (!parsed.success) return json({ message: "Check the circle update and try again." }, 400);
  const member = await prisma.studyCircleMember.findFirst({ where: { circleId: context.params.id, userId: session.user.id }, include: { circle: { select: { id: true, domain: true, weekKey: true } } } });
  if (!member || member.circle.weekKey !== getWeekKey()) return json({ message: "Join this active circle before updating it." }, 403);
  const action = parsed.data;
  if (action.action === "task") {
    if (unsafeText.test(action.title)) return json({ message: "Keep contact information and external links out of shared task names." }, 400);
    await prisma.studyCircleTask.create({ data: { circleId: member.circle.id, creatorId: session.user.id, title: action.title } });
  } else if (action.action === "toggleTask") {
    const task = await prisma.studyCircleTask.findFirst({ where: { id: action.taskId, circleId: member.circle.id } });
    if (!task) return json({ message: "Task not found." }, 404);
    await prisma.studyCircleTask.update({ where: { id: task.id }, data: { done: !task.done } });
  } else if (action.action === "log") {
    await prisma.circleStudyLog.create({ data: { circleId: member.circle.id, userId: session.user.id, minutes: action.minutes, weekKey: member.circle.weekKey } });
  } else {
    const skill = (await getCatalogSkills(member.circle.domain as import("@/lib/types").DomainId)).find((item) => item.id === action.skillId);
    const resource = skill?.resources.find((item) => item.url === action.url);
    if (!skill || !resource) return json({ message: "Choose a resource from the track catalog." }, 400);
    try { await prisma.circleResourcePin.create({ data: { circleId: member.circle.id, pinnedById: session.user.id, domain: member.circle.domain, skillId: skill.id, title: resource.title, url: resource.url } }); }
    catch (error) { if (error && typeof error === "object" && "code" in error && error.code === "P2002") return json({ message: "This resource is already pinned." }, 409); throw error; }
  }
  return json({ ok: true });
}
