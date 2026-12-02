import { prisma } from "@/lib/db";
import { SKILLS } from "@/lib/content";
import type { Resource, Skill } from "@/lib/types";

export type EditableResource = Resource & { hidden?: boolean };
export type EditableSkillContent = {
  title: string;
  summary: string;
  outcome: string;
  hours: number;
  phase: Skill["phase"];
  topics: string[];
  resources: EditableResource[];
};

export function editableSkillContent(skill: Skill): EditableSkillContent {
  return {
    title: skill.title,
    summary: skill.summary,
    outcome: skill.outcome ?? "",
    hours: skill.hours,
    phase: skill.phase,
    topics: skill.topics ?? [],
    resources: skill.resources.map((resource) => ({ ...resource })),
  };
}

let cachedOverrides: Map<string, string> | null = null;
let cachedAt = 0;
const OVERRIDE_TTL_MS = 60_000;

export function invalidateCatalogCache(): void {
  cachedOverrides = null;
  cachedAt = 0;
}

async function contentOverrides() {
  if (cachedOverrides && Date.now() - cachedAt < OVERRIDE_TTL_MS) {
    return cachedOverrides;
  }
  if (!process.env.DATABASE_URL) return new Map<string, string>();
  try {
    const rows = await prisma.skillContentOverride.findMany();
    cachedOverrides = new Map(rows.map((row) => [`${row.domain}:${row.skillId}`, row.contentJson]));
    cachedAt = Date.now();
    return cachedOverrides;
  } catch {
    return new Map<string, string>();
  }
}

function applyContent(skill: Skill, raw?: string, includeHidden = false): Skill {
  if (!raw) return skill;
  try {
    const value = JSON.parse(raw) as Partial<EditableSkillContent>;
    const resources: EditableResource[] = Array.isArray(value.resources) ? value.resources : skill.resources;
    return {
      ...skill,
      ...(typeof value.title === "string" ? { title: value.title } : {}),
      ...(typeof value.summary === "string" ? { summary: value.summary } : {}),
      ...(typeof value.outcome === "string" ? { outcome: value.outcome || undefined } : {}),
      ...(typeof value.hours === "number" ? { hours: value.hours } : {}),
      ...(Array.isArray(value.topics) ? { topics: value.topics } : {}),
      ...(value.phase ? { phase: value.phase } : {}),
      resources: resources.filter((resource) => includeHidden || !resource.hidden).map(({ hidden: _hidden, ...resource }) => resource),
    };
  } catch {
    return skill;
  }
}

export async function getCatalogSkills(domain?: Skill["domain"]): Promise<Skill[]> {
  const overrides = await contentOverrides();
  return SKILLS.filter((skill) => !domain || skill.domain === domain)
    .map((skill) => applyContent(skill, overrides.get(`${skill.domain}:${skill.id}`)));
}

export async function getCatalogSkill(skillId: string): Promise<Skill | undefined> {
  const base = SKILLS.find((skill) => skill.id === skillId);
  if (!base) return undefined;
  const overrides = await contentOverrides();
  return applyContent(base, overrides.get(`${base.domain}:${base.id}`));
}

export async function getEditableCatalogSkills(): Promise<Array<{ skill: Skill; content: EditableSkillContent }>> {
  const overrides = await contentOverrides();
  return SKILLS.map((skill) => {
    const raw = overrides.get(`${skill.domain}:${skill.id}`);
    return { skill: applyContent(skill, raw, true), content: raw ? (() => {
      try { return { ...editableSkillContent(skill), ...JSON.parse(raw) } as EditableSkillContent; }
      catch { return editableSkillContent(skill); }
    })() : editableSkillContent(skill) };
  });
}
