import { describe, expect, it } from "vitest";

import { codeAgentContext } from "./agent-context";
import { codeCliText } from "./cli-message";
import { mentionLinks } from "@/lib/mention-link";
import type { CodeWorkspaceRequest } from "./desktop";

const ISSUE = "6363a0c6-4bc6-4965-8065-ccf587534012";

describe("codeAgentContext", () => {
  it("tells an issue's agent its worktree, its branch and the issue to read with minddy's tools", () => {
    const text = codeAgentContext({
      workspace: { kind: "issue", issueId: ISSUE, branch: "min-42-dark-theme", worktree: true },
      worktree: true, git: true, project: true, ownFolder: null,
      branch: "min-42-dark-theme",
      minddy: true,
    });
    expect(text).toContain("running inside minddy");
    expect(text).toContain("git worktree minddy made for an issue, shared by every conversation about it");
    expect(text).toContain("on the branch min-42-dark-theme: keep the work on this branch");
    expect(text).toContain(`minddy issue ${ISSUE}. Read its description, plan and comments with minddy's MCP tools`);
    expect(text).toContain("minddy finds it by its head branch");
  });

  it("asks every agent to stop only the processes it started (MIN-1410)", () => {
    for (const worktree of [true, false]) for (const git of [true, false]) {
      const text = codeAgentContext({
        workspace: null, worktree, git, project: true, ownFolder: null, branch: null, minddy: false,
      });
      expect(text).toContain("Stop only processes you started");
      expect(text).toContain("put every option before the pattern");
    }
  });

  it("leaves auto-merge and the CI to minddy wherever it follows the pull requests (MIN-1315)", () => {
    const text = (git: boolean) => codeAgentContext({
      workspace: null, worktree: false, git, project: true, ownFolder: null, branch: git ? "main" : null, minddy: false,
    });
    expect(text(true)).toContain("comes before the repository's instructions");
    expect(text(true)).toContain("do not turn on auto-merge, do not wait for the CI");
    expect(text(true)).toContain("unless they ask for it in this conversation");
    expect(text(false)).not.toContain("auto-merge");
  });

  it("names no MCP tool when minddy's server is out of reach, and no issue outside one", () => {
    const issue = codeAgentContext({
      workspace: { kind: "issue", issueId: ISSUE, branch: null }, worktree: true, git: true, project: true, ownFolder: null, branch: null, minddy: false,
    });
    expect(issue).toContain(`This conversation is about minddy issue ${ISSUE}.`);
    expect(issue).not.toContain("MCP");
    expect(issue).not.toContain("on the branch");

    const free = codeAgentContext({ workspace: { kind: "free", issueId: null, branch: "minddy-3f2a9c81" },
      worktree: true, git: true, project: true, ownFolder: null, branch: "minddy-3f2a9c81", minddy: true });
    expect(free).toContain("made for this conversation");
    expect(free).not.toContain("minddy issue 6");
  });

  it("points at the services the person connected in minddy, only with minddy's tools (MIN-1365)", () => {
    const text = (minddy: boolean) => codeAgentContext({
      workspace: null, worktree: false, git: true, project: true, ownFolder: null, branch: "main", minddy,
    });
    expect(text(true)).toContain("minddy_list_mcp_tools");
    // The words a mention of a connection becomes for the CLI (cli-message.ts).
    expect(text(true).replaceAll("<id>", ISSUE)).toContain(codeCliText(`[@](mention:mcp/${ISSUE})`));
    expect(text(false)).not.toContain("minddy_list_mcp_tools");
  });

  it("asks for typed mentions the conversation can draw, only where minddy's tools give the ids (MIN-1325)", () => {
    const text = (minddy: boolean) => codeAgentContext({
      workspace: null, worktree: false, git: true, project: true, ownFolder: null, branch: "main", minddy,
    });
    const asked = text(true);
    // The examples are in the format the conversation parses, once an id takes the placeholder's place.
    expect(mentionLinks(asked.replaceAll("<id>", ISSUE)).map(({ type, id }) => `${type}/${id}`))
      .toEqual([`issue/${ISSUE}`, `pull_request/${ISSUE}`, "scratchpad/notebook"]);
    expect(asked).toContain("minddy_get_pull_request");
    expect(asked).toContain("No mention in code, files, commits, the forge");
    expect(text(false)).not.toContain("mention:");
  });

  it("tells an agent in the repository folder that it is the person's, and the branch the work is meant for (MIN-1233)", () => {
    const inRepository = (workspace: CodeWorkspaceRequest | null, branch: string | null = "main") =>
      codeAgentContext({ workspace, worktree: false, git: true, project: true, ownFolder: null, branch, minddy: true });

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
      codeAgentContext({ workspace, worktree: false, git: false, project: true, ownFolder: null, branch: null, minddy: true });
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
      codeAgentContext({ workspace, worktree: false, git: true, project: true, ownFolder: null, branch: "main", minddy: true });
    const issue = text({ kind: "issue", issueId: ISSUE, branch: "min-42-dark-theme", issueHidden: true });
    expect(issue).not.toContain(ISSUE);
    expect(issue).not.toContain("issue's work");
    // Where the work goes is not context about the issue.
    expect(issue).toContain("name it min-42-dark-theme");
    expect(text({ kind: "pull_request", issueId: null, branch: "feat", pullRequestHidden: true })).not.toContain("feat");
  });

  it("tells an agent without a project's folder what its working folder is, and nothing of a repository (MIN-1308)", () => {
    const folder = "/data/code-conversations/3f2a9c81";
    const inOwn = (workspace: CodeWorkspaceRequest | null, project: boolean, git = false) => codeAgentContext({
      workspace, project, ownFolder: folder, worktree: true, git, branch: git ? "main" : null, minddy: true,
    });
    const free = inOwn(null, false);
    expect(free).toContain("This conversation belongs to no project");
    expect(free).toContain(`Your working folder, ${folder}, was empty at first`);
    expect(free).not.toContain("worktree");
    expect(free).not.toContain("CLAUDE.md");
    // The agent made a repository there: still no pull request minddy could find.
    expect(inOwn(null, false, true)).not.toContain("When you open a pull request");

    // It can give the project its folder, with minddy's tools only (MIN-1292).
    expect(free).toContain("minddy_link_project_folder");
    expect(codeAgentContext({ workspace: null, project: true, ownFolder: folder, worktree: true, git: false, branch: null, minddy: false }))
      .not.toContain("minddy_link_project_folder");

    const issue = inOwn({ kind: "issue", issueId: ISSUE, branch: "min-42-dark-theme" }, true);
    expect(issue).toContain("started this conversation without the project's folder");
    expect(issue).toContain(`minddy issue ${ISSUE}`);
  });
});
