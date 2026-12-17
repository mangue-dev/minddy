import { describe, expect, it } from "vitest";

import { buildPullRequestPrompt } from "./pull-request-target";

const target = { reference: "#12", url: "https://forge.example/pull/12", branch: "feature/x", issue: null };

describe("buildPullRequestPrompt", () => {
  it("reads the pull request through its issue, in minddy", () => {
    const prompt = buildPullRequestPrompt({ ...target, issue: { id: "i1", identifier: "MIN-42" } });
    expect(prompt.split("\n")[0]).toBe("Read pull request #12 and tell me where it stands.");
    expect(prompt).toContain('`minddy_get_pull_request` with issue "MIN-42"');
    expect(prompt).toContain("`feature/x`");
    expect(prompt).toContain("Do not change anything yet");
  });

  it("does not send the agent to a minddy tool that needs an issue when there is none", () => {
    const prompt = buildPullRequestPrompt({ ...target, reference: "!7", url: null, branch: null });
    expect(prompt).not.toContain("minddy");
    expect(prompt).not.toContain("null");
    expect(prompt).toContain("!7");
  });
});
