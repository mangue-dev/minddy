import { describe, expect, it } from "vitest";
import { buildPullRequestCustomPrompt, buildPullRequestReviewPrompt } from "./pr-review-prompt";

const context = { number: 42, title: "Add the Build button", url: "https://example.com/pr/42", base: "main", head: "build-button" };

describe("buildPullRequestReviewPrompt", () => {
  it("reads the pull request through its linked issue and changes nothing", () => {
    const prompt = buildPullRequestReviewPrompt(context, { issue: "MIN-42" });
    expect(prompt).toMatch(/^Review this pull request\./);
    expect(prompt).toContain("Pull request: #42 — Add the Build button");
    expect(prompt).toContain("Head branch: build-button");
    expect(prompt).toContain("`minddy_get_pull_request` and issue \"MIN-42\"");
    expect(prompt).toContain("Do not change the code, push, or comment on the forge");
  });

  it("reads it with git and the forge without a linked issue", () => {
    const prompt = buildPullRequestReviewPrompt({ ...context, url: null, base: null, head: null }, { issue: null });
    expect(prompt).not.toContain("minddy_get_pull_request");
    expect(prompt).not.toContain("URL:");
    expect(prompt).toContain("with git");
  });
});

describe("buildPullRequestCustomPrompt", () => {
  it("ends with the person's instructions", () => {
    const prompt = buildPullRequestCustomPrompt(context, { issue: null }, "  Rename the button.  ");
    expect(prompt).toContain("Pull request: #42");
    expect(prompt.endsWith("Instructions:\nRename the button.")).toBe(true);
  });
});
