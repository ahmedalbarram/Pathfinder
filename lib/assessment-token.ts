import { createHmac, timingSafeEqual } from "node:crypto";

export type GradedEssay = { index: number; score: number; feedback: string };

function secret(): string {
  return process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET || "pathfinder-dev-assessment-secret";
}

function signPayload(payload: string): string {
  return createHmac("sha256", secret()).update(payload).digest("hex");
}

export function signEssayGrades(userId: string, grades: GradedEssay[], ttlMs = 15 * 60_000): { payload: string; sig: string } {
  const payload = JSON.stringify({ userId, grades, exp: Date.now() + ttlMs });
  return { payload, sig: signPayload(payload) };
}

export function verifyEssayGrades(userId: string, token: { payload: string; sig: string }): GradedEssay[] | null {
  try {
    const expected = Buffer.from(signPayload(token.payload), "hex");
    const actual = Buffer.from(token.sig, "hex");
    if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return null;
    const parsed = JSON.parse(token.payload) as { userId?: string; grades?: GradedEssay[]; exp?: number };
    if (parsed.userId !== userId || typeof parsed.exp !== "number" || parsed.exp < Date.now()) return null;
    if (!Array.isArray(parsed.grades)) return null;
    return parsed.grades;
  } catch {
    return null;
  }
}
