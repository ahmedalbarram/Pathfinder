import { auth } from "@/auth";
import { json } from "@/lib/api";
import { prisma } from "@/lib/db";
import { getWeekKey, getWeeklyChallenge } from "@/lib/weekly-challenge";
import { DOMAIN_IDS, type DomainId } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const session = await auth();
  if (!session?.user?.id || session.user.isAdmin) return json({ message: "Learner sign-in required." }, 401);
  const arabic = new URL(request.url).searchParams.get("lang") === "ar";
  const userId = session.user.id;
  const now = new Date();
  const weekKey = getWeekKey(now);
  const weekEnd = new Date(`${weekKey}T00:00:00.000Z`);
  weekEnd.setUTCDate(weekEnd.getUTCDate() + 7);

  const [data, challengeEntries, reviewCredits, projects, membership, studySettings] = await Promise.all([
    prisma.userData.findUnique({ where: { userId }, select: { json: true } }),
    prisma.challengeEntry.findMany({ where: { userId, weekKey }, select: { domain: true } }),
    prisma.peerProjectReview.count({ where: { reviewerId: userId } }),
    prisma.peerProject.findMany({
      where: { ownerId: userId, status: "open", reviews: { some: { hidden: false, createdAt: { gte: new Date(now.getTime() - 30 * 86_400_000) } } } },
      orderBy: { updatedAt: "desc" }, take: 12,
      select: { id: true, projectTitle: true, reviews: { where: { hidden: false, createdAt: { gte: new Date(now.getTime() - 30 * 86_400_000) } }, orderBy: { createdAt: "desc" }, take: 2, select: { id: true, createdAt: true } } },
    }),
    prisma.studyCircleMember.findFirst({ where: { userId, circle: { weekKey } }, select: { circle: { select: { id: true, name: true, domain: true, tasks: { where: { done: false }, orderBy: { createdAt: "desc" }, take: 10, select: { id: true, title: true, createdAt: true } } } } } }),
    prisma.userStudySettings.findUnique({ where: { userId }, select: { reminderEnabled: true, reminderDay: true, reminderTime: true, timezone: true, readNotificationsJson: true } }),
  ]);

  const domains = new Set<DomainId>();
  try {
    const saved = data ? JSON.parse(data.json) as Record<string, any> : {};
    const addDomain = (value: unknown) => { if (typeof value === "string" && (DOMAIN_IDS as readonly string[]).includes(value)) domains.add(value as DomainId); };
    addDomain(saved.profile?.domain);
    if (saved.paths && typeof saved.paths === "object") for (const path of Object.values(saved.paths) as Record<string, any>[]) addDomain(path?.profile?.domain);
  } catch { /* A corrupt local progress snapshot should not hide other notifications. */ }

  const submittedDomains = new Set(challengeEntries.map((entry) => entry.domain));
  const notifications: Array<{ id: string; kind: "challenge" | "review" | "circle" | "reminder"; title: string; body: string; href: string; at: string }> = [];
  for (const domain of domains) {
    const challenge = getWeeklyChallenge(domain, now);
    if (challenge && !submittedDomains.has(domain)) notifications.push({
      id: `challenge:${domain}:${weekKey}`, kind: "challenge", title: arabic ? `التحدي الأسبوعي · ${challenge.domainTitle}` : `Weekly challenge · ${challenge.domainTitle}`,
      body: arabic ? `سلّم «${challenge.title}» قبل ${weekEnd.toLocaleDateString("ar-EG", { month: "short", day: "numeric" })}.` : `Submit “${challenge.title}” before ${weekEnd.toLocaleDateString("en-US", { month: "short", day: "numeric" })}.`, href: `/challenges?domain=${domain}`, at: now.toISOString(),
    });
  }
  for (const project of projects) for (const review of project.reviews) notifications.push({
    id: `review:${review.id}`, kind: "review", title: arabic ? "وصلتك ملاحظات على مشروعك" : "Project feedback received",
    body: reviewCredits >= 2 ? (arabic ? `مراجعة جديدة لمشروع «${project.projectTitle}» جاهزة.` : `A new review is ready for “${project.projectTitle}”.`) : (arabic ? `مشروع «${project.projectTitle}» استقبل مراجعة. راجع ${Math.max(0, 2 - reviewCredits)} مشروعًا إضافيًا لفتح الملاحظات.` : `Your project “${project.projectTitle}” received feedback. Review ${Math.max(0, 2 - reviewCredits)} more projects to unlock it.`),
    href: "/peer-review", at: review.createdAt.toISOString(),
  });
  for (const task of membership?.circle.tasks ?? []) notifications.push({
    id: `circle-task:${task.id}`, kind: "circle", title: arabic ? `مهمة دائرة المذاكرة · ${membership?.circle.name ?? ""}` : `Study circle · ${membership?.circle.name ?? ""}`,
    body: task.title, href: `/circles?domain=${membership?.circle.domain ?? "web"}`, at: task.createdAt.toISOString(),
  });

  if (studySettings?.reminderEnabled) {
    const daysAr = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
    const daysEn = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    notifications.push({
      id: `weekly-reminder:${studySettings.reminderDay}:${studySettings.reminderTime}`,
      kind: "reminder",
      title: arabic ? "التذكير الأسبوعي" : "Weekly study reminder",
      body: arabic
        ? `كل ${daysAr[studySettings.reminderDay]} الساعة ${studySettings.reminderTime} · محفوظ لحسابك (${studySettings.timezone}).`
        : `Every ${daysEn[studySettings.reminderDay]} at ${studySettings.reminderTime} · saved to your account (${studySettings.timezone}).`,
      href: "/dashboard", at: now.toISOString(),
    });
  }

  let readIds: string[] = [];
  try {
    const parsed = JSON.parse(studySettings?.readNotificationsJson ?? "[]");
    if (Array.isArray(parsed)) readIds = parsed.filter((id): id is string => typeof id === "string").slice(-300);
  } catch { /* Invalid read-state data does not hide notifications. */ }

  return json({ notifications: notifications.sort((a, b) => Date.parse(b.at) - Date.parse(a.at)).slice(0, 30), readIds, weekEnd: weekEnd.toISOString() });
}

export async function PUT(request: Request) {
  const session = await auth();
  if (!session?.user?.id || session.user.isAdmin) return json({ message: "Learner sign-in required." }, 401);
  const body = await request.json().catch(() => null) as { ids?: unknown } | null;
  if (!Array.isArray(body?.ids) || body.ids.length > 30 || body.ids.some((id) => typeof id !== "string" || id.length > 180)) return json({ message: "Invalid notification read state." }, 400);
  const userId = session.user.id;
  const settings = await prisma.userStudySettings.findUnique({ where: { userId }, select: { readNotificationsJson: true } });
  let current: string[] = [];
  try { const parsed = JSON.parse(settings?.readNotificationsJson ?? "[]"); if (Array.isArray(parsed)) current = parsed.filter((id): id is string => typeof id === "string"); } catch { /* Reset corrupt state. */ }
  const ids = [...new Set([...current, ...(body.ids as string[])])].slice(-300);
  await prisma.userStudySettings.upsert({
    where: { userId },
    create: { userId, readNotificationsJson: JSON.stringify(ids) },
    update: { readNotificationsJson: JSON.stringify(ids) },
  });
  return json({ ok: true, readIds: ids });
}
