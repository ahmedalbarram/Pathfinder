import { auth } from "@/auth";
import { Prisma } from "@prisma/client";
import { json } from "@/lib/api";
import { prisma } from "@/lib/db";
import { isObjectStorageConfigured, uploadObject } from "@/lib/object-storage";
import { getUserEntitlements } from "@/lib/pricing";
import { publishRoomEvent } from "@/lib/study-events";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { DOMAIN_IDS } from "@/lib/types";
import { z } from "zod";
import { randomUUID } from "node:crypto";

export const runtime = "nodejs";
const bodySchema = z.object({ text: z.string().trim().min(1).max(1200), track: z.enum(["undecided", "soc", "pentest"]) });
const attachmentSchema = z.object({ text: z.string().trim().max(1200).optional().default(""), track: z.enum(["undecided", "soc", "pentest"]) });
const MAX_ATTACHMENT_SIZE = 8 * 1024 * 1024;
const ALLOWED_TYPES = new Set([
  "image/jpeg", "image/png", "image/gif", "image/webp",
  "audio/webm", "audio/ogg", "audio/mp4", "audio/mpeg", "audio/wav", "audio/aac",
  "application/pdf", "text/plain", "text/csv",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
]);

async function enrolled(userId: string, domain: string, track: string) {
  const row = await prisma.userData.findUnique({ where: { userId }, select: { json: true } });
  if (!row) return false;
  try {
    const data = JSON.parse(row.json) as { profile?: { domain?: string; track?: string }; paths?: Record<string, { profile?: { domain?: string; track?: string } }> };
    const profiles = [data.profile, ...Object.values(data.paths ?? {}).map((path) => path.profile)].filter(Boolean);
    return profiles.some((profile) => profile?.domain === domain && profile.track === track);
  } catch { return false; }
}

async function authorize(request: Request, domain: string, track: string) {
  const session = await auth();
  if (!session?.user?.id) return { error: json({ message: "Sign in to join your study room." }, 401) };
  if (!(DOMAIN_IDS as readonly string[]).includes(domain)) return { error: json({ message: "This learning track does not exist." }, 404) };
  if (!await enrolled(session.user.id, domain, track)) return { error: json({ message: "Start this learning path to join its study room." }, 403) };
  return { userId: session.user.id };
}

export async function GET(request: Request, { params }: { params: { domain: string } }) {
  const track = new URL(request.url).searchParams.get("track") ?? "undecided";
  if (!(track === "undecided" || track === "soc" || track === "pentest")) return json({ message: "Invalid learning path." }, 400);
  const access = await authorize(request, params.domain, track);
  if ("error" in access) return access.error;
  const [roomState] = await prisma.$queryRaw<Array<{ clearedAt: Date }>>(Prisma.sql`SELECT "clearedAt" FROM "StudyRoomState" WHERE "userId" = ${access.userId} AND "domain" = ${params.domain} AND "track" = ${track} LIMIT 1`);
  const messages = await prisma.studyMessage.findMany({
    where: { domain: params.domain, track, ...(roomState ? { createdAt: { gt: roomState.clearedAt } } : {}) }, orderBy: { createdAt: "desc" }, take: 100,
    include: { user: { select: { id: true, name: true, profile: { select: { fullName: true } } } } },
  });
  const messageIds = messages.map((message) => message.id);
  const attachmentRows = messageIds.length ? await prisma.$queryRaw<Array<{ id: string; messageId: string; fileName: string; mimeType: string; size: number }>>(Prisma.sql`SELECT "id", "messageId", "fileName", "mimeType", "size" FROM "StudyAttachment" WHERE "messageId" IN (${Prisma.join(messageIds)})`) : [];
  const byMessage = new Map<string, typeof attachmentRows>();
  for (const attachment of attachmentRows) byMessage.set(attachment.messageId, [...(byMessage.get(attachment.messageId) ?? []), attachment]);
  return json({ messages: messages.reverse().map((message) => ({ id: message.id, text: message.body, at: message.createdAt.toISOString(), userId: message.userId, name: message.user.profile?.fullName || message.user.name || "Learner", attachments: (byMessage.get(message.id) ?? []).map(({ id, fileName, mimeType, size }) => ({ id, fileName, mimeType, size })) })) });
}

export async function DELETE(request: Request, { params }: { params: { domain: string } }) {
  const track = new URL(request.url).searchParams.get("track") ?? "undecided";
  if (!(track === "undecided" || track === "soc" || track === "pentest")) return json({ message: "Invalid learning path." }, 400);
  const access = await authorize(request, params.domain, track);
  if ("error" in access) return access.error;
  const now = new Date();
  await prisma.$executeRaw(Prisma.sql`INSERT INTO "StudyRoomState" ("id", "userId", "domain", "track", "clearedAt") VALUES (${randomUUID()}, ${access.userId}, ${params.domain}, ${track}, ${now}) ON CONFLICT ("userId", "domain", "track") DO UPDATE SET "clearedAt" = excluded."clearedAt"`);
  return json({ ok: true, clearedAt: now.toISOString() });
}

export async function POST(request: Request, { params }: { params: { domain: string } }) {
  const session = await auth();
  if (!session?.user?.id) return json({ message: "Sign in to join your study room." }, 401);
  if (!(DOMAIN_IDS as readonly string[]).includes(params.domain)) return json({ message: "This learning track does not exist." }, 404);
  const entitlements = await getUserEntitlements(session.user.id);
  if (!entitlements.canUseStudyRooms && !entitlements.unlockedTracks.includes(params.domain as (typeof DOMAIN_IDS)[number])) {
    return json({ message: "Upgrade to Plus or unlock this track on /pricing to post in Study Rooms." }, 403);
  }
  if (!(await rateLimit(`study-room:${session.user.id}:${clientIp(request)}`, 12, 60_000))) return json({ message: "Please wait a moment before sending another message." }, 429);
  let text: string;
  let track: "undecided" | "soc" | "pentest";
  let file: File | null = null;
  if (request.headers.get("content-type")?.includes("multipart/form-data")) {
    let form: FormData;
    try { form = await request.formData(); } catch { return json({ message: "The attachment could not be read." }, 400); }
    const parsed = attachmentSchema.safeParse({ text: form.get("text") ?? "", track: form.get("track") });
    if (!parsed.success) return json({ message: "Write a message of up to 1,200 characters." }, 400);
    text = parsed.data.text; track = parsed.data.track;
    const entry = form.get("file");
    if (entry && typeof entry === "object" && "arrayBuffer" in entry && "name" in entry) file = entry as File;
    if (!file) return json({ message: "Choose an image, audio recording, or supported document." }, 400);
    if (file.size < 1 || file.size > MAX_ATTACHMENT_SIZE) return json({ message: "Attachments must be smaller than 8 MB." }, 413);
    if (!ALLOWED_TYPES.has(file.type)) return json({ message: "This file type isn't supported. Use an image, voice recording, PDF, text, CSV, or Office document." }, 415);
    if (!text.trim()) text = file.type.startsWith("audio/") ? "Voice message" : "Shared a file";
  } else {
    let body: unknown;
    try { body = await request.json(); } catch { return json({ message: "The message could not be read." }, 400); }
    const parsed = bodySchema.safeParse(body);
    if (!parsed.success) return json({ message: "Write a message of up to 1,200 characters." }, 400);
    text = parsed.data.text; track = parsed.data.track;
  }
  if (!await enrolled(session.user.id, params.domain, track)) return json({ message: "Start this learning path to join its study room." }, 403);
  const safeName = file?.name.replace(/[\\/\u0000-\u001f]/g, "_").slice(0, 120) || "";
  const message = await prisma.studyMessage.create({
    data: { domain: params.domain, track, userId: session.user.id, body: text },
    include: { user: { select: { name: true, profile: { select: { fullName: true } } } } },
  });
  let attachments: Array<{ id: string; fileName: string; mimeType: string; size: number }> = [];
  if (file) {
    const attachmentId = randomUUID();
    const bytes = new Uint8Array(await file.arrayBuffer());
    let storageKey: string | null = null;
    if (isObjectStorageConfigured()) {
      storageKey = `study/${params.domain}/${attachmentId}/${safeName}`;
      await uploadObject(storageKey, bytes, file.type);
    }
    await prisma.$executeRaw(Prisma.sql`INSERT INTO "StudyAttachment" ("id", "messageId", "fileName", "mimeType", "size", "storageKey", "data", "createdAt") VALUES (${attachmentId}, ${message.id}, ${safeName}, ${file.type}, ${file.size}, ${storageKey}, ${storageKey ? null : bytes}, ${new Date()})`);
    attachments = [{ id: attachmentId, fileName: safeName, mimeType: file.type, size: file.size }];
  }
  publishRoomEvent(params.domain, track, { type: "message", id: message.id, at: message.createdAt.toISOString() });
  return json({ message: { id: message.id, text: message.body, at: message.createdAt.toISOString(), userId: message.userId, name: message.user.profile?.fullName || message.user.name || "Learner", attachments } }, 201);
}
