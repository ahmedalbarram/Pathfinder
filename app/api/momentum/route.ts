import { auth } from "@/auth";
import { json, readJson } from "@/lib/api";
import { prisma } from "@/lib/db";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { z } from "zod";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const timezoneSchema = z.string().trim().min(1).max(100).refine((timezone) => {
  try { new Intl.DateTimeFormat("en", { timeZone: timezone }); return true; } catch { return false; }
}, "Choose a valid time zone.");
const dayKeySchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((value) => {
  const date = new Date(`${value}T12:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
});
const settingsSchema = z.object({
  action: z.literal("settings"),
  reminderEnabled: z.boolean(),
  reminderDay: z.number().int().min(0).max(6),
  reminderTime: z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/),
  timezone: timezoneSchema,
});
const actionSchema = z.discriminatedUnion("action", [
  settingsSchema,
  z.object({ action: z.literal("start"), timezone: timezoneSchema }),
  z.object({ action: z.literal("finish"), dayKey: dayKeySchema, timezone: timezoneSchema }),
  z.object({ action: z.literal("cancel") }),
  z.object({
    action: z.literal("import"),
    minutesByDay: z.array(z.object({ dayKey: dayKeySchema, minutes: z.number().int().min(1).max(1440) })).max(400),
    reminderEnabled: z.boolean(),
    reminderDay: z.number().int().min(0).max(6),
    reminderTime: z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/),
    timezone: timezoneSchema,
  }),
]);

async function learnerSession() {
  const session = await auth();
  if (!session?.user?.id || session.user.isAdmin) return null;
  return session;
}

export async function GET() {
  const session = await learnerSession();
  if (!session) return json({ message: "Learner sign-in required." }, 401);
  const userId = session.user.id!;
  const [settings, sessions] = await Promise.all([
    prisma.userStudySettings.findUnique({ where: { userId } }),
    prisma.studySession.findMany({ where: { userId, createdAt: { gte: new Date(Date.now() - 400 * 86_400_000) } }, orderBy: { createdAt: "desc" }, take: 1200, select: { dayKey: true, minutes: true } }),
  ]);
  const minutesByDay: Record<string, number> = {};
  for (const item of sessions) minutesByDay[item.dayKey] = (minutesByDay[item.dayKey] ?? 0) + item.minutes;
  return json({
    minutesByDay,
    hasData: Boolean(settings || sessions.length),
    settings: settings ? {
      reminderEnabled: settings.reminderEnabled,
      reminderDay: settings.reminderDay,
      reminderTime: settings.reminderTime,
      timezone: settings.timezone,
      activeStartedAt: settings.activeStartedAt?.getTime() ?? null,
      activeTimezone: settings.activeTimezone,
    } : { reminderEnabled: false, reminderDay: 3, reminderTime: "18:00", timezone: "UTC", activeStartedAt: null, activeTimezone: null },
  });
}

export async function POST(request: Request) {
  const session = await learnerSession();
  if (!session) return json({ message: "Learner sign-in required." }, 401);
  if (!(await rateLimit(`momentum:${session.user.id}:${clientIp(request)}`, 120, 60 * 60 * 1000))) return json({ message: "Please wait a while before updating study momentum." }, 429);
  const body = await readJson(request);
  const parsed = actionSchema.safeParse(body);
  if (!parsed.success) return json({ message: "Check the study reminder or focus session details." }, 400);

  const userId = session.user.id!;
  const action = parsed.data;
  if (action.action === "settings") {
    const { reminderEnabled, reminderDay, reminderTime, timezone } = action;
    const settings = await prisma.userStudySettings.upsert({
      where: { userId },
      create: { userId, reminderEnabled, reminderDay, reminderTime, timezone },
      update: { reminderEnabled, reminderDay, reminderTime, timezone },
    });
    return json({ ok: true, activeStartedAt: settings.activeStartedAt?.getTime() ?? null });
  }

  if (action.action === "import") {
    const hasData = await prisma.userStudySettings.findUnique({ where: { userId }, select: { userId: true } });
    const existingSessions = await prisma.studySession.count({ where: { userId } });
    if (hasData || existingSessions) return json({ message: "Account study data already exists; import skipped." }, 409);
    try {
      await prisma.$transaction(async (tx) => {
        // Create the unique account row first. If two devices attempt the one-time
        // legacy import together, the losing transaction fails before inserting logs.
        await tx.userStudySettings.create({ data: { userId, reminderEnabled: action.reminderEnabled, reminderDay: action.reminderDay, reminderTime: action.reminderTime, timezone: action.timezone } });
        if (action.minutesByDay.length) await tx.studySession.createMany({ data: action.minutesByDay.map((entry) => ({ userId, dayKey: entry.dayKey, minutes: entry.minutes, timezone: action.timezone })) });
      });
    } catch (error) {
      if (error && typeof error === "object" && "code" in error && error.code === "P2002") {
        return json({ ok: true, importedDays: 0, skipped: true });
      }
      throw error;
    }
    return json({ ok: true, importedDays: action.minutesByDay.length });
  }

  if (action.action === "start") {
    const current = await prisma.userStudySettings.findUnique({ where: { userId }, select: { activeStartedAt: true } });
    if (current?.activeStartedAt) return json({ message: "A focus session is already active on this account.", activeStartedAt: current.activeStartedAt.getTime() }, 409);
    const startedAt = new Date();
    const settings = await prisma.userStudySettings.upsert({
      where: { userId },
      create: { userId, activeStartedAt: startedAt, activeTimezone: action.timezone, timezone: action.timezone },
      update: { activeStartedAt: startedAt, activeTimezone: action.timezone },
    });
    return json({ ok: true, activeStartedAt: settings.activeStartedAt?.getTime() ?? startedAt.getTime() });
  }

  if (action.action === "cancel") {
    await prisma.userStudySettings.updateMany({ where: { userId }, data: { activeStartedAt: null, activeTimezone: null } });
    return json({ ok: true });
  }

  const current = await prisma.userStudySettings.findUnique({ where: { userId }, select: { activeStartedAt: true, activeTimezone: true } });
  if (!current?.activeStartedAt) return json({ message: "There is no active focus session to finish." }, 409);
  const minutes = Math.max(1, Math.floor(Math.min(Date.now() - current.activeStartedAt.getTime(), 3 * 60 * 60 * 1000) / 60_000));
  const saved = await prisma.$transaction(async (tx) => {
    const cleared = await tx.userStudySettings.updateMany({ where: { userId, activeStartedAt: current.activeStartedAt }, data: { activeStartedAt: null, activeTimezone: null } });
    if (!cleared.count) return false;
    await tx.studySession.create({ data: { userId, dayKey: action.dayKey, minutes, timezone: action.timezone || current.activeTimezone || "UTC" } });
    return true;
  });
  if (!saved) return json({ message: "This focus session was already closed on another device." }, 409);
  return json({ ok: true, minutes });
}
