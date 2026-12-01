import { auth } from "@/auth";

export async function getAdminSession() {
  const session = await auth();
  if (!session?.user?.id || session.user.isAdmin !== true) return null;
  return session;
}
