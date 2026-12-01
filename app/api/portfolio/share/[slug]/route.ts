import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { PROJECTS } from "@/lib/content/projects";
import { getSkill } from "@/lib/content";
import { SKILLS } from "@/lib/content";
import { selectSkills, orderSkills } from "@/lib/roadmap";
import { DOMAINS } from "@/lib/config";
import type { PhaseId, PracticeLabResult, Profile, QuizResult, TrackMissionResult } from "@/lib/types";

export const runtime = "nodejs";

export async function GET(_req: Request, { params }: { params: { slug: string } }) {
  const row = await prisma.userData.findUnique({ where: { portfolioSlug: params.slug }, include: { user: { include: { profile: true } } } });
  if (!row?.portfolioPublic) return NextResponse.json({ message: "Portfolio not found." }, { status: 404 });
type SavedCompletion = { note?: string; at?: number; githubUrl?: string; demoUrl?: string; checklist?: boolean[]; portfolioVisible?: boolean; projectOptionId?: string };
let saved: { profile?: Profile | null; completed?: Record<string, SavedCompletion>; quizResults?: Partial<Record<PhaseId, QuizResult>>; labResults?: Record<string, PracticeLabResult>; missionResults?: Record<string, TrackMissionResult>; paths?: Record<string, { profile?: Profile; completed?: Record<string, SavedCompletion>; quizResults?: Partial<Record<PhaseId, QuizResult>>; labResults?: Record<string, PracticeLabResult>; missionResults?: Record<string, TrackMissionResult> }> };
  try { saved = JSON.parse(row.json); } catch { return NextResponse.json({ message: "Portfolio not found." }, { status: 404 }); }
  const progressPaths = Object.entries(saved.paths ?? {}).flatMap(([key, path]) => path.profile ? [{ key, profile: path.profile, completed: path.completed ?? {}, quizResults: path.quizResults ?? {}, labResults: path.labResults ?? {}, missionResults: path.missionResults ?? {} }] : []);
  if (progressPaths.length === 0 && saved.profile) progressPaths.push({ key: `${saved.profile.domain}:${saved.profile.level}:${saved.profile.track}`, profile: saved.profile, completed: saved.completed ?? {}, quizResults: saved.quizResults ?? {}, labResults: saved.labResults ?? {}, missionResults: saved.missionResults ?? {} });
  const passport = progressPaths.flatMap(({ key, profile: pathProfile, completed, quizResults, labResults, missionResults }) => orderSkills(selectSkills(SKILLS, pathProfile)).flatMap((skill) => {
    const evidence = completed[skill.id];
    if (!evidence || !evidence.portfolioVisible) return [];
    const option = skill.project?.options.find((item) => item.id === evidence.projectOptionId) ?? skill.project?.options[0];
    const lab = labResults[skill.id];
    const quiz = quizResults[skill.phase];
    return [{ id: `${key}:${skill.id}`, title: skill.title, outcome: skill.outcome ?? skill.summary, track: DOMAINS[pathProfile.domain].title, phase: skill.phase, hours: skill.hours, completedAt: evidence.at ?? 0, note: evidence.note ?? "", githubUrl: evidence.githubUrl ?? null, demoUrl: evidence.demoUrl ?? null, criteria: option?.checklist.map((label, index) => ({ label, complete: Boolean(evidence.checklist?.[index]) })) ?? [], quiz: quiz?.passed ? { score: quiz.score, total: quiz.total } : null, practice: lab ? { score: lab.bestScore, total: lab.total } : null, mission: missionResults[skill.id] ? { passed: missionResults[skill.id].passed, attempts: missionResults[skill.id].attempts } : null }];
  }));
  const projects = progressPaths.flatMap(({ key, completed }) => Object.entries(completed).flatMap(([id, completion]) => {
    const skill = getSkill(id);
    if (!skill?.project || !PROJECTS[id] || !completion.portfolioVisible) return [];
    return [{ id: `${key}:${id}`, title: skill.project.title, summary: skill.project.summary, track: DOMAINS[skill.domain].title, note: completion.note ?? "", githubUrl: completion.githubUrl ?? null, demoUrl: completion.demoUrl ?? null, checklist: skill.project.checklist.map((label, index) => ({ label, complete: Boolean(completion.checklist?.[index]) })) }];
  }));
  const profile = row.user.profile;
  const socialLinks = profile?.shareSocials ? [
    ...(profile.linkedin ? [{ label: "LinkedIn", url: profile.linkedin }] : []),
    ...(JSON.parse(profile.socialLinks) as { label: string; url: string }[]),
  ] : [];
  const certificates = progressPaths.flatMap(({ key, profile: pathProfile, completed }) => {
    const plan = orderSkills(selectSkills(SKILLS, pathProfile));
    const projectSkills = plan.filter((skill) => skill.project);
    const allSkillsDone = plan.length > 0 && plan.every((skill) => Boolean(completed[skill.id]));
    const projectsDone = projectSkills.length > 0 && projectSkills.every((skill) => {
      const evidence = completed[skill.id];
      return Boolean(evidence && evidence.checklist?.length === skill.project!.checklist.length && evidence.checklist.every(Boolean) && (evidence.githubUrl || evidence.demoUrl));
    });
    if (!allSkillsDone || !projectsDone) return [];
    const completedAt = Math.max(...plan.map((skill) => completed[skill.id].at ?? 0));
    return [{ id: key, certificate: { recipient: profile?.fullName ?? row.portfolioName ?? "Pathfinder learner", trackTitle: DOMAINS[pathProfile.domain].title, summary: DOMAINS[pathProfile.domain].blurb, hours: plan.reduce((total, skill) => total + skill.hours, 0), completedAt, credentialId: `PF-${pathProfile.domain.toUpperCase()}-${new Date(completedAt).getUTCFullYear()}-${row.userId.slice(-6).toUpperCase()}` } }];
  });
  return NextResponse.json({ displayName: profile?.fullName ?? row.portfolioName ?? "Pathfinder learner", photoData: profile?.photoData ?? row.user.image ?? null, socialLinks, passport, projects, certificates });
}
