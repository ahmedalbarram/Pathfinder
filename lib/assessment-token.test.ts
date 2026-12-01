import { describe, expect, it } from "vitest";
import { signEssayGrades, verifyEssayGrades } from "./assessment-token";

describe("assessment essay token", () => {
  const grades = [{ index: 0, score: 1, feedback: "Good answer." }];

  it("signs and verifies grades for the same user", () => {
    const token = signEssayGrades("user-1", grades);
    expect(verifyEssayGrades("user-1", token)).toEqual(grades);
  });

  it("rejects grades for a different user", () => {
    const token = signEssayGrades("user-1", grades);
    expect(verifyEssayGrades("user-2", token)).toBeNull();
  });

  it("rejects tampered payloads", () => {
    const token = signEssayGrades("user-1", grades);
    const tampered = { ...token, payload: token.payload.replace('"score":1', '"score":0') };
    expect(verifyEssayGrades("user-1", tampered)).toBeNull();
  });

  it("rejects expired tokens", () => {
    const token = signEssayGrades("user-1", grades, -1000);
    expect(verifyEssayGrades("user-1", token)).toBeNull();
  });
});
