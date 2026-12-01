import { createHash } from "node:crypto";
import bcrypt from "bcryptjs";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { firstIssue, json, readJson } from "@/lib/api";
import { prisma } from "@/lib/db";
import { resetSchema } from "@/lib/validation";

export const runtime = "nodejs";

export async function POST(req: Request) {
  if (!(await rateLimit(`reset:${clientIp(req)}`, 10, 15 * 60_000))) {
    return json({ message: "Too many attempts. Try again in a few minutes." }, 429);
  }
  const parsed = resetSchema.safeParse(await readJson(req));
  if (!parsed.success) return json(firstIssue(parsed.error), 400);
  const { token, password } = parsed.data;

  const record = await prisma.passwordResetToken.findUnique({ where: { tokenHash: createHash("sha256").update(token).digest("hex") } });
  if (!record || record.usedAt || record.expiresAt < new Date()) {
    return json({ message: "This reset link is invalid or has expired. Ask for a new one." }, 400);
  }

  await prisma.$transaction([
    prisma.user.update({ where: { id: record.userId }, data: { passwordHash: await bcrypt.hash(password, 12) } }),
    prisma.passwordResetToken.deleteMany({ where: { userId: record.userId } }),
  ]);
  return json({ ok: true });
}
