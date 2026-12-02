import { auth } from "@/auth";
import { json, readJson } from "@/lib/api";
import { prisma } from "@/lib/db";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { z } from "zod";

export const runtime = "nodejs";
const socialLink = z.object({ label: z.string().trim().min(1).max(30), url: z.string().url().max(300).refine((value) => /^https?:\/\//i.test(value)) });
const profileSchema = z.object({
  fullName: z.string().trim().min(2).max(80),
  age: z.number().int().min(13).max(100).nullable(),
  college: z.string().trim().max(120),
  department: z.string().trim().max(120),
  phone: z.string().trim().max(30),
  linkedin: z.union([z.literal(""), z.string().url().max(300).refine((value) => /^https?:\/\//i.test(value))]),
  socialLinks: z.array(socialLink).max(6),
  photoData: z.union([z.literal(""), z.string().max(350_000).regex(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/)]),
  shareSocials: z.boolean(),
});

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) return json({ message: "Sign in to view your profile." }, 401);
  const [profile, user] = await Promise.all([
    prisma.userProfile.findUnique({ where: { userId: session.user.id } }),
    prisma.user.findUnique({ where: { id: session.user.id }, select: { name: true, email: true, image: true, emailVerified: true, passwordHash: true } }),
  ]);
  return json({
    fullName: profile?.fullName ?? user?.name ?? "",
    age: profile?.age ?? null,
    college: profile?.college ?? "",
    department: profile?.department ?? "",
    phone: profile?.phone ?? "",
    linkedin: profile?.linkedin ?? "",
    socialLinks: profile ? JSON.parse(profile.socialLinks) : [],
    photoData: profile?.photoData ?? user?.image ?? "",
    shareSocials: profile?.shareSocials ?? false,
    email: user?.email ?? session.user.email ?? "",
    emailVerified: Boolean(user?.emailVerified),
    hasPassword: Boolean(user?.passwordHash),
  });
}

export async function PUT(req: Request) {
  const session = await auth();
  if (!session?.user?.id) return json({ message: "Sign in to update your profile." }, 401);
  if (!(await rateLimit(`profile:${session.user.id}:${clientIp(req)}`, 20, 15 * 60_000))) {
    return json({ message: "Too many profile updates. Wait a moment and try again." }, 429);
  }
  const body = await readJson(req);
  if (body && JSON.stringify(body).length > 500_000) return json({ message: "Profile photo is too large. Choose a smaller image." }, 413);
  const parsed = profileSchema.safeParse(body);
  if (!parsed.success) return json({ message: parsed.error.issues[0]?.message ?? "Check your profile details." }, 400);
  const data = parsed.data;
  await prisma.$transaction([
    prisma.userProfile.upsert({
      where: { userId: session.user.id },
      create: { userId: session.user.id, ...data, age: data.age, photoData: data.photoData || null, socialLinks: JSON.stringify(data.socialLinks) },
      update: { ...data, age: data.age, photoData: data.photoData || null, socialLinks: JSON.stringify(data.socialLinks) },
    }),
    prisma.user.update({ where: { id: session.user.id }, data: { name: data.fullName } }),
    prisma.userData.updateMany({ where: { userId: session.user.id, portfolioName: { not: null } }, data: { portfolioName: data.fullName } }),
  ]);
  return json({ ok: true, fullName: data.fullName });
}
