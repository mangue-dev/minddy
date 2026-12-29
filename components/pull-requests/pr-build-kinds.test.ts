import { describe, expect, it } from "vitest";
import { pullRequestBuildKinds } from "./pr-build-kinds";

describe("the kinds of a pull request's Agent button", () => {
  it("puts what blocks the pull request first, then its security findings", () => {
    expect(pullRequestBuildKinds({ failing: false, flagged: false })).toEqual(["review", "custom"]);
    expect(pullRequestBuildKinds({ failing: false, flagged: true })).toEqual(["security", "review", "custom"]);
    expect(pullRequestBuildKinds({ failing: true, flagged: true })).toEqual(["fix", "security", "review", "custom"]);
  });
});
