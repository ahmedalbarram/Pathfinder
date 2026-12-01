export const PHASES = [
  { id: "foundations", title: "Foundations", blurb: "Build the core knowledge you will use throughout this learning path." },
  { id: "practice", title: "Hands-on practice", blurb: "Turn concepts into skills with real labs." },
  { id: "specialization", title: "Specialization", blurb: "Go deeper in the direction that fits you." },
  { id: "portfolio", title: "Portfolio", blurb: "Create proof of what you can do." },
] as const;

export type PhaseId = (typeof PHASES)[number]["id"];
export const PHASE_ORDER: PhaseId[] = PHASES.map((p) => p.id);

export const DOMAIN_IDS = ["cybersecurity", "web", "data", "cloud", "design", "mobile", "genai", "gamedev", "qa", "dataengineering", "itsupport", "networkengineering", "embedded", "productmanagement", "businessanalysis", "digitalmarketing", "graphicdesign", "videoediting", "humanresources", "projectmanagement", "grc", "databaseadmin", "technicalwriting", "threed", "blockchain", "mlops", "automation", "robotics", "spatial", "solutionseng"] as const;
export type DomainId = (typeof DOMAIN_IDS)[number];

export type ResourceKind = "video" | "course" | "lab" | "docs" | "book";
export type ResourceCost = "free" | "freemium" | "paid";
export type ResourceLevel = "beginner" | "intermediate" | "advanced" | "all";
export type ResourceLanguage = "ar" | "en" | "other";

export interface Resource {
  title: string;
  url: string;
  kind: ResourceKind;
  cost: ResourceCost;
  /** Content language, level and estimated study time when known from the source. */
  language?: ResourceLanguage;
  level?: ResourceLevel;
  durationMinutes?: number;
  /** ISO date of the last manual check, or null if it has never been verified. */
  lastVerified: string | null;
}

/** core: always included in its domain · soc / pentest: cybersecurity specializations · explore: shown to undecided security learners. */
export type SkillTrack = "core" | "soc" | "pentest" | "explore";

export interface Skill {
  id: string;
  domain: DomainId;
  title: string;
  summary: string;
  /** What the learner can do after finishing this skill. */
  outcome?: string;
  /** Concrete topics to cover, in teaching order. */
  topics?: string[];
  hours: number;
  phase: PhaseId;
  track: SkillTrack;
  /** Skipped for learners who already know the basics. */
  foundational?: boolean;
  prerequisites: string[];
  resources: Resource[];
  /** Acceptance criteria for a portfolio assignment attached to this skill. */
  project?: ProjectBrief;
}

export interface ProjectBrief {
  title: string;
  summary: string;
  checklist: string[];
  options: ProjectOption[];
}

export interface ProjectOption {
  id: string;
  title: string;
  summary: string;
  checklist: string[];
  hints: string[];
}

export type Level = "beginner" | "intermediate";
export type TrackChoice = "undecided" | "soc" | "pentest";

export interface Profile {
  domain: DomainId;
  level: Level;
  hoursPerWeek: number;
  track: TrackChoice;
  placement?: {
    correct: number;
    total: number;
    recommendedLevel: Level;
    completedAt: number;
  };
}

export interface PlanItem {
  skillId: string;
  startWeek: number;
  endWeek: number;
}

export interface Plan {
  items: PlanItem[];
  totalWeeks: number;
  totalHours: number;
}

export type SkillStatus = "done" | "late" | "current" | "upcoming";

export interface Completion {
  note: string;
  at: number;
  githubUrl?: string;
  demoUrl?: string;
  checklist?: boolean[];
  projectLinksVerified?: boolean;
  portfolioVisible?: boolean;
  projectOptionId?: string;
  projectReview?: string;
  humanReviewRequested?: boolean;
  humanReview?: string;
  humanReviewAt?: number;
}

export interface ProjectDraft {
  note: string;
  githubUrl: string;
  demoUrl: string;
  checklist: boolean[];
  projectLinksVerified?: boolean;
  updatedAt: number;
  projectOptionId?: string;
  projectStage?: "idea" | "draft" | "review" | "delivery";
  projectReview?: string;
}

export interface LearningActivity {
  id: string;
  title: string;
  at: number;
  kind: "skill" | "quiz" | "lab" | "mission";
}

export interface QuizResult {
  score: number;
  total: number;
  passed: boolean;
  attempts: number;
  at: number;
}

export interface PracticeLabResult {
  bestScore: number;
  total: number;
  attempts: number;
  completedAt: number | null;
  updatedAt: number;
}

export interface TrackMissionResult {
  choice: number;
  passed: boolean;
  attempts: number;
  at: number;
}
