import { createHash, randomBytes } from "node:crypto";
import { prisma } from "@/lib/db";
import { sendVerificationEmail } from "@/lib/mail";

const DAY_MS = 24 * 60 * 60_000;

export async function issueEmailVerification(email: string, name: string | null, requestUrl: string): Promise<void> {
  const rawToken = randomBytes(32).toString("base64url");
  const tokenHash = createHash("sha256").update(rawToken).digest("hex");

  await prisma.$transaction([
    prisma.verificationToken.deleteMany({ where: { identifier: email } }),
    prisma.verificationToken.create({
      data: { identifier: email, token: tokenHash, expires: new Date(Date.now() + DAY_MS) },
    }),
  ]);

  const base = process.env.APP_URL ?? new URL(requestUrl).origin;
  const link = `${base}/verify-email?token=${encodeURIComponent(rawToken)}&email=${encodeURIComponent(email)}`;
  await sendVerificationEmail(email, name, link);
}
