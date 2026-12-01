import bcrypt from "bcryptjs";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { firstIssue, json, readJson } from "@/lib/api";
import { prisma } from "@/lib/db";
import { issueEmailVerification } from "@/lib/email-verification";
import { registerSchema } from "@/lib/validation";
import { ADMIN_LOGIN_EMAIL } from "@/lib/admin-identity";

export const runtime = "nodejs";

export async function POST(req: Request) {
  if (!(await rateLimit(`register:${clientIp(req)}`, 10, 15 * 60_000))) {
    return json({ message: "Too many attempts. Try again in a few minutes." }, 429);
  }
  const parsed = registerSchema.safeParse(await readJson(req));
  if (!parsed.success) return json(firstIssue(parsed.error), 400);
  const { name, email, password } = parsed.data;

  if (email === ADMIN_LOGIN_EMAIL) return json({ field: "email", message: "This username is reserved for Pathfinder administrator sign-in." }, 403);

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return json(
      {
        field: "email",
        message: existing.passwordHash
          ? "An account with this email already exists. Try logging in."
          : "This email is already linked to Google or GitHub. Log in with that instead.",
      },
      409,
    );
  }

  try {
    await prisma.user.create({ data: { name, email, passwordHash: await bcrypt.hash(password, 12) } });
  } catch {
    // Two sign-ups with the same email at the same moment: the unique index rejects the second.
    return json({ field: "email", message: "An account with this email already exists. Try logging in." }, 409);
  }
  try {
    await issueEmailVerification(email, name, req.url);
  } catch (err) {
    console.error("Could not send verification email:", err);
  }
  return json({ ok: true }, 201);
}
