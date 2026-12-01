import { z } from "zod";
import { auth } from "@/auth";
import { json, readJson } from "@/lib/api";
import { verifyEssayGrades } from "@/lib/assessment-token";
import { getCatalogSkill } from "@/lib/content/catalog";
import { getPracticeLab } from "@/lib/content/practice-labs";
import { QUIZ_QUESTION_COUNT, formatPhaseQuiz, getPhaseQuiz } from "@/lib/content/quizzes";
import { getWorkSimulation } from "@/lib/content/simulations";
import { canTakePhaseQuiz, quizPasses } from "@/lib/course-progress";
import { prisma } from "@/lib/db";
import { getUserEntitlements } from "@/lib/pricing";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { DOMAIN_IDS, PHASE_ORDER, type PhaseId, type PracticeLabResult, type Profile, type QuizResult, type TrackMissionResult } from "@/lib/types";

export const runtime = "nodejs";

const quizSubmitSchema = z.object({
  kind: z.literal("quiz"),
  domain: z.enum(DOMAIN_IDS),
  phase: z.enum(["foundations", "practice", "specialization", "portfolio"]),
  mode: z.enum(["mixed", "mcq", "truefalse", "essay"]).default("mixed"),
  answers: z.record(z.string(), z.string().max(4000)),
  essayToken: z.object({ payload: z.string(), sig: z.string() }).optional(),
});

const labSubmitSchema = z.object({
  kind: z.literal("lab"),
  skillId: z.string().min(1).max(80),
  choice: z.number().int().min(0).max(20).optional(),
  sequence: z.array(z.string().max(400)).max(20).optional(),
  qaCases: z.array(z.object({ scenario: z.string().max(1000), expected: z.string().max(1000) })).max(5).optional(),
});

const missionSubmitSchema = z.object({
  kind: z.literal("mission"),
  skillId: z.string().min(1).max(80),
  choice: z.number().int().min(0).max(2),
});

const submitSchema = z.discriminatedUnion("kind", [quizSubmitSchema, labSubmitSchema, missionSubmitSchema]);

type PathDoc = {
  profile: Profile | null;
  planIds?: string[];
  completed?: Record<string, unknown>;
  quizResults?: Partial<Record<PhaseId, QuizResult>>;
  labResults?: Record<string, PracticeLabResult>;
  missionResults?: Record<string, TrackMissionResult>;
  activity?: Array<{ id: string; title: string; at: number; kind: "skill" | "quiz" | "lab" | "mission" }>;
};

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) return json({ message: "Sign in to submit assessments." }, 401);
  if (!(await rateLimit(`assessment:${session.user.id}:${clientIp(request)}`, 40, 60_000))) {
    return json({ message: "Too many submissions. Wait a moment and try again." }, 429);
  }

  const parsed = submitSchema.safeParse(await readJson(request));
  if (!parsed.success) return json({ message: "Invalid assessment submission." }, 400);

  const row = await prisma.userData.findUnique({ where: { userId: session.user.id } });
  if (!row) return json({ message: "No active learning path found." }, 404);

  let doc: PathDoc & { paths?: Record<string, PathDoc>; activePathKey?: string | null };
  try {
    doc = JSON.parse(row.json);
  } catch {
    return json({ message: "Saved progress could not be read." }, 500);
  }

  const profile = doc.profile;
  if (!profile) return json({ message: "No active learning path found." }, 404);

  const activeKey = doc.activePathKey ?? `${profile.domain}:${profile.level}:${profile.track}`;
  const updateTarget = (patch: (target: PathDoc) => void) => {
    patch(doc);
    if (doc.paths && doc.paths[activeKey]) patch(doc.paths[activeKey]);
  };

  const payload = parsed.data;
  const now = Date.now();
  let result: unknown;

  if (payload.kind === "quiz") {
    if (profile.domain !== payload.domain) return json({ message: "Switch to this track first." }, 400);
    if (payload.phase !== "foundations") {
      const entitlements = await getUserEntitlements(session.user.id);
      if (!entitlements.canAccessAllPhases && !entitlements.unlockedTracks.includes(payload.domain)) {
        return json({ message: "Upgrade your plan or unlock this track on /pricing to access phases beyond Foundations." }, 403);
      }
    }
    if (!canTakePhaseQuiz(profile, payload.phase, (doc.completed ?? {}) as never, doc.quizResults ?? {})) {
      return json({ message: "Complete the skills in this phase before taking the quiz." }, 403);
    }

    const formatted = formatPhaseQuiz(getPhaseQuiz(payload.domain, payload.phase), payload.mode);
    const hasEssay = formatted.some((q) => q.mode === "essay");
    let essayScoreByIndex = new Map<number, number>();
    if (hasEssay) {
      if (!payload.essayToken) return json({ message: "Essay grades must be verified first." }, 400);
      const verified = verifyEssayGrades(session.user.id, payload.essayToken);
      if (!verified) return json({ message: "Essay grading token expired or invalid. Please submit again." }, 400);
      essayScoreByIndex = new Map(verified.map((g) => [g.index, g.score]));
    }

    const score = formatted.reduce((sum, question, index) => {
      if (question.mode === "essay") return sum + (essayScoreByIndex.get(index) === 1 ? 1 : 0);
      return sum + (payload.answers[String(index)] === question.answer ? 1 : 0);
    }, 0);

    const total = formatted.length;
    const passed = quizPasses(score, total);
    const previous = doc.quizResults?.[payload.phase];
    const sameVersion = previous?.total === total && total === QUIZ_QUESTION_COUNT;
    const nextResult: QuizResult = {
      score: sameVersion && previous?.passed ? Math.max(previous.score, score) : score,
      total,
      passed: Boolean((sameVersion && previous?.passed) || passed),
      attempts: (previous?.attempts ?? 0) + 1,
      at: now,
    };

    updateTarget((target) => {
      target.quizResults = { ...(target.quizResults ?? {}), [payload.phase]: nextResult };
      target.activity = [
        { id: `quiz:${payload.phase}`, title: `${payload.phase} quiz`, at: now, kind: "quiz" as const },
        ...(target.activity ?? []).filter((item) => item.id !== `quiz:${payload.phase}`),
      ].slice(0, 50);
    });
    result = nextResult;
  } else if (payload.kind === "lab") {
    const skill = await getCatalogSkill(payload.skillId);
    if (!skill || !(doc.planIds ?? []).includes(payload.skillId)) {
      return json({ message: "This skill is not in your active plan." }, 400);
    }
    const lab = getPracticeLab(skill);
    let score = 0;
    let total = 1;
    if (lab.kind === "choice") {
      if (typeof payload.choice !== "number") return json({ message: "Select an option." }, 400);
      score = payload.choice === lab.answer ? 1 : 0;
      total = 1;
    } else if (lab.kind === "sequence") {
      if (!Array.isArray(payload.sequence) || payload.sequence.length !== lab.steps.length) {
        return json({ message: "Invalid sequence submission." }, 400);
      }
      score = payload.sequence.filter((step, idx) => step === lab.steps[idx]).length;
      total = lab.steps.length;
    } else {
      const cases = payload.qaCases ?? [];
      score = cases.filter((c) => c.scenario.trim().length >= 15 && c.expected.trim().length >= 10).length;
      total = 3;
    }

    const previous = doc.labResults?.[payload.skillId];
    const nextResult: PracticeLabResult = {
      bestScore: previous && previous.total === total ? Math.max(previous.bestScore, score) : score,
      total,
      attempts: (previous?.attempts ?? 0) + 1,
      completedAt: score === total ? now : previous?.completedAt ?? null,
      updatedAt: now,
    };

    updateTarget((target) => {
      target.labResults = { ...(target.labResults ?? {}), [payload.skillId]: nextResult };
      target.activity = [
        { id: `lab:${payload.skillId}`, title: `${skill.title} practice`, at: now, kind: "lab" as const },
        ...(target.activity ?? []).filter((item) => item.id !== `lab:${payload.skillId}`),
      ].slice(0, 50);
    });
    result = nextResult;
  } else {
    const skill = await getCatalogSkill(payload.skillId);
    if (!skill || !(doc.planIds ?? []).includes(payload.skillId)) {
      return json({ message: "This skill is not in your active plan." }, 400);
    }
    const sim = getWorkSimulation(payload.skillId, skill.domain);
    const passed = payload.choice === sim.best;
    const previous = doc.missionResults?.[payload.skillId];
    const nextResult: TrackMissionResult = {
      choice: payload.choice,
      passed: Boolean(previous?.passed || passed),
      attempts: (previous?.attempts ?? 0) + 1,
      at: now,
    };

    updateTarget((target) => {
      target.missionResults = { ...(target.missionResults ?? {}), [payload.skillId]: nextResult };
      target.activity = [
        { id: payload.skillId, title: `${skill.title} · track mission`, at: now, kind: "mission" as const },
        ...(target.activity ?? []).filter((item) => !(item.id === payload.skillId && item.kind === "mission")),
      ].slice(0, 50);
    });
    result = nextResult;
  }

  // Ensure phase_order import is used/valid if needed; keep clean.
  void PHASE_ORDER;

  const updated = await prisma.userData.update({
    where: { userId: session.user.id },
    data: { json: JSON.stringify(doc) },
    select: { updatedAt: true },
  });

  return json({ ok: true, result, version: updated.updatedAt.toISOString() });
}
