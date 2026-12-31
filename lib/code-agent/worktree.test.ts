import { execFile } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  CodeWorktrees, type GitRunner, type SessionWorktree, type WorktreeRecord, type WorktreeStore,
} from "./engine/worktree";
import { gitHead, snapshotTree, treeDiff, uncommittedFiles } from "./engine/git-state";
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
    projectWorktrees: (projectId) => Object.fromEntries([...worktrees]
      .filter(([id]) => id.startsWith(`${projectId} `))
      .map(([id, record]) => [id.slice(projectId.length + 1), record])),
    sessionsOf: (projectId, key) => [...sessions]
      .filter(([, value]) => value.projectId === projectId && value.key === key)
      .map(([sessionId]) => sessionId),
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
  worktrees = new CodeWorktrees({ repository: () => repo, projects: () => [PROJECT], git, store: memoryStore() });
});

afterEach(() => {
  rmSync(root, { recursive: true, force: true });
});

type Workspace = Parameters<CodeWorktrees["ensure"]>[0]["workspace"];

/** A session that asks for a worktree, as with the Worktree switch on. */
const ensure = (sessionId: string, workspace: Workspace) =>
  worktrees.ensure({ sessionId, projectId: PROJECT, workspace: workspace && { ...workspace, worktree: true } });

describe("CodeWorktrees", () => {
  it("finds a conversation's folder without making one, and never the project's in place of a lost worktree (MIN-1278)", async () => {
    const main = "aaaaaaaa-0000-4000-8000-0000000000f1";
    const side = "aaaaaaaa-0000-4000-8000-0000000000f2";
    const find = (sessionId: string, sideChatOf: string | null = null) => worktrees.find({ sessionId, projectId: PROJECT, sideChatOf });
    expect(find(main)).toBe(repo);
    const made = await ensure(main, { kind: "issue", branch: "min-1278-terminal" } as Workspace);
    if (!("cwd" in made)) throw new Error("No worktree");
    expect(made.cwd).not.toBe(repo);
    expect(find(main)).toBe(made.cwd);
    expect(find(side, main)).toBe(made.cwd);
    rmSync(made.cwd, { recursive: true });
    expect(find(main)).toBeNull();
    expect(existsSync(made.cwd)).toBe(false);
  });

  it("works in a folder without git, whatever was asked for (MIN-1291)", async () => {
    const plain = path.join(root, "notes");
    mkdirSync(plain);
    writeFileSync(path.join(plain, "todo.md"), "first\n");
    const gitRuns = vi.fn(git);
    const inPlain = new CodeWorktrees({ repository: () => plain, projects: () => [PROJECT], git: gitRuns, store: memoryStore() });
    for (const workspace of [
      { kind: "issue" as const, issueId: ISSUE, branch: "min-42-login", worktree: true },
      { kind: "pull_request" as const, issueId: null, branch: "feature/x", fromFork: true, worktree: true },
    ]) {
      expect(await inPlain.ensure({ sessionId: session(1), projectId: PROJECT, workspace })).toEqual({ cwd: plain });
    }
    expect(await inPlain.list({ size: false, inUse: () => false })).toEqual([]);
    expect(gitRuns).not.toHaveBeenCalled();
    expect(readdirSync(plain)).toEqual(["todo.md"]);
    // What a turn reads there finds nothing, and fails nothing.
    expect(await gitHead(plain)).toEqual({ branch: null, commit: null, pushed: false });
    expect(await uncommittedFiles(plain)).toEqual([]);
    expect(await snapshotTree(plain)).toBeNull();
  });

  it("works in the repository folder as it is unless a worktree is asked for (MIN-1233)", async () => {
    const asIs = (sessionId: string, workspace: Workspace) =>
      worktrees.ensure({ sessionId, projectId: PROJECT, workspace });
    const issue = { kind: "issue" as const, issueId: ISSUE, branch: "min-42-login" };
    writeFileSync(path.join(repo, "README.md"), "my own change\n");
    expect(await asIs(session(1), issue)).toEqual({ cwd: repo });
    expect(await asIs(session(2), { kind: "pull_request", issueId: null, branch: "feature/x", fromFork: true }))
      .toEqual({ cwd: repo });
    expect(await asIs(session(3), null)).toEqual({ cwd: repo });
    expect(await must(["rev-parse", "--abbrev-ref", "HEAD"], repo)).toBe("main");
    expect(await must(["branch", "--list", "min-42-login"], repo)).toBe("");
    expect(existsSync(path.join(repo, ".minddy"))).toBe(false);

    // Another conversation of the issue may ask for one; the first stays in the repository.
    const { cwd } = await ensure(session(4), issue) as { cwd: string };
    expect(cwd).toBe(path.join(repo, ".minddy/worktrees/min-42-login"));
    expect(await asIs(session(1), { ...issue, branch: null })).toEqual({ cwd: repo });
    // A side chat works where its main conversation does, and never in a worktree of its own (MIN-1279).
    const beside = (main: string) => worktrees.ensure({ sessionId: session(9), projectId: PROJECT,
      workspace: { ...issue, worktree: true }, sideChat: { sessionId: main, nativeSessionId: null } });
    expect(await beside(session(1))).toEqual({ cwd: repo });
    expect(await beside(session(4))).toEqual({ cwd });
    // The one that has a worktree goes back to it, though a resume does not ask for it.
    expect(await asIs(session(4), { ...issue, branch: null })).toEqual({ cwd });
  });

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
    const free = await ensure(session(1), codeWorkspaceRequest({ id: session(1), origin: "free", issueId: null }, { worktree: true }));
    expect(free).toEqual({ cwd: path.join(repo, ".minddy/worktrees/minddy-aaaaaaa1") });

    const pr = await ensure(session(2), { kind: "pull_request", issueId: null, branch: "feature/pr-head" });
    const cwd = (pr as { cwd: string }).cwd;
    expect(cwd).toBe(path.join(repo, ".minddy/worktrees/feature-pr-head"));
    expect(existsSync(path.join(cwd, "pr.md"))).toBe(true);
    expect(await must(["rev-parse", "--abbrev-ref", "feature/pr-head@{upstream}"], cwd)).toBe("origin/feature/pr-head");
  });

  it("checks out a pull request's head that exists only on this computer", async () => {
    await must(["branch", "feature/local-only"], repo);
    for (const workspace of [
      { kind: "pull_request" as const, issueId: null, branch: "feature/local-only" },
      { kind: "issue" as const, issueId: ISSUE, branch: "feature/local-only", pullRequestHead: true },
    ]) {
      const { cwd } = await ensure(session(workspace.kind === "issue" ? 2 : 1), workspace) as { cwd: string };
      expect(await must(["rev-parse", "--abbrev-ref", "HEAD"], cwd)).toBe("feature/local-only");
    }
  });

  it("uses the folder that already has the branch, and says when git cannot", async () => {
    await must(["checkout", "-b", "min-7-fix"], repo);
    expect(await ensure(session(1), { kind: "issue", issueId: ISSUE, branch: "min-7-fix" })).toEqual({ cwd: repo });
    // The repository's own folder is never one minddy lists, nor removes.
    expect(await worktrees.list({ size: false, inUse: () => false })).toEqual([]);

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

  it("lists the worktrees minddy made, with what each holds, and leaves the others out", async () => {
    const { cwd } = await ensure(session(1), { kind: "issue", issueId: ISSUE, branch: "min-42-login" }) as { cwd: string };
    await ensure(session(2), { kind: "issue", issueId: ISSUE, branch: "min-42-login" });
    await must(["worktree", "add", path.join(root, "mine"), "-b", "mine"], repo);
    writeFileSync(path.join(cwd, "draft.md"), "wip\n");

    const listed = await worktrees.list({ size: true, inUse: (folder) => folder === cwd });
    expect(listed).toEqual([{
      id: `${PROJECT}/min-42-login`, projectId: PROJECT, issueId: ISSUE, sessionIds: [session(1), session(2)],
      folderName: "min-42-login", branch: "min-42-login", sizeBytes: expect.any(Number), changes: 1, inUse: true,
      usedAt: expect.any(String),
    }]);
    expect(listed[0].sizeBytes).toBeGreaterThan(0);
    expect((await worktrees.list({ size: false, inUse: () => false }))[0].sizeBytes).toBeNull();
  });

  it("removes a clean worktree at once and one with changes only when forced, keeping the branch", async () => {
    const { cwd } = await ensure(session(1), { kind: "issue", issueId: ISSUE, branch: "min-42-login" }) as { cwd: string };
    const id = `${PROJECT}/min-42-login`;
    writeFileSync(path.join(cwd, "draft.md"), "wip\n");

    const release = vi.fn(async () => true);
    const inUse = vi.fn(() => false);
    const remove = (force: boolean, options: { release?: () => Promise<boolean>; unusedOnly?: boolean } = {}) =>
      worktrees.removeMany({ ids: [id], force, unusedOnly: options.unusedOnly ?? false },
        { release: options.release ?? release, inUse });
    expect(await remove(false)).toEqual([{ id, status: "dirty", changes: 1 }]);
    expect(release).not.toHaveBeenCalled();
    expect(await remove(true, { release: async () => false })).toEqual([{ id, status: "busy" }]);
    inUse.mockReturnValueOnce(true);
    expect(await remove(true, { unusedOnly: true })).toEqual([{ id, status: "busy" }]);
    expect(existsSync(cwd)).toBe(true);
    expect(await remove(true)).toEqual([{ id, status: "removed" }]);
    expect(release).toHaveBeenCalledWith(cwd);
    expect(existsSync(cwd)).toBe(false);
    expect(await remove(false)).toEqual([{ id, status: "missing" }]);
    expect(await worktrees.list({ size: false, inUse })).toEqual([]);

    // The next start makes it again on the same branch.
    expect(await ensure(session(1), null)).toEqual({ cwd });
    expect(await must(["rev-parse", "--abbrev-ref", "HEAD"], cwd)).toBe("min-42-login");
  });

  it("keeps a worktree whose new files the person's settings hide, or whose commits no branch holds (MIN-1275)", async () => {
    const { cwd } = await ensure(session(1), { kind: "issue", issueId: ISSUE, branch: "min-42-login" }) as { cwd: string };
    const id = `${PROJECT}/min-42-login`;
    const remove = () => worktrees.removeMany({ ids: [id], force: false, unusedOnly: false },
      { release: async () => true, inUse: () => false });
    await must(["config", "status.showUntrackedFiles", "no"], repo);
    writeFileSync(path.join(cwd, "draft.md"), "wip\n");
    expect(await remove()).toEqual([{ id, status: "dirty", changes: 1 }]);

    rmSync(path.join(cwd, "draft.md"));
    await must(["checkout", "--detach"], cwd);
    await must(["commit", "--allow-empty", "-m", "on no branch"], cwd);
    expect(await remove()).toEqual([{ id, status: "dirty", changes: 1 }]);
    await must(["tag", "kept"], cwd);
    expect(await remove()).toEqual([{ id, status: "removed" }]);
  });

  it.each([".minddy", ".minddy/worktrees"])("makes, lists and removes nothing through a link at %s (MIN-1275)", async (link) => {
    const elsewhere = path.join(root, "elsewhere");
    mkdirSync(elsewhere);
    if (link !== ".minddy") mkdirSync(path.join(repo, ".minddy"));
    symlinkSync(elsewhere, path.join(repo, link));
    expect(await ensure(session(1), { kind: "issue", issueId: ISSUE, branch: "min-42-login" }))
      .toMatchObject({ reason: "worktree_failed", message: expect.stringContaining("is a link") });
    expect(readdirSync(elsewhere)).toEqual([]);

    // The person's own worktree there is not minddy's.
    await must(["worktree", "add", path.join(repo, ".minddy/worktrees/mine"), "-b", "mine"], repo);
    expect(await worktrees.list({ size: false, inUse: () => false })).toEqual([]);
  });

  it("forgets a worktree whose folder was deleted by hand", async () => {
    const { cwd } = await ensure(session(1), { kind: "free", issueId: null, branch: null }) as { cwd: string };
    rmSync(cwd, { recursive: true, force: true });
    expect(await worktrees.list({ size: false, inUse: () => false })).toEqual([]);
    expect(await must(["worktree", "list", "--porcelain"], repo)).not.toContain(cwd);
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
      const request = codeWorkspaceRequest({ id: session(1), origin: "pull_request", issueId }, { branch: "feat", fromFork: true });
      expect(request).toEqual({ kind: "pull_request", issueId, branch: "feat", fromFork: true });
      expect(worktreeKey(request, session(1))).toBe(`session:${session(1)}`);
    }
  });

  it("asks for a worktree only when the person did, whatever the conversation is about (MIN-1233)", () => {
    const requests = (worktree: boolean) => [
      codeWorkspaceRequest({ id: session(1), origin: "issue", issueId: ISSUE }, { worktree }),
      codeWorkspaceRequest({ id: session(1), origin: "pull_request", issueId: null }, { branch: "feat", worktree }),
      codeWorkspaceRequest({ id: session(1), origin: "pull_request", issueId: null }, { branch: "feat", fromFork: true, worktree }),
      codeWorkspaceRequest({ id: session(1), origin: "free", issueId: null }, { worktree }),
    ];
    expect(requests(true).map((request) => request.worktree)).toEqual([true, true, true, true]);
    expect(requests(false).some((request) => "worktree" in request)).toBe(false);
  });
});

describe("a submodule's own configuration (MIN-1275)", () => {
  it("runs nothing it names while minddy reads the folder", async () => {
    const ran = path.join(root, "ran");
    await must(["-c", "protocol.file.allow=always", "submodule", "add", path.join(root, "origin.git"), "sub é"], repo);
    await must(["commit", "-m", "submodule"], repo);
    const hostile = path.join(root, "hostile.sh");
    writeFileSync(hostile, `#!/bin/sh\necho ran >> "${ran}"\n`, { mode: 0o755 });
    await must(["config", "core.fsmonitor", hostile], path.join(repo, "sub é"));
    writeFileSync(path.join(repo, "sub é/README.md"), "changed\n");
    rmSync(ran, { force: true });

    const before = await snapshotTree(repo);
    writeFileSync(path.join(repo, "README.md"), "changed\n");
    const after = await snapshotTree(repo);
    expect((await treeDiff(repo, before!, after!)).map((file) => file.path)).toEqual(["README.md"]);
    expect((await uncommittedFiles(repo)).map((file) => file.path)).toEqual(["README.md"]);
    await worktrees.list({ size: false, inUse: () => false });
    expect(existsSync(ran)).toBe(false);
    // The check itself: git run without care does run it.
    await must(["status"], repo);
    expect(existsSync(ran)).toBe(true);
  });
});

describe("gitHead", () => {
  it("tells a commit and a push on the branch from a fetch of others' work", async () => {
    const start = await gitHead(repo);
    expect(start).toEqual({ branch: "main", commit: expect.stringMatching(/^[0-9a-f]{40}$/), pushed: true });

    await must(["checkout", "-b", "feature/mine"], repo);
    await must(["commit", "--allow-empty", "-m", "work"], repo);
    const committed = await gitHead(repo);
    expect(committed).toMatchObject({ branch: "feature/mine", pushed: false });
    expect(committed.commit).not.toBe(start.commit);
    await must(["push", "origin", "feature/mine"], repo);
    expect(await gitHead(repo)).toEqual({ ...committed, pushed: true });

    await must(["checkout", "--detach"], repo);
    expect(await gitHead(repo)).toEqual({ branch: null, commit: committed.commit, pushed: false });
  });
});
