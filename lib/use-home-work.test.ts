import { describe, expect, it } from "vitest";
import { homeStage } from "./use-home-work";

const stage = (over: Partial<Parameters<typeof homeStage>[0]> = {}) => homeStage({
  projectsLoading: false, projectCount: 1, canWrite: true, summaryLoading: false, summaryFailed: false, hasContent: false,
  ...over,
});

describe("what Home shows an account (MIN-1354)", () => {
  it("offers the first project, then the first issue, then the work", () => {
    expect(stage({ projectCount: 0, canWrite: false })).toBe("no_project");
    expect(stage()).toBe("first_issue");
    expect(stage({ hasContent: true })).toBe("work");
  });

  it("never flashes the first steps at an account whose reads have not answered", () => {
    expect(stage({ projectsLoading: true, projectCount: 0 })).toBe("loading");
    expect(stage({ summaryLoading: true })).toBe("loading");
  });

  it("does not take a failed read for an empty account", () => {
    expect(stage({ summaryFailed: true })).toBe("work");
  });

  it("does not ask a reader to create an issue", () => {
    expect(stage({ canWrite: false })).toBe("work");
  });
});
