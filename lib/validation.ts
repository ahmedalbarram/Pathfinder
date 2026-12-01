import { z } from "zod";
import { DOMAIN_IDS } from "./types";

/** bcrypt ignores everything after 72 bytes, so longer passwords are rejected instead of silently truncated. */
export const MAX_PASSWORD_LENGTH = 72;
const MIN_PASSWORD_LENGTH = 8;

const email = z.string().trim().toLowerCase().email("Enter a valid email, like name@example.com.").max(254);
const newPassword = z
  .string()
  .min(MIN_PASSWORD_LENGTH, `Use at least ${MIN_PASSWORD_LENGTH} characters.`)
  .refine((v) => new TextEncoder().encode(v).length <= MAX_PASSWORD_LENGTH, "Use at most 72 characters.");
const evidenceUrl = z.string().trim().max(500).url().refine((value) => /^https?:\/\//i.test(value));

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Enter your name.").max(80),
  email,
  password: newPassword,
});
export const loginSchema = z.object({ email, password: z.string().min(1).max(200) });
export const forgotSchema = z.object({ email });
export const resetSchema = z.object({ token: z.string().min(20).max(200), password: newPassword });

const learnerProfileSchema = z
    .object({
      domain: z.enum(DOMAIN_IDS),
      level: z.enum(["beginner", "intermediate"]),
      hoursPerWeek: z.number().int().min(1).max(80),
      track: z.enum(["undecided", "soc", "pentest"]),
      placement: z.object({
        correct: z.number().int().min(0).max(3),
        total: z.literal(3),
        recommendedLevel: z.enum(["beginner", "intermediate"]),
        completedAt: z.number().int().nonnegative(),
      }).optional(),
    })
    .nullable();
const pathProgressSchema = z.object({
  profile: learnerProfileSchema,
  anchor: z.number().int().nonnegative(),
  planIds: z.array(z.string().max(80)).max(300),
  completed: z
    .record(z.string().max(80), z.object({
      note: z.string().max(4000),
      at: z.number().int().nonnegative(),
      githubUrl: evidenceUrl.optional(),
      demoUrl: evidenceUrl.optional(),
      checklist: z.array(z.boolean()).max(20).optional(),
      projectLinksVerified: z.boolean().optional(),
      portfolioVisible: z.boolean().optional(),
      projectOptionId: z.string().max(80).optional(),
      projectReview: z.string().max(3000).optional(),
      humanReviewRequested: z.boolean().optional(),
      humanReview: z.string().max(3000).optional(),
      humanReviewAt: z.number().int().nonnegative().optional(),
    }))
    .refine((r) => Object.keys(r).length <= 300),
  quizResults: z
    .record(
      z.enum(["foundations", "practice", "specialization", "portfolio"]),
      z.object({
        score: z.number().int().min(0).max(20),
        total: z.number().int().min(1).max(20),
        passed: z.boolean(),
        attempts: z.number().int().min(1).max(1000),
        at: z.number().int().nonnegative(),
      }).refine((result) => result.score <= result.total),
    )
    .refine((r) => Object.keys(r).length <= 4)
    .optional()
    .default({}),
  drafts: z.record(z.string().max(80), z.object({
    note: z.string().max(4000),
    githubUrl: z.string().max(500),
    demoUrl: z.string().max(500),
    checklist: z.array(z.boolean()).max(20),
    projectLinksVerified: z.boolean().optional(),
    updatedAt: z.number().int().nonnegative(),
    projectOptionId: z.string().max(80).optional(),
    projectStage: z.enum(["idea", "draft", "review", "delivery"]).optional(),
    projectReview: z.string().max(3000).optional(),
  })).refine((drafts) => Object.keys(drafts).length <= 300).optional().default({}),
  savedSkillIds: z.array(z.string().max(80)).max(300).optional().default([]),
  skillNotes: z.record(z.string().max(80), z.string().max(4000)).refine((notes) => Object.keys(notes).length <= 300).optional().default({}),
  activity: z.array(z.object({ id: z.string().max(100), title: z.string().max(150), at: z.number().int().nonnegative(), kind: z.enum(["skill", "quiz", "lab", "mission"]) })).max(50).optional().default([]),
  labResults: z.record(z.string().max(80), z.object({ bestScore: z.number().int().min(0).max(100), total: z.number().int().min(1).max(100), attempts: z.number().int().min(1).max(10000), completedAt: z.number().int().nonnegative().nullable(), updatedAt: z.number().int().nonnegative() }).refine((result) => result.bestScore <= result.total)).refine((results) => Object.keys(results).length <= 300).optional().default({}),
  missionResults: z.record(z.string().max(80), z.object({ choice: z.number().int().min(0).max(2), passed: z.boolean(), attempts: z.number().int().min(1).max(10000), at: z.number().int().nonnegative() })).refine((results) => Object.keys(results).length <= 300).optional().default({}),
  triedResources: z.array(z.string().max(1600)).max(1000).optional().default([]),
});

/** What the client may store as a learner's progress. Anything else is rejected. */
export const progressSchema = pathProgressSchema.extend({
  paths: z.record(z.string().max(200), pathProgressSchema).refine((paths) => Object.keys(paths).length <= 100).optional(),
  activePathKey: z.string().max(200).nullable().optional(),
});
export type ProgressData = z.infer<typeof progressSchema>;
