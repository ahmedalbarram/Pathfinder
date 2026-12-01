"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { allSkills, getSkill } from "./content";
import { orderSkills, selectSkills } from "./roadmap";
import { canTakePhaseQuiz, phaseUnlocked, quizPasses } from "./course-progress";
import { QUIZ_QUESTION_COUNT } from "./content/quizzes";
import { PHASE_ORDER } from "./types";
import type { Completion, LearningActivity, PhaseId, PracticeLabResult, Profile, ProjectDraft, QuizResult, Skill, TrackMissionResult } from "./types";

export interface PathProgress {
  profile: Profile;
  anchor: number;
  planIds: string[];
  completed: Record<string, Completion>;
  quizResults: Partial<Record<PhaseId, QuizResult>>;
  drafts: Record<string, ProjectDraft>;
  savedSkillIds: string[];
  skillNotes: Record<string, string>;
  activity: LearningActivity[];
  labResults: Record<string, PracticeLabResult>;
  missionResults: Record<string, TrackMissionResult>;
  triedResources: string[];
}

interface State {
  /** Active path fields retained for existing learning components. */
  profile: Profile | null;
  anchor: number;
  planIds: string[];
  completed: Record<string, Completion>;
  quizResults: Partial<Record<PhaseId, QuizResult>>;
  drafts: Record<string, ProjectDraft>;
  savedSkillIds: string[];
  skillNotes: Record<string, string>;
  activity: LearningActivity[];
  labResults: Record<string, PracticeLabResult>;
  missionResults: Record<string, TrackMissionResult>;
  triedResources: string[];
  paths: Record<string, PathProgress>;
  activePathKey: string | null;
  startPlan: (profile: Profile) => void;
  selectPath: (key: string) => void;
  complete: (id: string, completion: Omit<Completion, "at">) => void;
  updateCompletion: (id: string, patch: Partial<Completion>) => void;
  updatePathCompletion: (key: string, id: string, patch: Partial<Completion>) => void;
  saveDraft: (id: string, draft: ProjectDraft) => void;
  removeDraft: (id: string) => void;
  toggleSavedSkill: (id: string) => void;
  setSkillNote: (id: string, note: string) => void;
  undo: (id: string) => void;
  recordQuizResult: (phase: PhaseId, score: number, total: number) => boolean;
  recordPracticeResult: (skillId: string, score: number, total: number) => void;
  recordMissionResult: (skillId: string, choice: number, passed: boolean) => void;
  toggleTriedResource: (key: string) => void;
  reschedule: () => void;
  resetCurrent: () => void;
  reset: () => void;
}

export const fullPlan = (profile: Profile): Skill[] => orderSkills(selectSkills(allSkills(), profile));
export const pathKey = (profile: Profile) => `${profile.domain}:${profile.level}:${profile.track}`;

function activeSnapshot(state: Pick<State, "profile" | "anchor" | "planIds" | "completed" | "quizResults" | "drafts" | "savedSkillIds" | "skillNotes" | "activity" | "labResults" | "missionResults" | "triedResources">): PathProgress | null {
  return state.profile ? { profile: state.profile, anchor: state.anchor, planIds: state.planIds, completed: state.completed, quizResults: state.quizResults, drafts: state.drafts, savedSkillIds: state.savedSkillIds, skillNotes: state.skillNotes, activity: state.activity, labResults: state.labResults, missionResults: state.missionResults ?? {}, triedResources: state.triedResources ?? [] } : null;
}

function withActive(state: State, patch: Partial<PathProgress>) {
  if (!state.profile) return patch;
  const next = { ...activeSnapshot(state)!, ...patch };
  const key = state.activePathKey ?? pathKey(state.profile);
  return { ...next, activePathKey: key, paths: { ...state.paths, [key]: next } };
}

const initialData = {
  profile: null,
  anchor: Date.now(),
  planIds: [] as string[],
  completed: {} as Record<string, Completion>,
  quizResults: {} as Partial<Record<PhaseId, QuizResult>>,
  drafts: {} as Record<string, ProjectDraft>,
  savedSkillIds: [] as string[],
  skillNotes: {} as Record<string, string>,
  activity: [] as LearningActivity[],
  labResults: {} as Record<string, PracticeLabResult>,
  missionResults: {} as Record<string, TrackMissionResult>,
  triedResources: [] as string[],
  paths: {} as Record<string, PathProgress>,
  activePathKey: null as string | null,
};

/**
 * Local multi-track progress. The top-level progress fields mirror the selected path so existing
 * lesson, quiz and dashboard components operate on whichever path the learner opened.
 */
export const useStore = create<State>()(
  persist(
    (set, get) => ({
      ...initialData,
      startPlan: (profile) => set((state) => {
        const paths = { ...state.paths };
        const current = activeSnapshot(state);
        const currentKey = state.activePathKey ?? (state.profile ? pathKey(state.profile) : null);
        if (current && currentKey) paths[currentKey] = current;
        const key = pathKey(profile);
        const existing = paths[key];
        if (existing) return { ...existing, missionResults: existing.missionResults ?? {}, triedResources: existing.triedResources ?? [], paths, activePathKey: key };
        const created: PathProgress = { profile, anchor: Date.now(), planIds: fullPlan(profile).map((skill) => skill.id), completed: {}, quizResults: {}, drafts: {}, savedSkillIds: [], skillNotes: {}, activity: [], labResults: {}, missionResults: {}, triedResources: [] };
        return { ...created, paths: { ...paths, [key]: created }, activePathKey: key };
      }),
      selectPath: (key) => set((state) => {
        const current = activeSnapshot(state);
        const currentKey = state.activePathKey ?? (state.profile ? pathKey(state.profile) : null);
        const selected = state.paths[key];
        if (!selected) return {};
        return { ...(current && currentKey ? { paths: { ...state.paths, [currentKey]: current } } : {}), ...selected, missionResults: selected.missionResults ?? {}, triedResources: selected.triedResources ?? [], activePathKey: key };
      }),
      complete: (id, completion) => set((state) => {
        const skill = getSkill(id);
        if (!state.profile || !skill || skill.domain !== state.profile.domain || !state.planIds.includes(id) || !phaseUnlocked(state.profile, skill.phase, state.quizResults)) return {};
        const { [id]: _draft, ...drafts } = state.drafts;
        void _draft;
        const at = Date.now();
        return withActive(state, { completed: { ...state.completed, [id]: { ...completion, at } }, drafts, activity: [{ id, title: skill.title, at, kind: "skill" as const }, ...state.activity.filter((item) => item.id !== id)].slice(0, 50) });
      }),
      updateCompletion: (id, patch) => set((state) => state.completed[id] ? withActive(state, { completed: { ...state.completed, [id]: { ...state.completed[id], ...patch } } }) : {}),
      updatePathCompletion: (key, id, patch) => set((state) => {
        const path = state.paths[key] ?? (state.profile && pathKey(state.profile) === key ? activeSnapshot(state) : null);
        const completion = path?.completed[id];
        if (!path || !completion) return {};
        const nextPath = { ...path, completed: { ...path.completed, [id]: { ...completion, ...patch } } };
        const paths = { ...state.paths, [key]: nextPath };
        const isActive = state.activePathKey === key || (!state.activePathKey && state.profile && pathKey(state.profile) === key);
        return isActive ? { ...nextPath, paths, activePathKey: key } : { paths };
      }),
      saveDraft: (id, draft) => set((state) => withActive(state, { drafts: { ...state.drafts, [id]: draft } })),
      removeDraft: (id) => set((state) => { const { [id]: _draft, ...drafts } = state.drafts; void _draft; return withActive(state, { drafts }); }),
      toggleSavedSkill: (id) => set((state) => withActive(state, { savedSkillIds: state.savedSkillIds.includes(id) ? state.savedSkillIds.filter((savedId) => savedId !== id) : [...state.savedSkillIds, id] })),
      setSkillNote: (id, note) => set((state) => withActive(state, { skillNotes: { ...state.skillNotes, [id]: note.slice(0, 4000) } })),
      undo: (id) => set((state) => {
        const { [id]: _removed, ...rest } = state.completed;
        void _removed;
        const ids = state.profile ? fullPlan(state.profile).map((skill) => skill.id) : [];
        const quizResults = { ...state.quizResults };
        const skill = getSkill(id);
        if (state.profile && skill?.domain === state.profile.domain) {
          const phaseIndex = PHASE_ORDER.indexOf(skill.phase);
          for (const phase of PHASE_ORDER.slice(phaseIndex)) delete quizResults[phase];
        }
        return withActive(state, { completed: rest, planIds: ids.filter((key) => !rest[key]), quizResults });
      }),
      recordQuizResult: (phase, score, total) => {
        const state = get();
        if (!Number.isInteger(score) || !Number.isInteger(total) || total < 1 || score < 0 || score > total) return false;
        if (!state.profile || !canTakePhaseQuiz(state.profile, phase, state.completed, state.quizResults)) return false;
        const passed = quizPasses(score, total);
        const previous = state.quizResults[phase];
        const sameVersion = previous?.total === total && total === QUIZ_QUESTION_COUNT;
        const result: QuizResult = { score: sameVersion && previous?.passed ? Math.max(previous.score, score) : score, total, passed: Boolean((sameVersion && previous?.passed) || passed), attempts: (previous?.attempts ?? 0) + 1, at: Date.now() };
        set((current) => withActive(current, { quizResults: { ...current.quizResults, [phase]: result }, activity: [{ id: `quiz:${phase}`, title: `${phase} quiz`, at: result.at, kind: "quiz" as const }, ...current.activity.filter((item) => item.id !== `quiz:${phase}`)].slice(0, 50) }));
        return result.passed;
      },
      recordPracticeResult: (skillId, score, total) => set((state) => {
        if (!state.profile || !state.planIds.includes(skillId) || !Number.isInteger(score) || !Number.isInteger(total) || total < 1 || score < 0 || score > total) return {};
        const previous = state.labResults[skillId];
        const now = Date.now();
        const activityId = `lab:${skillId}`;
        const skill = getSkill(skillId);
        return withActive(state, {
          labResults: { ...state.labResults, [skillId]: { bestScore: previous && previous.total === total ? Math.max(previous.bestScore, score) : score, total, attempts: (previous?.attempts ?? 0) + 1, completedAt: score === total ? now : previous?.completedAt ?? null, updatedAt: now } },
          activity: [{ id: activityId, title: `${skill?.title ?? skillId} practice`, at: now, kind: "lab" as const }, ...state.activity.filter((item) => item.id !== activityId)].slice(0, 50),
        });
      }),
      recordMissionResult: (skillId, choice, passed) => set((state) => {
        if (!state.profile || !state.planIds.includes(skillId) || !Number.isInteger(choice) || choice < 0) return {};
        const previous = (state.missionResults ?? {})[skillId];
        const now = Date.now();
        const skill = getSkill(skillId);
        return withActive(state, {
          missionResults: { ...(state.missionResults ?? {}), [skillId]: { choice, passed: Boolean(previous?.passed || passed), attempts: (previous?.attempts ?? 0) + 1, at: now } },
          activity: [{ id: skillId, title: `${skill?.title ?? skillId} · track mission`, at: now, kind: "mission" as const }, ...state.activity.filter((item) => !(item.id === skillId && item.kind === "mission"))].slice(0, 50),
        });
      }),
      toggleTriedResource: (key) => set((state) => {
        if (!key || key.length > 1600) return {};
        const current = state.triedResources ?? [];
        const triedResources = current.includes(key) ? current.filter((value) => value !== key) : [...current, key].slice(-1000);
        return withActive(state, { triedResources });
      }),
      reschedule: () => {
        const { profile, completed } = get();
        if (!profile) return;
        set((state) => withActive(state, { anchor: Date.now(), planIds: fullPlan(profile).map((skill) => skill.id).filter((id) => !completed[id]) }));
      },
      resetCurrent: () => set((state) => {
        const currentKey = state.activePathKey;
        if (!currentKey) return { ...initialData, anchor: Date.now() };
        const paths = { ...state.paths };
        delete paths[currentKey];
        const nextKey = Object.keys(paths)[0];
        return nextKey ? { ...paths[nextKey], paths, activePathKey: nextKey } : { ...initialData, anchor: Date.now() };
      }),
      reset: () => set({ ...initialData, anchor: Date.now() }),
    }),
    {
      name: "pathfinder-v2",
      version: 8,
      migrate: (persistedState) => {
        const old = persistedState as Partial<State>;
        if (old.paths && old.activePathKey) {
          const paths = Object.fromEntries(Object.entries(old.paths).map(([key, path]) => [key, { ...path, drafts: path.drafts ?? {}, savedSkillIds: path.savedSkillIds ?? [], skillNotes: path.skillNotes ?? {}, activity: path.activity ?? [], labResults: path.labResults ?? {}, missionResults: path.missionResults ?? {}, triedResources: path.triedResources ?? [] }]));
          const active = old.activePathKey ? paths[old.activePathKey] : undefined;
          return { ...old, paths, drafts: old.drafts ?? active?.drafts ?? {}, savedSkillIds: old.savedSkillIds ?? active?.savedSkillIds ?? [], skillNotes: old.skillNotes ?? active?.skillNotes ?? {}, activity: old.activity ?? active?.activity ?? [], labResults: old.labResults ?? active?.labResults ?? {}, missionResults: old.missionResults ?? active?.missionResults ?? {}, triedResources: old.triedResources ?? active?.triedResources ?? [] } as State;
        }
        const paths = { ...(old.paths ?? {}) };
        if (old.profile) {
          const key = pathKey(old.profile);
          paths[key] = { profile: old.profile, anchor: old.anchor ?? Date.now(), planIds: old.planIds ?? fullPlan(old.profile).map((skill) => skill.id), completed: old.completed ?? {}, quizResults: old.quizResults ?? {}, drafts: old.drafts ?? {}, savedSkillIds: old.savedSkillIds ?? [], skillNotes: old.skillNotes ?? {}, activity: old.activity ?? [], labResults: old.labResults ?? {}, missionResults: old.missionResults ?? {}, triedResources: old.triedResources ?? [] };
          return { ...old, ...paths[key], paths, activePathKey: key } as State;
        }
        return { ...initialData, ...old, drafts: old.drafts ?? {}, savedSkillIds: old.savedSkillIds ?? [], skillNotes: old.skillNotes ?? {}, activity: old.activity ?? [], labResults: old.labResults ?? {}, missionResults: old.missionResults ?? {}, triedResources: old.triedResources ?? [], paths, activePathKey: null } as State;
      },
    },
  ),
);

export const skillsFor = (ids: string[]): Skill[] => ids.map((id) => getSkill(id)).filter((skill): skill is Skill => Boolean(skill));
