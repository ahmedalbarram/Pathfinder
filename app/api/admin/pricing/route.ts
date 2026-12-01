import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getAdminSession } from "@/lib/admin";
import { firstIssue, json, readJson } from "@/lib/api";
import { prisma } from "@/lib/db";
import { invalidatePricingCache } from "@/lib/pricing";

export const runtime = "nodejs";

const pricingSchema = z.object({
  plusMonthly: z.number().int().min(10).max(50000),
  plusQuarterly: z.number().int().min(10).max(150000),
  proMonthly: z.number().int().min(10).max(50000),
  proQuarterly: z.number().int().min(10).max(150000),
  careerPlusMonthly: z.number().int().min(10).max(100000),
  careerPlusQuarterly: z.number().int().min(10).max(300000),
  singleTrackFirst: z.number().int().min(10).max(50000),
  singleTrackExtra: z.number().int().min(10).max(50000),
  vodafoneCashNumber: z.string().trim().min(8).max(40),
  instapayHandle: z.string().trim().min(3).max(80),
});

export async function PUT(req: Request) {
  const admin = await getAdminSession();
  if (!admin?.user?.id) return json({ message: "Admin access required." }, 403);

  const parsed = pricingSchema.safeParse(await readJson(req));
  if (!parsed.success) return json(firstIssue(parsed.error), 400);

  const saved = await prisma.pricingConfig.upsert({
    where: { id: "default" },
    create: { id: "default", ...parsed.data, updatedById: admin.user.id },
    update: { ...parsed.data, updatedById: admin.user.id },
  });

  invalidatePricingCache();
  revalidatePath("/pricing");

  return json({ ok: true, pricing: saved });
}
