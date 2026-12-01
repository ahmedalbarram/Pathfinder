import { PrismaAdapter } from "@auth/prisma-adapter";
import bcrypt from "bcryptjs";
import NextAuth, { CredentialsSignin } from "next-auth";
import type { Provider } from "next-auth/providers";
import Credentials from "next-auth/providers/credentials";
import GitHub from "next-auth/providers/github";
import Google from "next-auth/providers/google";
import { prisma } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import { loginSchema } from "@/lib/validation";
import { ADMIN_LOGIN_EMAIL } from "@/lib/admin-identity";

class RateLimited extends CredentialsSignin {
  code = "rate_limited";
}

// Compared against when the email is unknown, so response time doesn't reveal which emails have accounts.
let dummyHash: string | undefined;

const providers: Provider[] = [
  Credentials({
    credentials: { email: {}, password: {} },
    async authorize(raw, request) {
      const parsed = loginSchema.safeParse(raw);
      if (!parsed.success) return null;
      const { email, password } = parsed.data;

      const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
      if (!(await rateLimit(`login:${ip}:${email}`, 8, 15 * 60_000))) throw new RateLimited();

      const user = await prisma.user.findUnique({ where: { email } });
      if (!user?.passwordHash) {
        dummyHash ??= await bcrypt.hash("pathfinder-dummy", 12);
        await bcrypt.compare(password, dummyHash);
        return null;
      }
      if (!(await bcrypt.compare(password, user.passwordHash))) return null;
      return { id: user.id, name: user.name, email: user.email, image: user.image };
    },
  }),
];
// Auth.js reads AUTH_GOOGLE_ID / AUTH_GOOGLE_SECRET and AUTH_GITHUB_ID / AUTH_GITHUB_SECRET by itself.
if (process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET)
  providers.push(Google({}));
if (process.env.AUTH_GITHUB_ID && process.env.AUTH_GITHUB_SECRET)
  providers.push(GitHub({}));

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  adapter: PrismaAdapter(prisma),
  // Credentials sign-in needs JWT sessions. The adapter still stores users and linked OAuth accounts.
  session: { strategy: "jwt", maxAge: 30 * 24 * 60 * 60 },
  pages: { signIn: "/login", error: "/login" },
  providers,
  callbacks: {
    async signIn({ user, account }) {
      if (user.email?.toLowerCase() === ADMIN_LOGIN_EMAIL && account?.provider !== "credentials") return false;
      return true;
    },
    async jwt({ token, trigger, user }) {
      const checkedAt = typeof token.roleCheckedAt === "number" ? token.roleCheckedAt : 0;
      const stale = Date.now() - checkedAt > 5 * 60_000;
      if (token.sub && (user || token.isAdmin === undefined || (token.isAdmin === true && stale))) {
        const account = await prisma.user.findUnique({ where: { id: token.sub }, select: { role: true } });
        token.isAdmin = account?.role === "ADMIN";
        token.roleCheckedAt = Date.now();
      }
      if (trigger === "update" && token.sub) {
        const user = await prisma.user.findUnique({ where: { id: token.sub }, select: { name: true, image: true } });
        if (user) { token.name = user.name; token.picture = user.image; }
      }
      return token;
    },
    session({ session, token }) {
      if (token.sub) session.user.id = token.sub;
      if (token.name) session.user.name = token.name;
      if (token.picture) session.user.image = String(token.picture);
      session.user.isAdmin = token.isAdmin === true;
      return session;
    },
  },
});
