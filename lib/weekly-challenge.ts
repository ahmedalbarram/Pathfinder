import { skillsInDomain } from "@/lib/content";
import { DOMAINS } from "@/lib/config";
import type { DomainId } from "@/lib/types";

export function getWeekKey(now = new Date()) {
  const monday = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const weekday = monday.getUTCDay();
  monday.setUTCDate(monday.getUTCDate() - ((weekday + 6) % 7));
  return monday.toISOString().slice(0, 10);
}

export function getWeeklyChallenge(domain: DomainId, now = new Date()) {
  const weekKey = getWeekKey(now);
  const monday = new Date(`${weekKey}T00:00:00.000Z`);
  const weeksSinceEpoch = Math.floor(monday.getTime() / (7 * 24 * 60 * 60 * 1000));
  const skills = skillsInDomain(domain);
  const skill = skills.length ? skills[weeksSinceEpoch % skills.length] : null;
  if (!skill) return null;
  const option = skill.project?.options[0];
  const title = option?.title ?? skill.title;
  const prompt = option?.summary ?? skill.outcome ?? skill.summary;
  const criteria = skill.project?.checklist ?? [
    `Show a working example related to ${skill.title}.`,
    "Explain your approach and one decision you made.",
    "Include one test, screenshot, or result that supports your solution.",
  ];
  return { domain, domainTitle: DOMAINS[domain].title, weekKey, skillId: skill.id, skillTitle: skill.title, title, prompt, criteria };
}
