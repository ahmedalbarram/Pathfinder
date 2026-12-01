import { json } from "@/lib/api";
import { getAdminSession } from "@/lib/admin";
import { getSkill } from "@/lib/content";
import { prisma } from "@/lib/db";
import { progressSchema, type ProgressData } from "@/lib/validation";
import { PHASES, type Skill } from "@/lib/types";

type StoredPathSnapshot = NonNullable<NonNullable<ProgressData["paths"]>[string]>;
type PathSnapshot = Omit<StoredPathSnapshot, "profile"> & { profile: NonNullable<StoredPathSnapshot["profile"]> };

function parseSocialLinks(value: string) {
  try {
    const links = JSON.parse(value);
    if (!Array.isArray(links)) return [];
    return links.filter((link): link is { label: string; url: string } => {
      if (!link || typeof link.label !== "string" || typeof link.url !== "string") return false;
      try { return ["http:", "https:"].includes(new URL(link.url).protocol); } catch { return false; }
    });
  } catch {
    return [];
  }
}

export async function GET(_request: Request, { params }: { params: { id: string } }) {
  const session = await getAdminSession();
  if (!session) return json({ message: "Admin access required." }, 403);

  const user = await prisma.user.findFirst({
    where: { id: params.id, role: "USER" },
    select: {
      id: true, name: true, email: true, image: true, createdAt: true,
      profile: true,
      data: { select: { json: true, updatedAt: true, portfolioPublic: true, portfolioSlug: true } },
      accounts: { select: { provider: true } },
      _count: { select: { studyMessages: true } },
    },
  });
  if (!user) return json({ message: "Learner not found." }, 404);

  let progress: ProgressData | null = null;
  try {
    const parsed = progressSchema.safeParse(JSON.parse(user.data?.json ?? "null"));
    if (parsed.success) progress = parsed.data;
  } catch { /* A damaged saved document is reported without failing the account view. */ }

  const snapshots = new Map<string, PathSnapshot>();
  for (const [key, snapshot] of Object.entries(progress?.paths ?? {})) {
    if (snapshot.profile) snapshots.set(key, snapshot as PathSnapshot);
  }
  if (progress?.profile) {
    const key = progress.activePathKey ?? `${progress.profile.domain}:${progress.profile.level}:${progress.profile.track}`;
    if (!snapshots.has(key)) {
      snapshots.set(key, {
        profile: progress.profile,
        anchor: progress.anchor,
        planIds: progress.planIds,
        completed: progress.completed,
        quizResults: progress.quizResults,
        drafts: progress.drafts,
        savedSkillIds: progress.savedSkillIds,
        skillNotes: progress.skillNotes,
        activity: progress.activity,
        labResults: progress.labResults,
        missionResults: progress.missionResults,
        triedResources: progress.triedResources,
      });
    }
  }

  const paths = [...snapshots.entries()].map(([key, snapshot]) => {
    const plan = snapshot.planIds.map((id) => getSkill(id)).filter((skill): skill is Skill => Boolean(skill && skill.domain === snapshot.profile.domain));
    const completed = Object.entries(snapshot.completed).map(([skillId, item]) => {
      const skill = getSkill(skillId);
      const projectOption = skill?.project?.options.find((option) => option.id === item.projectOptionId);
      const checklistLabels = projectOption?.checklist ?? skill?.project?.checklist ?? [];
      return {
        skillId, title: skill?.title ?? skillId, phase: skill?.phase ?? null,
        note: item.note, completedAt: item.at, githubUrl: item.githubUrl ?? null, demoUrl: item.demoUrl ?? null,
        checklist: (item.checklist ?? []).map((done, index) => ({ label: checklistLabels[index] ?? `Criterion ${index + 1}`, done })), projectOption: projectOption?.title ?? null,
        projectReview: item.projectReview ?? null, portfolioVisible: item.portfolioVisible ?? false,
        humanReviewRequested: item.humanReviewRequested ?? false, humanReview: item.humanReview ?? null, humanReviewAt: item.humanReviewAt ?? null,
      };
    }).sort((a, b) => a.completedAt - b.completedAt);
    const completedById = new Map<string, (typeof completed)[number]>(completed.map((item) => [item.skillId, item] as const));
    const skills = plan.map((skill) => ({
      id: skill.id, title: skill.title, phase: skill.phase,
      completion: completedById.get(skill.id) ?? null,
    }));
    const drafts = Object.entries(snapshot.drafts).map(([skillId, draft]) => {
      const skill = getSkill(skillId);
      const projectOption = skill?.project?.options.find((option) => option.id === draft.projectOptionId);
      const checklistLabels = projectOption?.checklist ?? skill?.project?.checklist ?? [];
      return {
        skillId, title: skill?.title ?? skillId, note: draft.note, updatedAt: draft.updatedAt,
        githubUrl: draft.githubUrl || null, demoUrl: draft.demoUrl || null,
        checklist: draft.checklist.map((done, index) => ({ label: checklistLabels[index] ?? `Criterion ${index + 1}`, done })), projectOption: projectOption?.title ?? null,
      };
    });
    const savedSkills = snapshot.savedSkillIds.map((id) => ({ id, title: getSkill(id)?.title ?? id }));
    const notes = Object.entries(snapshot.skillNotes).map(([id, note]) => ({ id, title: getSkill(id)?.title ?? id, note }));
    const activity = snapshot.activity.map((item) => ({ ...item, date: new Date(item.at).toISOString() }));
    return {
      key,
      profile: snapshot.profile,
      progressPercent: plan.length ? Math.round((skills.filter((skill) => skill.completion).length / plan.length) * 100) : 0,
      totalSkills: plan.length,
      skills,
      completed,
      drafts,
      savedSkills,
      notes,
      activity,
      quizzes: PHASES.map((phase) => ({ phase: phase.id, title: phase.title, result: snapshot.quizResults[phase.id] ?? null })),
    };
  }).sort((a, b) => b.profile.domain.localeCompare(a.profile.domain));

  const photoData = user.profile?.photoData ?? user.image ?? null;
  const lastLearnerActivity = paths.flatMap((path) => [
    ...path.activity.map((item) => item.at),
    ...path.completed.map((item) => item.completedAt),
    ...path.drafts.map((item) => item.updatedAt),
    ...path.quizzes.flatMap((quiz) => quiz.result ? [quiz.result.at] : []),
  ]).sort((a, b) => b - a)[0] ?? null;
  return json({
    learner: {
      id: user.id, name: user.profile?.fullName ?? user.name ?? "Unnamed learner", email: user.email,
      photoData,
      createdAt: user.createdAt.toISOString(), lastUpdatedAt: user.data?.updatedAt.toISOString() ?? null,
      profile: user.profile ? {
        fullName: user.profile.fullName, age: user.profile.age, college: user.profile.college,
        department: user.profile.department, phone: user.profile.phone, linkedin: user.profile.linkedin,
        socialLinks: parseSocialLinks(user.profile.socialLinks), photoData,
        shareSocials: user.profile.shareSocials, updatedAt: user.profile.updatedAt.toISOString(),
      } : null,
      signInProviders: [...new Set(user.accounts.map((account) => account.provider))],
      studyRoomMessages: user._count.studyMessages,
      portfolio: { public: user.data?.portfolioPublic ?? false, slug: user.data?.portfolioSlug ?? null },
      progressAvailable: paths.length > 0,
      lastActivityAt: lastLearnerActivity ? new Date(lastLearnerActivity).toISOString() : user.data?.updatedAt.toISOString() ?? null,
      overall: {
        trackCount: paths.length,
        completedSkills: paths.reduce((total, path) => total + path.completed.length, 0),
        quizAttempts: paths.reduce((total, path) => total + path.quizzes.reduce((count, quiz) => count + (quiz.result?.attempts ?? 0), 0), 0),
        projectDrafts: paths.reduce((total, path) => total + path.drafts.length, 0),
      },
    },
    paths,
  });
}
