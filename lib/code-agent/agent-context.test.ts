import { describe, expect, it } from "vitest";

import { codeAgentContext } from "./agent-context";
import type { CodeWorkspaceRequest } from "./desktop";

const ISSUE = "6363a0c6-4bc6-4965-8065-ccf587534012";

describe("codeAgentContext", () => {
  it("tells an issue's agent its worktree, its branch and the issue to read with minddy's tools", () => {
    const text = codeAgentContext({
      workspace: { kind: "issue", issueId: ISSUE, branch: "min-42-dark-theme", worktree: true },
      worktree: true, git: true,
      branch: "min-42-dark-theme",
      minddy: true, ownSettings: true,
    });
    expect(text).toContain("running inside minddy");
    expect(text).toContain("git worktree minddy made for an issue, shared by every conversation about it");
    expect(text).toContain("on the branch min-42-dark-theme: keep the work on this branch");
    expect(text).toContain(`minddy issue ${ISSUE}. Read its description, plan and comments with minddy's MCP tools`);
    expect(text).toContain("minddy finds it by its head branch");
  });

  it("names no MCP tool when minddy's server is out of reach, and no issue outside one", () => {
    const issue = codeAgentContext({
      workspace: { kind: "issue", issueId: ISSUE, branch: null }, worktree: true, git: true, branch: null, minddy: false, ownSettings: true,
    });
    expect(issue).toContain(`This conversation is about minddy issue ${ISSUE}.`);
    expect(issue).not.toContain("MCP");
    expect(issue).not.toContain("on the branch");

    const free = codeAgentContext({ workspace: { kind: "free", issueId: null, branch: "minddy-3f2a9c81" },
      worktree: true, git: true, branch: "minddy-3f2a9c81", minddy: true, ownSettings: true });
    expect(free).toContain("made for this conversation");
    expect(free).not.toContain("minddy issue 6");
  });

  it("tells an agent in the repository folder that it is the person's, and the branch the work is meant for (MIN-1233)", () => {
    const inRepository = (workspace: CodeWorkspaceRequest | null, branch: string | null = "main") =>
      codeAgentContext({ workspace, worktree: false, git: true, branch, minddy: true, ownSettings: true });

    const issue = inRepository({ kind: "issue", issueId: ISSUE, branch: "min-42-dark-theme" });
    expect(issue).not.toContain("worktree");
    expect(issue).toContain("the person's own copy of the repository");
    expect(issue).toContain("on the branch main now");
    expect(issue).toContain("leave uncommitted changes you did not make as they are");
    expect(issue).toContain("needs a branch, name it min-42-dark-theme");
    expect(issue).toContain(`minddy issue ${ISSUE}`);
    // Already on it: nothing to name.
    expect(inRepository({ kind: "issue", issueId: ISSUE, branch: "main" })).not.toContain("name it");

    const fork = inRepository({ kind: "pull_request", issueId: null, branch: "feat", fromFork: true });
    expect(fork).toContain("a pull request whose head branch is feat, in a fork of the repository");
    expect(inRepository({ kind: "free", issueId: null, branch: "minddy-3f2a9c81" })).not.toContain("minddy-3f2a9c81");
    expect(inRepository(null, null)).not.toContain("on the branch");
  });

  it("tells an agent in a folder without git not to expect a branch nor make a repository (MIN-1291)", () => {
    const inPlain = (workspace: CodeWorkspaceRequest | null) =>
      codeAgentContext({ workspace, worktree: false, git: false, branch: null, minddy: true, ownSettings: true });
    const issue = inPlain({ kind: "issue", issueId: ISSUE, branch: "min-42-dark-theme" });
    expect(issue).toContain("It is not a git repository");
    expect(issue).toContain(`minddy issue ${ISSUE}`);
    expect(issue).not.toContain("min-42-dark-theme");
    expect(issue).not.toContain("When you open a pull request");
    expect(inPlain({ kind: "pull_request", issueId: null, branch: "feat" })).toContain("a pull request whose head branch is feat");
    expect(inPlain({ kind: "pull_request", issueId: null, branch: "feat", pullRequestHidden: true })).not.toContain("feat");
  });

  it("names neither the issue nor the pull request whose context pill is off (MIN-1290)", () => {
    const text = (workspace: CodeWorkspaceRequest) =>
      codeAgentContext({ workspace, worktree: false, git: true, branch: "main", minddy: true, ownSettings: true });
    const issue = text({ kind: "issue", issueId: ISSUE, branch: "min-42-dark-theme", issueHidden: true });
    expect(issue).not.toContain(ISSUE);
    expect(issue).not.toContain("issue's work");
    // Where the work goes is not context about the issue.
    expect(issue).toContain("name it min-42-dark-theme");
    expect(text({ kind: "pull_request", issueId: null, branch: "feat", pullRequestHidden: true })).not.toContain("feat");
  });
});
