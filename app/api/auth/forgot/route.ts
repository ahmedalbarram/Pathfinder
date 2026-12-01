import { createHash, randomBytes } from "node:crypto";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { firstIssue, json, readJson } from "@/lib/api";
import { prisma } from "@/lib/db";
import { sendPasswordReset } from "@/lib/mail";
import { forgotSchema } from "@/lib/validation";

export const runtime = "nodejs";

const HOUR = 60 * 60_000;
const SAME_ANSWER = { ok: true, message: "If an account exists for that email, a reset link is on its way." };

export async function POST(req: Request) {
  const parsed = forgotSchema.safeParse(await readJson(req));
  if (!parsed.success) return json(firstIssue(parsed.error), 400);
  const { email } = parsed.data;

  if (!(await rateLimit(`forgot-ip:${clientIp(req)}`, 10, HOUR)) || !(await rateLimit(`forgot:${email}`, 3, HOUR))) {
    return json({ message: "Too many requests. Try again in an hour." }, 429);
  }

  const user = await prisma.user.findUnique({ where: { email } });
  // Accounts without a password (Google / GitHub only) get the same answer and no email.
  if (user?.passwordHash) {
    const token = randomBytes(32).toString("base64url");
    await prisma.$transaction([
      prisma.passwordResetToken.deleteMany({ where: { userId: user.id } }),
      prisma.passwordResetToken.create({
        data: { userId: user.id, tokenHash: createHash("sha256").update(token).digest("hex"), expiresAt: new Date(Date.now() + HOUR) },
      }),
    ]);
    // Set APP_URL in production so the link can't be steered by a forged Host header.
    const base = process.env.APP_URL ?? new URL(req.url).origin;
    try {
      await sendPasswordReset(user.email!, user.name, `${base}/reset-password?token=${token}`);
    } catch (err) {
      console.error("Could not send password reset email:", err);
    }
  }
  return json(SAME_ANSWER);
}
