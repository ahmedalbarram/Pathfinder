import { auth } from "@/auth";
import { Prisma } from "@prisma/client";
import { json } from "@/lib/api";
import { prisma } from "@/lib/db";
import { deleteObject, getObject } from "@/lib/object-storage";
import { DOMAIN_IDS } from "@/lib/types";

export const runtime = "nodejs";

async function isMember(userId: string, domain: string, track: string) {
  const row = await prisma.userData.findUnique({ where: { userId }, select: { json: true } });
  if (!row) return false;
  try {
    const data = JSON.parse(row.json) as { profile?: { domain?: string; track?: string }; paths?: Record<string, { profile?: { domain?: string; track?: string } }> };
    return [data.profile, ...Object.values(data.paths ?? {}).map(({ profile }) => profile)].some((profile) => profile?.domain === domain && profile.track === track);
  } catch { return false; }
}

export async function GET(_request: Request, { params }: { params: { domain: string; attachmentId: string } }) {
  const session = await auth();
  if (!session?.user?.id) return json({ message: "Sign in to view this attachment." }, 401);
  if (!(DOMAIN_IDS as readonly string[]).includes(params.domain)) return json({ message: "Not found." }, 404);
  const [attachment] = await prisma.$queryRaw<Array<{ id: string; fileName: string; mimeType: string; size: number; storageKey: string | null; data: Uint8Array | null; domain: string; track: string }>>(Prisma.sql`SELECT a."id", a."fileName", a."mimeType", a."size", a."storageKey", a."data", m."domain", m."track" FROM "StudyAttachment" a JOIN "StudyMessage" m ON m."id" = a."messageId" WHERE a."id" = ${params.attachmentId} LIMIT 1`);
  if (!attachment || attachment.domain !== params.domain || !await isMember(session.user.id, attachment.domain, attachment.track)) return json({ message: "Attachment not found in your study rooms." }, 404);
  const bytes = attachment.storageKey ? await getObject(attachment.storageKey) : attachment.data ? new Uint8Array(attachment.data) : null;
  if (!bytes) return json({ message: "Attachment file is no longer available." }, 404);
  const inline = attachment.mimeType.startsWith("image/") || attachment.mimeType.startsWith("audio/");
  return new Response(Buffer.from(bytes), { headers: {
    "Content-Type": attachment.mimeType,
    "Content-Length": String(attachment.size),
    "Content-Disposition": `${inline ? "inline" : "attachment"}; filename*=UTF-8''${encodeURIComponent(attachment.fileName)}`,
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": "private, no-store",
  } });
}

export async function DELETE(_request: Request, { params }: { params: { domain: string; attachmentId: string } }) {
  const session = await auth();
  if (!session?.user?.id) return json({ message: "Sign in to delete your message." }, 401);
  const message = await prisma.studyMessage.findUnique({ where: { id: params.attachmentId } });
  if (!message || message.domain !== params.domain || message.userId !== session.user.id) return json({ message: "You can delete only your own messages." }, 404);
  if (!await isMember(session.user.id, message.domain, message.track)) return json({ message: "Message not found in your study rooms." }, 404);
  const stored = await prisma.$queryRaw<Array<{ storageKey: string | null }>>(Prisma.sql`SELECT "storageKey" FROM "StudyAttachment" WHERE "messageId" = ${message.id} AND "storageKey" IS NOT NULL`);
  await Promise.all(stored.map((item) => item.storageKey ? deleteObject(item.storageKey).catch(() => {}) : Promise.resolve()));
  await prisma.studyMessage.delete({ where: { id: message.id } });
  return json({ ok: true, id: message.id });
}
