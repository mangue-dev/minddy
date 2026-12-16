import { describe, expect, it } from "vitest";
import { titleStart } from "@/components/mention-chip";

describe("an issue pill's title start", () => {
  it("keeps a short title whole", () => {
    expect(titleStart("  Fix   the login ")).toBe("Fix the login");
  });

  it("cuts a long title on a word, with an ellipsis", () => {
    expect(titleStart("Rework the onboarding flow for invited members of a project"))
      .toBe("Rework the onboarding flow for…");
  });

  it("never splits an emoji", () => {
    const title = `${"🚀".repeat(40)}`;
    expect(Array.from(titleStart(title))).toHaveLength(33);
    expect(titleStart(title).endsWith("🚀…")).toBe(true);
  });
});
