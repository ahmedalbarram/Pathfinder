import { auth } from "@/auth";
import { json } from "@/lib/api";
import { prisma } from "@/lib/db";
import { roomChannel, subscribeRoom } from "@/lib/study-events";
import { DOMAIN_IDS } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function enrolled(userId: string, domain: string, track: string) {
  const row = await prisma.userData.findUnique({ where: { userId }, select: { json: true } });
  if (!row) return false;
  try {
    const data = JSON.parse(row.json) as { profile?: { domain?: string; track?: string }; paths?: Record<string, { profile?: { domain?: string; track?: string } }> };
    return [data.profile, ...Object.values(data.paths ?? {}).map((p) => p.profile)].some((p) => p?.domain === domain && p.track === track);
  } catch {
    return false;
  }
}

export async function GET(request: Request, { params }: { params: { domain: string } }) {
  const session = await auth();
  if (!session?.user?.id) return json({ message: "Sign in to join your study room." }, 401);
  if (!(DOMAIN_IDS as readonly string[]).includes(params.domain)) return json({ message: "This learning track does not exist." }, 404);
  const track = new URL(request.url).searchParams.get("track") ?? "undecided";
  if (!(track === "undecided" || track === "soc" || track === "pentest")) return json({ message: "Invalid learning path." }, 400);
  if (!(await enrolled(session.user.id, params.domain, track))) return json({ message: "Start this learning path to join its study room." }, 403);

  const encoder = new TextEncoder();
  const channel = roomChannel(params.domain, track);

  const stream = new ReadableStream({
    start(controller) {
      const send = (event: string, data: unknown) => {
        controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
      };
      send("ready", { channel });
      const unsubscribe = subscribeRoom(channel, (evt) => send(evt.type, evt));
      const keepAlive = setInterval(() => {
        try {
          controller.enqueue(encoder.encode(": ping\n\n"));
        } catch {
          clearInterval(keepAlive);
        }
      }, 25_000);

      request.signal.addEventListener("abort", () => {
        clearInterval(keepAlive);
        unsubscribe();
        try { controller.close(); } catch {}
      });
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
