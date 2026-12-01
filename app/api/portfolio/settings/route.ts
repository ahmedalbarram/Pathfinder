import { randomBytes } from "node:crypto";
import { auth } from "@/auth";
import { json, readJson } from "@/lib/api";
import { prisma } from "@/lib/db";
import { getUserEntitlements } from "@/lib/pricing";
import { z } from "zod";

export const runtime = "nodejs";
const settingsSchema = z.object({ public: z.boolean(), displayName: z.string().trim().min(2).max(80) });

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) return json({ message: "Sign in to manage your portfolio." }, 401);
  const [row, profile] = await Promise.all([
    prisma.userData.findUnique({ where: { userId: session.user.id } }),
    prisma.userProfile.findUnique({ where: { userId: session.user.id }, select: { fullName: true } }),
  ]);
  return json({ public: row?.portfolioPublic ?? false, slug: row?.portfolioSlug ?? null, displayName: profile?.fullName ?? row?.portfolioName ?? session.user.name ?? "Pathfinder learner" });
}

export async function PUT(req: Request) {
  const session = await auth();
  if (!session?.user?.id) return json({ message: "Sign in to manage your portfolio." }, 401);
  const parsed = settingsSchema.safeParse(await readJson(req));
  if (!parsed.success) return json({ message: "Enter a display name between 2 and 80 characters." }, 400);
  const userId = session.user.id;
  if (parsed.data.public) {
    const entitlements = await getUserEntitlements(userId);
    if (!entitlements.canUsePublicPortfolio) {
      return json({ message: "Public portfolio sharing is available on Pro and Career Plus plans. Visit /pricing to upgrade." }, 403);
    }
  }
  const existing = await prisma.userData.findUnique({ where: { userId } });
  const slug = existing?.portfolioSlug ?? randomBytes(18).toString("base64url");
  const row = await prisma.userData.upsert({
    where: { userId },
    create: { userId, json: "{}", portfolioSlug: slug, portfolioPublic: parsed.data.public, portfolioName: parsed.data.displayName },
    update: { portfolioSlug: slug, portfolioPublic: parsed.data.public, portfolioName: parsed.data.displayName },
  });
  return json({ public: row.portfolioPublic, slug: row.portfolioSlug, displayName: row.portfolioName ?? session.user.name ?? "Pathfinder learner" });
}
