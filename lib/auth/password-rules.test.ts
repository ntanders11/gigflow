import { describe, it, expect } from "vitest";
import { passwordProblem, MIN_PASSWORD_LENGTH } from "./password-rules";

describe("passwordProblem", () => {
  it("rejects short passwords", () => {
    expect(passwordProblem("short", "short")).toContain(String(MIN_PASSWORD_LENGTH));
  });
  it("rejects mismatched passwords", () => {
    expect(passwordProblem("longenough1", "longenough2")).toMatch(/match/);
  });
  it("accepts a long matching password", () => {
    expect(passwordProblem("longenough1", "longenough1")).toBeNull();
  });
});
