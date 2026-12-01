import { QUIZZES, QUIZ_QUESTION_COUNT } from "./content/quizzes";
import { SKILLS } from "./content";
import { selectSkills } from "./roadmap";
import { PHASES } from "./types";
import type { Completion, PhaseId, Profile, QuizResult, Skill } from "./types";

export const QUIZ_PASS_FRACTION = 2 / 3;
export const quizPasses = (score: number, total: number) => total > 0 && score / total >= QUIZ_PASS_FRACTION;

export function courseSkills(profile: Profile): Skill[] {
  return selectSkills(SKILLS, profile);
}

export function activePhases(profile: Profile): typeof PHASES[number][] {
  const phases = new Set(courseSkills(profile).map((skill) => skill.phase));
  return PHASES.filter((phase) => phases.has(phase.id));
}

export function phaseSkills(profile: Profile, phase: PhaseId): Skill[] {
  return courseSkills(profile).filter((skill) => skill.phase === phase);
}

export function phaseUnlocked(profile: Profile, phase: PhaseId, results: Partial<Record<PhaseId, QuizResult>>): boolean {
  const phases = activePhases(profile);
  const index = phases.findIndex((item) => item.id === phase);
  if (index < 0) return false;
  return phases.slice(0, index).every((item) => results[item.id]?.passed === true && results[item.id]?.total === QUIZ_QUESTION_COUNT);
}

export function phaseSkillsComplete(
  profile: Profile,
  phase: PhaseId,
  completed: Record<string, Completion>,
): boolean {
  const skills = phaseSkills(profile, phase);
  return skills.length > 0 && skills.every((skill) => Boolean(completed[skill.id]));
}

export function canTakePhaseQuiz(
  profile: Profile,
  phase: PhaseId,
  completed: Record<string, Completion>,
  results: Partial<Record<PhaseId, QuizResult>>,
): boolean {
  return phaseUnlocked(profile, phase, results) && phaseSkillsComplete(profile, phase, completed) && QUIZZES[profile.domain][phase].length > 0;
}
