import { execFile } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  CodeWorktrees, type GitRunner, type SessionWorktree, type WorktreeRecord, type WorktreeStore,
} from "../../desktop/src/code-agent/worktree";
import { parseWorktreeList, worktreeFolderName, worktreeKey } from "./worktree-git";
import { codeWorkspaceRequest } from "./workspace-request";

/**
 * Worktrees made by minddy (MIN-1132), against real git: a repository cloned
 * from a local "origin", as the person's folder would be.
 */

const run = promisify(execFile);
const IDENTITY = ["-c", "user.name=minddy", "-c", "user.email=agent@example.test", "-c", "commit.gpgsign=false"];

const git: GitRunner = async (args, cwd) => {
  try {
    const { stdout, stderr } = await run("git", [...IDENTITY, ...args], { cwd });
    return { ok: true, stdout, output: `${stdout}${stderr}` };
  } catch (error) {
    const failed = error as { stdout?: string; stderr?: string };
    return { ok: false, stdout: failed.stdout ?? "", output: `${failed.stdout ?? ""}${failed.stderr ?? ""}` };
  }
};

function memoryStore(): WorktreeStore {
  const worktrees = new Map<string, WorktreeRecord>();
  const sessions = new Map<string, SessionWorktree>();
  return {
    worktree: (projectId, key) => worktrees.get(`${projectId} ${key}`) ?? null,
    setWorktree: (projectId, key, record) => {
      if (record) worktrees.set(`${projectId} ${key}`, record);
      else worktrees.delete(`${projectId} ${key}`);
    },
    sessionWorktree: (sessionId) => sessions.get(sessionId) ?? null,
    setSessionWorktree: (sessionId, value) => void sessions.set(sessionId, value),
  };
}

const PROJECT = "bbbbbbbb-0000-4000-8000-000000000001";
const ISSUE = "dddddddd-0000-4000-8000-000000000001";
const session = (n: number) => `aaaaaaa${n}-0000-4000-8000-000000000001`;

let root: string;
let repo: string;
let worktrees: CodeWorktrees;

async function must(args: string[], cwd: string) {
  const result = await git(args, cwd);
  if (!result.ok) throw new Error(result.output);
  return result.stdout.trim();
}

beforeEach(async () => {
  root = realpathSync(mkdtempSync(path.join(tmpdir(), "minddy-worktree-")));
  const origin = path.join(root, "origin.git");
  const seed = path.join(root, "seed");
  await must(["init", "--bare", "-b", "main", origin], root);
  await must(["clone", origin, seed], root);
  writeFileSync(path.join(seed, "README.md"), "hello\n");
  await must(["add", "README.md"], seed);
  await must(["commit", "-m", "first"], seed);
  await must(["checkout", "-b", "feature/pr-head"], seed);
  writeFileSync(path.join(seed, "pr.md"), "pr\n");
  await must(["add", "pr.md"], seed);
  await must(["commit", "-m", "pr"], seed);
  await must(["push", "origin", "main", "feature/pr-head"], seed);
  repo = path.join(root, "repo");
  await must(["clone", origin, repo], root);
  worktrees = new CodeWorktrees({ repository: () => repo, git, store: memoryStore() });
});

afterEach(() => {
  rmSync(root, { recursive: true, force: true });
});

const ensure = (sessionId: string, workspace: Parameters<CodeWorktrees["ensure"]>[0]["workspace"]) =>
  worktrees.ensure({ sessionId, projectId: PROJECT, workspace });

describe("CodeWorktrees", () => {
  it("makes an issue's worktree on its branch from the default branch, and every conversation of the issue reopens it", async () => {
    const first = await ensure(session(1), { kind: "issue", issueId: ISSUE, branch: "min-42-login" });
    expect(first).toEqual({ cwd: path.join(repo, ".minddy/worktrees/min-42-login") });
    const cwd = (first as { cwd: string }).cwd;
    expect(await must(["rev-parse", "--abbrev-ref", "HEAD"], cwd)).toBe("min-42-login");
    // A new branch does not track the default branch it started from.
    expect((await git(["rev-parse", "--abbrev-ref", "min-42-login@{upstream}"], cwd)).ok).toBe(false);
    expect(readFileSync(path.join(repo, ".git/info/exclude"), "utf8")).toContain("/.minddy/worktrees/");
    expect(await must(["status", "--porcelain"], repo)).toBe("");

    // The CLI switched branch: the issue's worktree is still the one reopened.
    await must(["checkout", "-b", "min-42-other"], cwd);
    expect(await ensure(session(2), { kind: "issue", issueId: ISSUE, branch: "min-42-login" })).toEqual({ cwd });
    // A session goes back to its own worktree, whatever the page asks.
    expect(await ensure(session(1), null)).toEqual({ cwd });
  });

  it("makes one worktree for two conversations of an issue started together", async () => {
    const request = { kind: "issue" as const, issueId: ISSUE, branch: "min-42-login" };
    const [first, second] = await Promise.all([ensure(session(1), request), ensure(session(2), request)]);
    expect(first).toEqual({ cwd: path.join(repo, ".minddy/worktrees/min-42-login") });
    expect(second).toEqual(first);
  });

  it("gives a free conversation its own branch, and a pull request its head branch", async () => {
    const free = await ensure(session(1), codeWorkspaceRequest({ id: session(1), origin: "free", issueId: null }));
    expect(free).toEqual({ cwd: path.join(repo, ".minddy/worktrees/minddy-aaaaaaa1") });

    const pr = await ensure(session(2), { kind: "pull_request", issueId: null, branch: "feature/pr-head" });
    const cwd = (pr as { cwd: string }).cwd;
    expect(cwd).toBe(path.join(repo, ".minddy/worktrees/feature-pr-head"));
    expect(existsSync(path.join(cwd, "pr.md"))).toBe(true);
    expect(await must(["rev-parse", "--abbrev-ref", "feature/pr-head@{upstream}"], cwd)).toBe("origin/feature/pr-head");
  });

  it("uses the folder that already has the branch, and says when git cannot", async () => {
    await must(["checkout", "-b", "min-7-fix"], repo);
    expect(await ensure(session(1), { kind: "issue", issueId: ISSUE, branch: "min-7-fix" })).toEqual({ cwd: repo });
    expect(await worktrees.state(session(1))).toEqual({ folderName: "repo", branch: "min-7-fix", removable: false });

    expect(await ensure(session(2), { kind: "pull_request", issueId: null, branch: "feature/x", fromFork: true }))
      .toEqual({ reason: "fork" });
    const missing = await ensure(session(3), { kind: "pull_request", issueId: null, branch: "feature/gone" });
    expect(missing).toMatchObject({ reason: "worktree_failed", message: expect.stringContaining("origin/feature/gone") });
  });

  it("checks a linked pull request's head out in the issue's worktree, and never makes up a missing one", async () => {
    const request = { kind: "issue" as const, issueId: ISSUE, pullRequestHead: true };
    expect(await ensure(session(1), { ...request, branch: "feature/gone" }))
      .toMatchObject({ reason: "worktree_failed", message: expect.stringContaining("origin/feature/gone") });
    const { cwd } = await ensure(session(2), { ...request, branch: "feature/pr-head" }) as { cwd: string };
    expect(existsSync(path.join(cwd, "pr.md"))).toBe(true);
    // The issue's next conversation works there too.
    expect(await ensure(session(3), { kind: "issue", issueId: ISSUE, branch: "min-42-login" })).toEqual({ cwd });
  });

  it("removes a clean worktree at once and one with changes only when forced, keeping the branch", async () => {
    const { cwd } = await ensure(session(1), { kind: "issue", issueId: ISSUE, branch: "min-42-login" }) as { cwd: string };
    expect(await worktrees.state(session(1))).toEqual({ folderName: "min-42-login", branch: "min-42-login", removable: true });
    writeFileSync(path.join(cwd, "draft.md"), "wip\n");

    const release = vi.fn(async () => true);
    expect(await worktrees.remove(session(1), false, release)).toEqual({ status: "dirty", changes: 1 });
    expect(release).not.toHaveBeenCalled();
    expect(await worktrees.remove(session(1), true, async () => false)).toEqual({ status: "busy" });
    expect(existsSync(cwd)).toBe(true);
    expect(await worktrees.remove(session(1), true, release)).toEqual({ status: "removed" });
    expect(release).toHaveBeenCalledWith(cwd);
    expect(existsSync(cwd)).toBe(false);
    expect(await worktrees.state(session(1))).toBeNull();
    expect(await worktrees.remove(session(1), false, release)).toEqual({ status: "missing" });

    // The next start makes it again on the same branch.
    expect(await ensure(session(1), null)).toEqual({ cwd });
    expect(await must(["rev-parse", "--abbrev-ref", "HEAD"], cwd)).toBe("min-42-login");
  });
});

describe("worktree helpers", () => {
  it("reads git's worktree list", () => {
    expect(parseWorktreeList([
      "worktree /work/repo", "HEAD 1111", "branch refs/heads/main", "",
      "worktree /work/repo/.minddy/worktrees/x", "HEAD 2222", "detached", "",
      "worktree /gone", "HEAD 3333", "branch refs/heads/old", "prunable gitdir file points to non-existent location", "",
    ].join("\n"))).toEqual([
      { path: "/work/repo", branch: "main", prunable: false },
      { path: "/work/repo/.minddy/worktrees/x", branch: null, prunable: false },
      { path: "/gone", branch: "old", prunable: true },
    ]);
  });

  it("keys a worktree by issue, then pull request branch, then session", () => {
    expect(worktreeKey({ kind: "issue", issueId: ISSUE, branch: null }, session(1))).toBe(`issue:${ISSUE}`);
    expect(worktreeKey({ kind: "pull_request", issueId: null, branch: "feat" }, session(1))).toBe("branch:feat");
    expect(worktreeKey({ kind: "free", issueId: null, branch: "minddy-x" }, session(1))).toBe(`session:${session(1)}`);
    expect(worktreeFolderName("Feature/New UI")).toBe("feature-new-ui");
  });

  it("asks for the issue's worktree for a pull request linked to one", () => {
    expect(codeWorkspaceRequest({ id: session(1), origin: "pull_request", issueId: ISSUE }, { branch: "feat" }))
      .toEqual({ kind: "issue", issueId: ISSUE, branch: "feat", pullRequestHead: true });
    // Resumed later, the page no longer knows the branch: the desktop does.
    expect(codeWorkspaceRequest({ id: session(1), origin: "pull_request", issueId: ISSUE }))
      .toEqual({ kind: "issue", issueId: ISSUE, branch: null });
  });

  it("never offers the issue's worktree for a pull request from a fork", () => {
    for (const issueId of [null, ISSUE]) {
      expect(codeWorkspaceRequest({ id: session(1), origin: "pull_request", issueId }, { branch: "feat", fromFork: true }))
        .toEqual({ kind: "pull_request", issueId: null, branch: "feat", fromFork: true });
    }
  });
});
