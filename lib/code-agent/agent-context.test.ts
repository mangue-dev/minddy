import { describe, expect, it } from "vitest";

import { codeAgentContext } from "./agent-context";

const ISSUE = "6363a0c6-4bc6-4965-8065-ccf587534012";

describe("codeAgentContext", () => {
  it("tells an issue's agent its worktree, its branch and the issue to read with minddy's tools", () => {
    const text = codeAgentContext({
      workspace: { kind: "issue", issueId: ISSUE, branch: "min-42-dark-theme" },
      branch: "min-42-dark-theme",
      minddy: true,
    });
    expect(text).toContain("running inside minddy");
    expect(text).toContain("git worktree minddy made for an issue, shared by every conversation about it");
    expect(text).toContain("on the branch min-42-dark-theme: keep the work on this branch");
    expect(text).toContain(`minddy issue ${ISSUE}. Read its description, plan and comments with minddy's MCP tools`);
    expect(text).toContain("minddy finds it by its head branch");
  });

  it("names no MCP tool when minddy's server is out of reach, and no worktree outside one", () => {
    const issue = codeAgentContext({ workspace: { kind: "issue", issueId: ISSUE, branch: null }, branch: null, minddy: false });
    expect(issue).toContain(`This conversation is about minddy issue ${ISSUE}.`);
    expect(issue).not.toContain("MCP");
    expect(issue).not.toContain("on the branch");

    const free = codeAgentContext({ workspace: { kind: "free", issueId: null, branch: "minddy-3f2a9c81" },
      branch: "minddy-3f2a9c81", minddy: true });
    expect(free).toContain("made for this conversation");
    expect(free).not.toContain("minddy issue 6");

    const repository = codeAgentContext({ workspace: null, branch: "main", minddy: false });
    expect(repository).not.toContain("worktree");
  });
});
