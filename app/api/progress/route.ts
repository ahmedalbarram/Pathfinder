import { auth } from "@/auth";
import { firstIssue, json, readJson } from "@/lib/api";
import { prisma } from "@/lib/db";
import { extractActiveDomains, getUserEntitlements } from "@/lib/pricing";
import { progressSchema, type ProgressData } from "@/lib/validation";

export const runtime = "nodejs";

type PathSlice = Pick<ProgressData, "quizResults" | "labResults" | "missionResults">;

function sanitizeAssessments(incoming: PathSlice, existing?: Partial<PathSlice>): PathSlice {
  const prevQuiz = existing?.quizResults ?? {};
  const nextQuiz: PathSlice["quizResults"] = {};
  for (const [phase, val] of Object.entries(incoming.quizResults ?? {}) as Array<[keyof NonNullable<PathSlice["quizResults"]>, NonNullable<PathSlice["quizResults"]>[keyof NonNullable<PathSlice["quizResults"]>]]>) {
    if (!val) continue;
    const prev = prevQuiz[phase];
    if (prev) nextQuiz[phase] = prev;
  }

  const prevLabs = existing?.labResults ?? {};
  const nextLabs: PathSlice["labResults"] = {};
  for (const [id, val] of Object.entries(incoming.labResults ?? {})) {
    if (!val) continue;
    const prev = prevLabs[id];
    if (prev) nextLabs[id] = prev;
  }

  const prevMissions = existing?.missionResults ?? {};
  const nextMissions: PathSlice["missionResults"] = {};
  for (const [id, val] of Object.entries(incoming.missionResults ?? {})) {
    if (!val) continue;
    const prev = prevMissions[id];
    if (prev) nextMissions[id] = prev;
  }

  return { quizResults: nextQuiz, labResults: nextLabs, missionResults: nextMissions };
}

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) return json({ message: "Not signed in." }, 401);
  const row = await prisma.userData.findUnique({ where: { userId: session.user.id } });
  return json({
    data: row ? JSON.parse(row.json) : null,
    version: row ? row.updatedAt.toISOString() : null,
  });
}

export async function PUT(req: Request) {
  const session = await auth();
  if (!session?.user?.id) return json({ message: "Not signed in." }, 401);

  const rawBody = await readJson(req);
  if (rawBody && JSON.stringify(rawBody).length > 200_000) return json({ message: "Too large." }, 413);

  let expectedVersion: string | null | undefined;
  let candidate = rawBody;
  if (rawBody && typeof rawBody === "object" && !Array.isArray(rawBody) && "expectedVersion" in rawBody) {
    const { expectedVersion: ev, ...rest } = rawBody as Record<string, unknown> & { expectedVersion?: unknown };
    expectedVersion = typeof ev === "string" || ev === null ? ev : undefined;
    candidate = rest;
  }

  const parsed = progressSchema.safeParse(candidate);
  if (!parsed.success) return json(firstIssue(parsed.error), 400);

  const userId = session.user.id;
  const [existingRow, entitlements] = await Promise.all([
    prisma.userData.findUnique({ where: { userId } }),
    getUserEntitlements(userId),
  ]);

  if (!entitlements.isUnlimited && entitlements.planId !== "career_plus") {
    const requestedDomains = extractActiveDomains(JSON.stringify(parsed.data));
    const existingDomains = existingRow ? extractActiveDomains(existingRow.json) : [];
    const newlyAddedDomains = requestedDomains.filter(
      (d) => !existingDomains.includes(d) && !entitlements.unlockedTracks.includes(d),
    );
    const nonUnlockedTotal = new Set(
      [...existingDomains.slice(0, entitlements.trackLimit), ...requestedDomains].filter(
        (d) => !entitlements.unlockedTracks.includes(d),
      ),
    );
    if (newlyAddedDomains.length > 0 && nonUnlockedTotal.size > entitlements.trackLimit) {
      return json(
        {
          message: "You reached the track limit for your current plan. Upgrade on Pricing to unlock more tracks.",
          upgradeUrl: "/pricing",
        },
        403,
      );
    }
  }

  if (existingRow && expectedVersion !== undefined && expectedVersion !== existingRow.updatedAt.toISOString()) {
    return json({
      message: "Progress was updated in another session.",
      data: JSON.parse(existingRow.json),
      version: existingRow.updatedAt.toISOString(),
    }, 409);
  }

  let dataToSave: ProgressData = parsed.data;
  if (existingRow) {
    try {
      const existingDoc = JSON.parse(existingRow.json) as ProgressData;
      const topSanitized = sanitizeAssessments(dataToSave, existingDoc);
      const nextPaths = dataToSave.paths
        ? Object.fromEntries(
            Object.entries(dataToSave.paths).map(([key, pathVal]) => [
              key,
              { ...pathVal, ...sanitizeAssessments(pathVal, existingDoc.paths?.[key]) },
            ]),
          )
        : undefined;
      dataToSave = { ...dataToSave, ...topSanitized, ...(nextPaths ? { paths: nextPaths } : {}) };
    } catch {
      // If existing JSON was corrupted, fall back to parsed data.
    }
  } else {
    // First-time upload: never accept pre-forged quiz/lab/mission passes from client.
    const empty = { quizResults: {}, labResults: {}, missionResults: {} };
    const nextPaths = dataToSave.paths
      ? Object.fromEntries(Object.entries(dataToSave.paths).map(([key, pathVal]) => [key, { ...pathVal, ...empty }]))
      : undefined;
    dataToSave = { ...dataToSave, ...empty, ...(nextPaths ? { paths: nextPaths } : {}) };
  }

  const next = JSON.stringify(dataToSave);
  const saved = await prisma.userData.upsert({
    where: { userId },
    create: { userId, json: next },
    update: { json: next },
    select: { updatedAt: true },
  });

  return json({ ok: true, version: saved.updatedAt.toISOString() });
}
