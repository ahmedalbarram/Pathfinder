import bcrypt from "bcryptjs";
import { z } from "zod";
import { auth } from "@/auth";
import { firstIssue, json, readJson } from "@/lib/api";
import { prisma } from "@/lib/db";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { MAX_PASSWORD_LENGTH } from "@/lib/validation";

export const runtime = "nodejs";

const schema = z.object({
  currentPassword: z.string().max(200).optional(),
  newPassword: z
    .string()
    .min(8, "Use at least 8 characters.")
    .refine((v) => new TextEncoder().encode(v).length <= MAX_PASSWORD_LENGTH, "Use at most 72 characters."),
});

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) return json({ message: "Sign in to change your password." }, 401);
  if (!(await rateLimit(`change-pw:${session.user.id}:${clientIp(req)}`, 8, 15 * 60_000))) {
    return json({ message: "Too many password attempts. Try again later." }, 429);
  }

  const parsed = schema.safeParse(await readJson(req));
  if (!parsed.success) return json(firstIssue(parsed.error), 400);

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { passwordHash: true },
  });
  if (!user) return json({ message: "Account not found." }, 404);

  if (user.passwordHash) {
    if (!parsed.data.currentPassword || !(await bcrypt.compare(parsed.data.currentPassword, user.passwordHash))) {
      return json({ message: "Current password is incorrect." }, 403);
    }
  }

  await prisma.user.update({
    where: { id: session.user.id },
    data: { passwordHash: await bcrypt.hash(parsed.data.newPassword, 12) },
  });

  return json({ ok: true, message: "Password updated." });
}
