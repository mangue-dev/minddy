import { describe, expect, it } from "vitest";
import { pullRequestLabel, titleStart } from "@/components/mention-chip";

describe("an issue pill's title start", () => {
  it("keeps a short title whole", () => {
    expect(titleStart("  Fix   the login ")).toBe("Fix the login");
  });

  it("cuts a long title on a word, with an ellipsis", () => {
    expect(titleStart("Rework the onboarding flow for invited members of a project"))
      .toBe("Rework the onboarding flow for…");
  });

  it("reads a pull request's title from its label, to cut it the same way", () => {
    expect(pullRequestLabel("#1069 Workflows: methods the code agent follows")).toEqual({
      number: "#1069", title: "Workflows: methods the code agent follows",
    });
    expect(pullRequestLabel("!12 Fix login")).toEqual({ number: "!12", title: "Fix login" });
    expect(pullRequestLabel("#12")).toBeNull();
  });

  it("never splits an emoji", () => {
    const title = `${"🚀".repeat(40)}`;
    expect(Array.from(titleStart(title))).toHaveLength(33);
    expect(titleStart(title).endsWith("🚀…")).toBe(true);
  });
});
