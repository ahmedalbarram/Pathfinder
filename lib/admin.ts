import { auth } from "@/auth";
import { prisma } from "@/lib/db";

export async function getAdminSession() {
  const session = await auth();
  if (!session?.user?.id || session.user.isAdmin !== true) return null;
  const user = await prisma.user.findUnique({ where: { id: session.user.id }, select: { role: true } });
  if (user?.role !== "ADMIN") return null;
  return session;
}
