import { auth } from "@/auth";
import { json } from "@/lib/api";
import { prisma } from "@/lib/db";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { DOMAIN_IDS } from "@/lib/types";
import { Prisma } from "@prisma/client";
import { randomUUID } from "node:crypto";

export const runtime = "nodejs";
const TRACKS = ["undecided", "soc", "pentest"] as const;
const RING_TIMEOUT_MS = 120_000;
const CALL_TIMEOUT_MS = 120_000;
const PRESENCE_TIMEOUT_MS = 120_000;
const MAX_SDP_LENGTH = 100_000;
const MAX_CANDIDATE_LENGTH = 5_000;

async function roomIdentity(request: Request, domain: string) {
  const session = await auth();
  if (!session?.user?.id) return { error: json({ message: "Sign in to make a call." }, 401) };
  if (!(DOMAIN_IDS as readonly string[]).includes(domain)) return { error: json({ message: "This learning track does not exist." }, 404) };
  const track = new URL(request.url).searchParams.get("track") ?? "undecided";
  if (!(TRACKS as readonly string[]).includes(track)) return { error: json({ message: "Invalid learning path." }, 400) };
  return { userId: session.user.id, domain, track };
}

async function enrolled(userId: string, domain: string, track: string) {
  const row = await prisma.userData.findUnique({ where: { userId }, select: { json: true } });
  try {
    const data = JSON.parse(row?.json ?? "{}") as { profile?: { domain?: string; track?: string }; paths?: Record<string, { profile?: { domain?: string; track?: string } }> };
    return [data.profile, ...Object.values(data.paths ?? {}).map((path) => path.profile)].some((profile) => profile?.domain === domain && profile.track === track);
  } catch { return false; }
}

async function roomAccess(request: Request, domain: string) {
  const identity = await roomIdentity(request, domain);
  if ("error" in identity) return identity;
  if (!await enrolled(identity.userId, identity.domain, identity.track)) return { error: json({ message: "Start this learning path to join its study room." }, 403) };
  return identity;
}

type CallRow = {
  id: string; callerId: string; recipientId: string; status: "ringing" | "accepted";
  offer: string; offerReady: boolean; answer: string | null; answerReady: boolean; createdAt: Date;
};

export async function GET(request: Request, { params }: { params: { domain: string } }) {
  const access = await roomAccess(request, params.domain);
  if ("error" in access) return access.error;
  const url = new URL(request.url);
  const ringCutoff = new Date(Date.now() - RING_TIMEOUT_MS);
  const callCutoff = new Date(Date.now() - CALL_TIMEOUT_MS);
  const calls = await prisma.$queryRaw<CallRow[]>(Prisma.sql`
    SELECT "id", "callerId", "recipientId", "status", "offer", "offerReady", "answer", "answerReady", "createdAt"
    FROM "StudyCall"
    WHERE "domain" = ${access.domain} AND "track" = ${access.track}
      AND (("status" = 'ringing' AND "createdAt" >= ${ringCutoff})
        OR ("status" = 'accepted' AND "callerSeenAt" >= ${callCutoff} AND "recipientSeenAt" >= ${callCutoff}))
      AND ("callerId" = ${access.userId} OR "recipientId" = ${access.userId})
    ORDER BY "createdAt" DESC LIMIT 5
  `);
  const peerIds = [...new Set(calls.map((call) => call.callerId === access.userId ? call.recipientId : call.callerId))];
  const people = peerIds.length ? await prisma.$queryRaw<Array<{ id: string; name: string }>>(Prisma.sql`
    SELECT u."id", COALESCE(NULLIF(p."fullName", ''), u."name", 'Learner') AS "name"
    FROM "User" u LEFT JOIN "UserProfile" p ON p."userId" = u."id"
    WHERE u."id" IN (${Prisma.join(peerIds)})
  `) : [];
  const nameById = new Map(people.map((person) => [person.id, person.name]));
  const serializedCalls = calls.map((call) => ({
    ...call,
    peerId: call.callerId === access.userId ? call.recipientId : call.callerId,
    peerName: nameById.get(call.callerId === access.userId ? call.recipientId : call.callerId) ?? "Learner",
    createdAt: call.createdAt instanceof Date ? call.createdAt.toISOString() : call.createdAt,
  }));

  const callId = url.searchParams.get("callId") ?? "";
  const candidateAfter = Number.parseInt(url.searchParams.get("candidateAfter") ?? "0", 10);
  const activeCall = callId ? calls.find((call) => call.id === callId) : null;
  let candidates: Array<{ id: number; candidate: unknown }> = [];
  if (activeCall && Number.isSafeInteger(candidateAfter) && candidateAfter >= 0) {
    const rows = await prisma.$queryRaw<Array<{ id: number; candidate: string }>>(Prisma.sql`
      SELECT "id", "candidate" FROM "StudyCallCandidate"
      WHERE "callId" = ${callId} AND "userId" <> ${access.userId} AND "id" > ${candidateAfter}
      ORDER BY "id" ASC LIMIT 60
    `);
    candidates = rows.flatMap((row) => {
      try { return [{ id: row.id, candidate: JSON.parse(row.candidate) as unknown }]; }
      catch { return []; }
    });
  }
  return json({ calls: serializedCalls, candidates });
}

export async function POST(request: Request, { params }: { params: { domain: string } }) {
  const access = await roomIdentity(request, params.domain);
  if ("error" in access) return access.error;
  let body: unknown;
  try { body = await request.json(); } catch { return json({ message: "The call request could not be read." }, 400); }
  if (!body || typeof body !== "object") return json({ message: "Invalid call request." }, 400);
  const input = body as Record<string, unknown>;
  const action = input.action;

  if (action === "heartbeat") {
    const now = new Date();
    await prisma.$executeRaw(Prisma.sql`
      UPDATE "StudyCall"
      SET "callerSeenAt" = CASE WHEN "callerId" = ${access.userId} THEN ${now} ELSE "callerSeenAt" END,
          "recipientSeenAt" = CASE WHEN "recipientId" = ${access.userId} THEN ${now} ELSE "recipientSeenAt" END
      WHERE "domain" = ${access.domain} AND "track" = ${access.track} AND "status" = 'accepted'
        AND ("callerId" = ${access.userId} OR "recipientId" = ${access.userId})
    `);
    return json({ ok: true });
  }

  if (action === "start") {
    if (!await enrolled(access.userId, access.domain, access.track)) return json({ message: "Start this learning path to join its study room." }, 403);
    if (!(await rateLimit(`study-call:${access.userId}:${clientIp(request)}`, 5, 60_000))) return json({ message: "Please wait a moment before calling again." }, 429);
    const recipientId = typeof input.recipientId === "string" ? input.recipientId : "";
    const offer = typeof input.offer === "string" ? input.offer : "";
    if (!recipientId || recipientId === access.userId || !offer || offer.length > MAX_SDP_LENGTH) return json({ message: "Invalid call details." }, 400);
    const [online] = await prisma.$queryRaw<Array<{ userId: string }>>(Prisma.sql`
      SELECT "userId" FROM "StudyPresence" WHERE "userId" = ${recipientId} AND "domain" = ${access.domain} AND "track" = ${access.track} AND "lastSeen" >= ${new Date(Date.now() - PRESENCE_TIMEOUT_MS)} LIMIT 1
    `);
    if (!online) return json({ message: "This learner is no longer online." }, 409);
    const ringCutoff = new Date(Date.now() - RING_TIMEOUT_MS);
    const callCutoff = new Date(Date.now() - CALL_TIMEOUT_MS);
    const [active] = await prisma.$queryRaw<Array<{ id: string }>>(Prisma.sql`
      SELECT "id" FROM "StudyCall" WHERE "domain" = ${access.domain} AND "track" = ${access.track}
        AND (("status" = 'ringing' AND "createdAt" >= ${ringCutoff})
          OR ("status" = 'accepted' AND "callerSeenAt" >= ${callCutoff} AND "recipientSeenAt" >= ${callCutoff}))
        AND ("callerId" IN (${access.userId}, ${recipientId}) OR "recipientId" IN (${access.userId}, ${recipientId})) LIMIT 1
    `);
    if (active) return json({ message: "One of you is already in a call." }, 409);
    const id = randomUUID();
    const now = new Date();
    await prisma.$executeRaw(Prisma.sql`
      INSERT INTO "StudyCall" ("id", "callerId", "recipientId", "domain", "track", "status", "offer", "offerReady", "answer", "answerReady", "createdAt", "updatedAt", "callerSeenAt", "recipientSeenAt")
      VALUES (${id}, ${access.userId}, ${recipientId}, ${access.domain}, ${access.track}, 'ringing', ${offer}, true, NULL, false, ${now}, ${now}, ${now}, ${now})
    `);
    return json({ callId: id }, 201);
  }

  const callId = typeof input.callId === "string" ? input.callId : "";
  if (!callId) return json({ message: "The call could not be found." }, 400);
  const [call] = await prisma.$queryRaw<CallRow[]>(Prisma.sql`
    SELECT "id", "callerId", "recipientId", "status", "offer", "offerReady", "answer", "answerReady", "createdAt"
    FROM "StudyCall" WHERE "id" = ${callId} AND "domain" = ${access.domain} AND "track" = ${access.track} LIMIT 1
  `);
  if (!call) return json({ message: "The call could not be found." }, 404);

  if (action === "candidate") {
    if (call.callerId !== access.userId && call.recipientId !== access.userId) return json({ message: "You are not part of this call." }, 403);
    if (!["ringing", "accepted"].includes(call.status)) return json({ message: "This call has already ended." }, 409);
    if (!input.candidate || typeof input.candidate !== "object") return json({ message: "Invalid connection candidate." }, 400);
    const candidate = JSON.stringify(input.candidate);
    if (candidate.length > MAX_CANDIDATE_LENGTH) return json({ message: "Connection candidate is too large." }, 413);
    await prisma.$executeRaw(Prisma.sql`INSERT INTO "StudyCallCandidate" ("callId", "userId", "candidate", "createdAt") VALUES (${callId}, ${access.userId}, ${candidate}, ${new Date()})`);
    return json({ ok: true });
  }

  if (action === "accept") {
    const answer = typeof input.answer === "string" ? input.answer : "";
    if (call.recipientId !== access.userId || call.status !== "ringing" || call.createdAt < new Date(Date.now() - RING_TIMEOUT_MS)) return json({ message: "This call is no longer available." }, 409);
    if (!answer || answer.length > MAX_SDP_LENGTH) return json({ message: "Invalid call response." }, 400);
    const now = new Date();
    const updated = await prisma.$executeRaw(Prisma.sql`UPDATE "StudyCall" SET "status" = 'accepted', "answer" = ${answer}, "answerReady" = true, "updatedAt" = ${now}, "recipientSeenAt" = ${now} WHERE "id" = ${callId} AND "status" = 'ringing'`);
    if (updated !== 1) return json({ message: "This call has already been answered or ended." }, 409);
    return json({ ok: true });
  }

  if (action === "decline" || action === "end") {
    if (call.callerId !== access.userId && call.recipientId !== access.userId) return json({ message: "You are not part of this call." }, 403);
    if (action === "decline" && call.recipientId !== access.userId) return json({ message: "Only the recipient can decline this call." }, 403);
    const nextStatus = action === "decline" ? "declined" : "ended";
    await prisma.$executeRaw(Prisma.sql`UPDATE "StudyCall" SET "status" = ${nextStatus}, "updatedAt" = ${new Date()} WHERE "id" = ${callId} AND "status" IN ('ringing', 'accepted')`);
    return json({ ok: true });
  }
  return json({ message: "Unknown call action." }, 400);
}
