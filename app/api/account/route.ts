import bcrypt from "bcryptjs";
import { z } from "zod";
import { auth } from "@/auth";
import { firstIssue, json, readJson } from "@/lib/api";
import { prisma } from "@/lib/db";
import { clientIp, rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";

const deleteSchema = z.object({
  confirmation: z.literal("DELETE"),
  password: z.string().max(200).optional(),
});

export async function DELETE(req: Request) {
  const session = await auth();
  if (!session?.user?.id) return json({ message: "Sign in to delete your account." }, 401);
  if (session.user.isAdmin) return json({ message: "Administrator accounts cannot be deleted from self-service." }, 403);
  if (!(await rateLimit(`delete-account:${session.user.id}:${clientIp(req)}`, 5, 60 * 60_000))) {
    return json({ message: "Too many attempts. Try again later." }, 429);
  }

  const parsed = deleteSchema.safeParse(await readJson(req));
  if (!parsed.success) return json(firstIssue(parsed.error), 400);

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { passwordHash: true },
  });
  if (!user) return json({ message: "Account not found." }, 404);

  if (user.passwordHash) {
    if (!parsed.data.password || !(await bcrypt.compare(parsed.data.password, user.passwordHash))) {
      return json({ message: "Password is incorrect." }, 403);
    }
  }

  await prisma.user.delete({ where: { id: session.user.id } });
  return json({ ok: true });
}
