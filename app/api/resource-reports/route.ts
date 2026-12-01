import { z } from "zod";
import { auth } from "@/auth";
import { firstIssue, json, readJson } from "@/lib/api";
import { getCatalogSkills } from "@/lib/content/catalog";
import { prisma } from "@/lib/db";
import { clientIp, rateLimit } from "@/lib/rate-limit";

const reportSchema = z.object({
  domain: z.string().max(40),
  skillId: z.string().max(80),
  title: z.string().trim().min(1).max(180),
  url: z.string().url().max(1000).refine((value) => /^https?:\/\//i.test(value)),
  reason: z.enum(["not_found", "wrong_content", "paywall", "unsafe", "other"]),
  details: z.string().trim().max(500).optional(),
});

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) return json({ message: "Sign in to report a resource." }, 401);
  if (!(await rateLimit(`resource-report:${session.user.id}:${clientIp(request)}`, 5, 60 * 60 * 1000))) return json({ message: "You have sent several reports recently. Try again later." }, 429);

  const body = await readJson(request);
  const parsed = reportSchema.safeParse(body);
  if (!parsed.success) return json(firstIssue(parsed.error), 400);
  const { domain, skillId, title, url, reason, details } = parsed.data;
  const skill = (await getCatalogSkills()).find((item) => item.id === skillId && item.domain === domain);
  if (!skill || !skill.resources.some((resource) => resource.url === url && resource.title === title)) return json({ message: "This resource is not part of the selected learning step." }, 400);

  const existing = await prisma.resourceReport.findFirst({ where: { userId: session.user.id, skillId, resourceUrl: url, status: "open" } });
  if (existing) return json({ ok: true, duplicate: true });
  await prisma.resourceReport.create({ data: { userId: session.user.id, domain, skillId, resourceTitle: title, resourceUrl: url, reason, details: details || null } });
  return json({ ok: true }, 201);
}
