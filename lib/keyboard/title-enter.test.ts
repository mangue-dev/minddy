import { describe, expect, it } from "vitest";
import { planTitleEnter } from "@/lib/keyboard/title-enter";

const key = (over: Partial<Parameters<typeof planTitleEnter>[0]> = {}) => ({
  key: "Enter",
  metaKey: false,
  ctrlKey: false,
  shiftKey: false,
  altKey: false,
  ...over,
});

describe("planTitleEnter on a creation surface", () => {
  const create = { canSubmit: true };

  it("jumps to the description on Enter, with or without Shift", () => {
    expect(planTitleEnter(key(), create)).toBe("jump");
    expect(planTitleEnter(key({ shiftKey: true }), create)).toBe("jump");
  });

  it("submits on ⌘/Ctrl + Enter", () => {
    expect(planTitleEnter(key({ metaKey: true }), create)).toBe("submit");
    expect(planTitleEnter(key({ ctrlKey: true }), create)).toBe("submit");
  });
});

describe("planTitleEnter on an edit surface", () => {
  const edit = { canSubmit: false };

  it("jumps to the description on Enter", () => {
    expect(planTitleEnter(key(), edit)).toBe("jump");
    expect(planTitleEnter(key({ shiftKey: true }), edit)).toBe("jump");
  });

  it("leaves the field on ⌘/Ctrl + Enter", () => {
    expect(planTitleEnter(key({ metaKey: true }), edit)).toBe("blur");
  });
});

it("ignores other keys and an IME composition", () => {
  expect(planTitleEnter(key({ key: "a" }), { canSubmit: true })).toBe("ignore");
  expect(planTitleEnter(key({ isComposing: true }), { canSubmit: true })).toBe("ignore");
});
