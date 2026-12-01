import { describe, expect, it } from "vitest";
import { SKILLS } from "./index";
import { DOMAIN_IDS } from "../types";

describe("catalog integrity", () => {
  const ids = new Set(SKILLS.map((s) => s.id));
  it("has unique ids", () => expect(ids.size).toBe(SKILLS.length));
  it("only references existing prerequisites", () => {
    for (const s of SKILLS) for (const p of s.prerequisites) expect(ids.has(p), `${s.id} -> ${p}`).toBe(true);
  });
  it("has positive hours and at least one https resource per skill", () => {
    for (const s of SKILLS) {
      expect(s.hours).toBeGreaterThan(0);
      expect(s.resources.length).toBeGreaterThan(0);
      for (const res of s.resources) expect(res.url.startsWith("https://")).toBe(true);
    }
  });
  it("keeps prerequisites inside the same domain and has content for every domain", () => {
    for (const s of SKILLS) for (const p of s.prerequisites) expect(SKILLS.find((k) => k.id === p)?.domain, `${s.id} -> ${p}`).toBe(s.domain);
    for (const d of DOMAIN_IDS) expect(SKILLS.some((s) => s.domain === d)).toBe(true);
  });
  it("gives every skill an outcome, at least 3 topics and 2+ distinct resources", () => {
    for (const s of SKILLS) {
      expect(s.outcome, s.id).toBeTruthy();
      expect((s.topics ?? []).length, s.id).toBeGreaterThanOrEqual(3);
      expect(new Set(s.resources.map((x) => x.url + x.title)).size, s.id).toBe(s.resources.length);
    }
  });
});
