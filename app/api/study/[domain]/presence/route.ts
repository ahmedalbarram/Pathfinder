import { auth } from "@/auth";
import { json } from "@/lib/api";
import { prisma } from "@/lib/db";
import { DOMAIN_IDS } from "@/lib/types";
import { Prisma } from "@prisma/client";
import { randomUUID } from "node:crypto";

export const runtime = "nodejs";
const TRACKS = ["undecided", "soc", "pentest"] as const;
const PRESENCE_TIMEOUT_MS = 120_000;

async function roomAccess(request: Request, domain: string) {
  const session = await auth();
  if (!session?.user?.id) return { error: json({ message: "Sign in to see who's studying." }, 401) };
  if (!(DOMAIN_IDS as readonly string[]).includes(domain)) return { error: json({ message: "This learning track does not exist." }, 404) };
  const track = new URL(request.url).searchParams.get("track") ?? "undecided";
  if (!(TRACKS as readonly string[]).includes(track)) return { error: json({ message: "Invalid learning path." }, 400) };
  const row = await prisma.userData.findUnique({ where: { userId: session.user.id }, select: { json: true } });
  let enrolled = false;
  try {
    const data = JSON.parse(row?.json ?? "{}") as { profile?: { domain?: string; track?: string }; paths?: Record<string, { profile?: { domain?: string; track?: string } }> };
    enrolled = [data.profile, ...Object.values(data.paths ?? {}).map((path) => path.profile)].some((profile) => profile?.domain === domain && profile.track === track);
  } catch { /* Invalid progress data cannot grant room access. */ }
  if (!enrolled) return { error: json({ message: "Start this learning path to join its study room." }, 403) };
  return { userId: session.user.id, domain, track };
}

export async function GET(request: Request, { params }: { params: { domain: string } }) {
  const access = await roomAccess(request, params.domain);
  if ("error" in access) return access.error;
  const since = new Date(Date.now() - PRESENCE_TIMEOUT_MS);
  const learners = await prisma.$queryRaw<Array<{ id: string; name: string; lastSeen: Date }>>(Prisma.sql`
    SELECT p."userId" AS "id", COALESCE(NULLIF(profile."fullName", ''), u."name", 'Learner') AS "name", p."lastSeen" AS "lastSeen"
    FROM "StudyPresence" p
    JOIN "User" u ON u."id" = p."userId"
    LEFT JOIN "UserProfile" profile ON profile."userId" = u."id"
    WHERE p."domain" = ${access.domain} AND p."track" = ${access.track} AND p."lastSeen" >= ${since} AND p."userId" <> ${access.userId} AND u."role" = 'USER'
    ORDER BY p."lastSeen" DESC
  `);
  return json({ learners });
}

export async function POST(request: Request, { params }: { params: { domain: string } }) {
  const access = await roomAccess(request, params.domain);
  if ("error" in access) return access.error;
  const now = new Date();
  await prisma.$executeRaw(Prisma.sql`
    INSERT INTO "StudyPresence" ("id", "userId", "domain", "track", "lastSeen")
    VALUES (${randomUUID()}, ${access.userId}, ${access.domain}, ${access.track}, ${now})
    ON CONFLICT ("userId", "domain", "track") DO UPDATE SET "lastSeen" = excluded."lastSeen"
  `);
  return json({ ok: true, lastSeen: now.toISOString() });
}
