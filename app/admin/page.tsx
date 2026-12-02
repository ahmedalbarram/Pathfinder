import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AdminConsole } from "@/components/AdminConsole";
import { auth } from "@/auth";
import { DOMAINS } from "@/lib/config";
import { prisma } from "@/lib/db";
import { DOMAIN_IDS } from "@/lib/types";
import { SKILLS } from "@/lib/content";

export const metadata: Metadata = {
  title: "Admin console",
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/admin/login");
  if (!session.user.isAdmin) redirect("/admin/login?error=AccessDenied");

  const [users, profiles, activeLearningPaths] = await Promise.all([
    prisma.user.count({ where: { role: "USER" } }),
    prisma.userProfile.count({ where: { user: { is: { role: "USER" } } } }),
    prisma.userData.count({ where: { user: { is: { role: "USER" } } } }),
  ]);
  const resources = SKILLS.reduce((total, skill) => total + skill.resources.length, 0);
  const tracks = DOMAIN_IDS.map((id) => ({
    id,
    title: DOMAINS[id].title,
    blurb: DOMAINS[id].blurb,
    skills: SKILLS.filter((skill) => skill.domain === id).length,
    resources: SKILLS.filter((skill) => skill.domain === id).reduce((total, skill) => total + skill.resources.length, 0),
  }));

  return <AdminConsole
    adminName={session.user.name ?? "Pathfinder Admin"}
    stats={{ users, profiles, activeLearningPaths, tracks: tracks.length, skills: SKILLS.length, resources }}
    tracks={tracks}
  />;
}
