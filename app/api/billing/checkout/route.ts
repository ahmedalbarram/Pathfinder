import { z } from "zod";
import { auth } from "@/auth";
import { firstIssue, json, readJson } from "@/lib/api";
import { prisma } from "@/lib/db";
import { computePlanPrice, computeSingleTrackPrice, getEffectivePricing } from "@/lib/pricing";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { DOMAIN_IDS } from "@/lib/types";

export const runtime = "nodejs";

const checkoutSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("plan"),
    planId: z.enum(["plus", "pro", "career_plus"]),
    billingCycle: z.enum(["monthly", "quarterly"]),
    method: z.enum(["vodafone_cash", "instapay"]),
    senderPhone: z.string().trim().min(6, "Enter sender phone or InstaPay handle.").max(80),
    referenceCode: z.string().trim().max(80).optional().default(""),
    receiptData: z.string().max(700_000).regex(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/, "Upload a valid receipt image (PNG/JPG/WEBP)."),
  }),
  z.object({
    kind: z.literal("single_track"),
    selectedTracks: z.array(z.enum(DOMAIN_IDS)).min(1, "Select at least one track.").max(10),
    method: z.enum(["vodafone_cash", "instapay"]),
    senderPhone: z.string().trim().min(6, "Enter sender phone or InstaPay handle.").max(80),
    referenceCode: z.string().trim().max(80).optional().default(""),
    receiptData: z.string().max(700_000).regex(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/, "Upload a valid receipt image (PNG/JPG/WEBP)."),
  }),
]);

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) return json({ message: "Sign in to submit a payment." }, 401);
  if (!(await rateLimit(`checkout:${session.user.id}:${clientIp(req)}`, 8, 60 * 60_000))) {
    return json({ message: "Too many payment submissions. Wait a while and try again." }, 429);
  }

  const parsed = checkoutSchema.safeParse(await readJson(req));
  if (!parsed.success) return json(firstIssue(parsed.error), 400);

  const pricing = await getEffectivePricing();
  const data = parsed.data;
  const amountEgp =
    data.kind === "plan"
      ? computePlanPrice(pricing, data.planId, data.billingCycle)
      : computeSingleTrackPrice(pricing, [...new Set(data.selectedTracks)].length);

  const created = await prisma.paymentRequest.create({
    data: {
      userId: session.user.id,
      kind: data.kind,
      planId: data.kind === "plan" ? data.planId : null,
      billingCycle: data.kind === "plan" ? data.billingCycle : "six_months",
      selectedTracks: data.kind === "single_track" ? JSON.stringify([...new Set(data.selectedTracks)]) : "[]",
      amountEgp,
      method: data.method,
      senderPhone: data.senderPhone,
      referenceCode: data.referenceCode || null,
      receiptData: data.receiptData,
      status: "pending",
    },
    select: { id: true, status: true, amountEgp: true, createdAt: true },
  });

  return json({ ok: true, request: { ...created, createdAt: created.createdAt.toISOString() } }, 201);
}
