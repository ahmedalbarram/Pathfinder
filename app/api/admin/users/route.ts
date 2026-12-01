import { json } from "@/lib/api";
import { getAdminSession } from "@/lib/admin";
import { prisma } from "@/lib/db";

export async function GET(request: Request) {
  const session = await getAdminSession();
  if (!session) return json({ message: "Admin access required." }, 403);

  const query = new URL(request.url).searchParams.get("q")?.trim().slice(0, 80) ?? "";
  const parsedPage = Number.parseInt(new URL(request.url).searchParams.get("page") ?? "1", 10);
  const page = Number.isFinite(parsedPage) ? Math.max(1, parsedPage) : 1;
  const where = query ? { role: "USER", OR: [{ name: { contains: query } }, { email: { contains: query } }] } : { role: "USER" };
  const [users, total] = await Promise.all([
    prisma.user.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * 50, take: 50, select: { id: true, name: true, email: true, image: true, createdAt: true } }),
    prisma.user.count({ where }),
  ]);
  const userIds = users.map((user) => user.id);
  const [profiles, progress] = userIds.length ? await Promise.all([
    prisma.userProfile.findMany({ where: { userId: { in: userIds } }, select: { userId: true } }),
    prisma.userData.findMany({ where: { userId: { in: userIds } }, select: { userId: true } }),
  ]) : [[], []];
  const profileIds = new Set(profiles.map((row) => row.userId));
  const progressIds = new Set(progress.map((row) => row.userId));
  return json({ users: users.map((user) => ({ ...user, hasProfile: profileIds.has(user.id), hasLearningData: progressIds.has(user.id) })), total, page, pageSize: 50 });
}
