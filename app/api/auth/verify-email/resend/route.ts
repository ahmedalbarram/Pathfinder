import { auth } from "@/auth";
import { json } from "@/lib/api";
import { prisma } from "@/lib/db";
import { issueEmailVerification } from "@/lib/email-verification";
import { clientIp, rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) return json({ message: "Sign in to verify your email." }, 401);
  if (!(await rateLimit(`verify-resend:${session.user.id}:${clientIp(req)}`, 3, 60 * 60_000))) {
    return json({ message: "Verification email already sent recently. Check your inbox or try again in an hour." }, 429);
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { email: true, name: true, emailVerified: true },
  });
  if (!user?.email) return json({ message: "No email address on this account." }, 400);
  if (user.emailVerified) return json({ ok: true, message: "Your email is already verified." });

  await issueEmailVerification(user.email, user.name, req.url);
  return json({ ok: true, message: "Verification email sent. Check your inbox." });
}
