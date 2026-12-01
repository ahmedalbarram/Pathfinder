import { CYBER_SKILLS } from "./cybersecurity";
import { WEB_SKILLS } from "./web";
import { DATA_SKILLS } from "./data";
import { CLOUD_SKILLS } from "./cloud";
import { DESIGN_SKILLS } from "./design";
import { MOBILE_SKILLS } from "./mobile";
import { GENAI_SKILLS } from "./genai";
import { GAMEDEV_SKILLS } from "./gamedev";
import { QA_SKILLS } from "./qa";
import { DATA_ENGINEERING_SKILLS } from "./dataengineering";
import { IT_SUPPORT_SKILLS } from "./itsupport";
import { NETWORK_ENGINEERING_SKILLS } from "./networkengineering";
import { EMBEDDED_SKILLS } from "./embedded";
import { PRODUCT_MANAGEMENT_SKILLS } from "./productmanagement";
import { BUSINESS_ANALYSIS_SKILLS } from "./businessanalysis";
import { DIGITAL_MARKETING_SKILLS } from "./digitalmarketing";
import { GRAPHIC_DESIGN_SKILLS } from "./graphicdesign";
import { VIDEO_EDITING_SKILLS } from "./videoediting";
import { HUMAN_RESOURCES_SKILLS } from "./humanresources";
import { PROJECT_MANAGEMENT_SKILLS } from "./projectmanagement";
import { GRC_SKILLS } from "./grc";
import { DATABASE_ADMIN_SKILLS } from "./databaseadmin";
import { TECHNICAL_WRITING_SKILLS } from "./technicalwriting";
import { THREE_D_SKILLS } from "./threed";
import { BLOCKCHAIN_SKILLS } from "./blockchain";
import { MLOPS_SKILLS } from "./mlops";
import { AUTOMATION_SKILLS } from "./automation";
import { ROBOTICS_SKILLS } from "./robotics";
import { SPATIAL_SKILLS } from "./spatial";
import { SOLUTIONS_ENG_SKILLS } from "./solutionseng";
import { DETAILS, EXTRA } from "./details";
import { PROJECTS } from "./projects";
import { youtubeCoursesForSkill } from "./youtube-courses";
import type { DomainId, Skill } from "../types";

const build = (domain: DomainId, list: Omit<Skill, "domain">[]): Skill[] =>
  list.map((s) => ({
    ...s,
    ...(DETAILS[s.id] ?? {}),
    ...(PROJECTS[s.id] ? { project: PROJECTS[s.id] } : {}),
    domain,
    resources: [...s.resources, ...(EXTRA[s.id] ?? []), ...youtubeCoursesForSkill(s.id)],
  }));

export const SKILLS: Skill[] = [
  ...build("cybersecurity", CYBER_SKILLS),
  ...build("web", WEB_SKILLS),
  ...build("data", DATA_SKILLS),
  ...build("cloud", CLOUD_SKILLS),
  ...build("design", DESIGN_SKILLS),
  ...build("mobile", MOBILE_SKILLS),
  ...build("genai", GENAI_SKILLS),
  ...build("gamedev", GAMEDEV_SKILLS),
  ...build("qa", QA_SKILLS),
  ...build("dataengineering", DATA_ENGINEERING_SKILLS),
  ...build("itsupport", IT_SUPPORT_SKILLS),
  ...build("networkengineering", NETWORK_ENGINEERING_SKILLS),
  ...build("embedded", EMBEDDED_SKILLS),
  ...build("productmanagement", PRODUCT_MANAGEMENT_SKILLS),
  ...build("businessanalysis", BUSINESS_ANALYSIS_SKILLS),
  ...build("digitalmarketing", DIGITAL_MARKETING_SKILLS),
  ...build("graphicdesign", GRAPHIC_DESIGN_SKILLS),
  ...build("videoediting", VIDEO_EDITING_SKILLS),
  ...build("humanresources", HUMAN_RESOURCES_SKILLS),
  ...build("projectmanagement", PROJECT_MANAGEMENT_SKILLS),
  ...build("grc", GRC_SKILLS),
  ...build("databaseadmin", DATABASE_ADMIN_SKILLS),
  ...build("technicalwriting", TECHNICAL_WRITING_SKILLS),
  ...build("threed", THREE_D_SKILLS),
  ...build("blockchain", BLOCKCHAIN_SKILLS),
  ...build("mlops", MLOPS_SKILLS),
  ...build("automation", AUTOMATION_SKILLS),
  ...build("robotics", ROBOTICS_SKILLS),
  ...build("spatial", SPATIAL_SKILLS),
  ...build("solutionseng", SOLUTIONS_ENG_SKILLS),
];

let overrideSkills: Skill[] | null = null;
let overrideById: Map<string, Skill> | null = null;

export function setCatalogSkills(skills: Skill[]): void {
  overrideSkills = skills;
  overrideById = new Map(skills.map((s) => [s.id, s]));
}

export const allSkills = (): Skill[] => overrideSkills ?? SKILLS;

const byId = new Map(SKILLS.map((s) => [s.id, s]));
export const getSkill = (id: string): Skill | undefined => (overrideById ?? byId).get(id);
export const skillsInDomain = (domain: DomainId): Skill[] => allSkills().filter((s) => s.domain === domain);
