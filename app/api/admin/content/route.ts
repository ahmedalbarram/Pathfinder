import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getAdminSession } from "@/lib/admin";
import { firstIssue, json, readJson } from "@/lib/api";
import { getEditableCatalogSkills, invalidateCatalogCache } from "@/lib/content/catalog";
import { DOMAIN_IDS, PHASE_ORDER } from "@/lib/types";
import { prisma } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const resourceSchema = z.object({
  title: z.string().trim().min(1).max(180),
  url: z.string().url().max(1000).refine((value) => /^https?:\/\//i.test(value)),
  kind: z.enum(["video", "course", "lab", "docs", "book"]),
  cost: z.enum(["free", "freemium", "paid"]),
  language: z.enum(["ar", "en", "other"]).optional(),
  level: z.enum(["beginner", "intermediate", "advanced", "all"]).optional(),
  durationMinutes: z.number().int().positive().max(100000).optional(),
  hidden: z.boolean().optional(),
  lastVerified: z.null().optional(),
});

const contentSchema = z.object({
  domain: z.enum(DOMAIN_IDS),
  skillId: z.string().min(1).max(100),
  content: z.object({
    title: z.string().trim().min(1).max(180),
    summary: z.string().trim().min(1).max(1000),
    outcome: z.string().max(2000),
    hours: z.number().int().min(1).max(1000),
    phase: z.string().refine((value) => PHASE_ORDER.includes(value as (typeof PHASE_ORDER)[number])),
    topics: z.array(z.string().trim().min(1).max(180)).max(30),
    resources: z.array(resourceSchema).max(80),
  }),
});

export async function GET() {
  if (!await getAdminSession()) return json({ message: "Admin access required." }, 403);
  return json({ skills: await getEditableCatalogSkills() });
}

export async function PUT(request: Request) {
  const admin = await getAdminSession();
  if (!admin?.user?.id) return json({ message: "Admin access required." }, 403);
  const parsed = contentSchema.safeParse(await readJson(request));
  if (!parsed.success) return json(firstIssue(parsed.error), 400);
  const { domain, skillId, content } = parsed.data;
  const baseSkill = (await getEditableCatalogSkills()).find(({ skill }) => skill.domain === domain && skill.id === skillId)?.skill;
  if (!baseSkill) return json({ message: "That skill was not found in this track." }, 404);

  await prisma.skillContentOverride.upsert({
    where: { domain_skillId: { domain, skillId } },
    create: { domain, skillId, contentJson: JSON.stringify(content), updatedById: admin.user.id },
    update: { contentJson: JSON.stringify(content), updatedById: admin.user.id },
  });
  invalidateCatalogCache();
  revalidatePath(`/tracks/${domain}`);
  revalidatePath(`/skills/${skillId}`);

  return json({ ok: true, savedAt: new Date().toISOString() });
}
