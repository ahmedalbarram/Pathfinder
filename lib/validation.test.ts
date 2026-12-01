import { describe, expect, it } from "vitest";
import { progressSchema, registerSchema } from "./validation";

describe("validation schemas", () => {
  it("enforces 8-72 byte passwords on registration", () => {
    expect(registerSchema.safeParse({ name: "Ali", email: "ali@example.com", password: "short" }).success).toBe(false);
    expect(registerSchema.safeParse({ name: "Ali", email: "ali@example.com", password: "a".repeat(73) }).success).toBe(false);
    expect(registerSchema.safeParse({ name: "Ali", email: "ALI@Example.com", password: "validPassword123" }).success).toBe(true);
  });

  it("rejects javascript: URLs in completion evidence", () => {
    const bad = progressSchema.safeParse({
      profile: { domain: "web", level: "beginner", hoursPerWeek: 6, track: "undecided" },
      anchor: Date.now(),
      planIds: ["web-html-css"],
      completed: {
        "web-html-css": { note: "Built it", at: Date.now(), githubUrl: "javascript:alert(1)" },
      },
    });
    expect(bad.success).toBe(false);
  });
});
