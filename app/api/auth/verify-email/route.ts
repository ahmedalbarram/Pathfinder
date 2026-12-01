import { createHash } from "node:crypto";
import { z } from "zod";
import { firstIssue, json, readJson } from "@/lib/api";
import { prisma } from "@/lib/db";
import { clientIp, rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";

const verifySchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  token: z.string().min(20).max(200),
});

export async function POST(req: Request) {
  if (!(await rateLimit(`verify-email:${clientIp(req)}`, 15, 15 * 60_000))) {
    return json({ message: "Too many attempts. Try again in a few minutes." }, 429);
  }
  const parsed = verifySchema.safeParse(await readJson(req));
  if (!parsed.success) return json(firstIssue(parsed.error), 400);

  const { email, token } = parsed.data;
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const record = await prisma.verificationToken.findUnique({
    where: { identifier_token: { identifier: email, token: tokenHash } },
  });

  if (!record || record.expires < new Date()) {
    return json({ message: "This verification link is invalid or has expired." }, 400);
  }

  await prisma.$transaction([
    prisma.user.updateMany({ where: { email }, data: { emailVerified: new Date() } }),
    prisma.verificationToken.deleteMany({ where: { identifier: email } }),
  ]);

  return json({ ok: true, message: "Your email is verified." });
}
