import { describe, expect, it } from "vitest";

import { turnKindOf } from "./turn-kind";

describe("turnKindOf", () => {
  it.each([
    ["plan", false, "plan"],
    // Its prompt reviews the plan the issue already has.
    ["plan", true, "review"],
    ["verify", false, "review"],
    ["review", false, "review"],
    ["implement", false, "work"],
    ["custom", false, "work"],
    ["comments", false, "work"],
    ["fix", false, "work"],
  ] as const)("names a %s prompt (plan: %s) as %s", (kind, hasPlan, expected) => {
    expect(turnKindOf(kind, { hasPlan })).toBe(expected);
  });
});
