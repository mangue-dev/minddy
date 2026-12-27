import { execFile } from "node:child_process";
import { mkdirSync, mkdtempSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { workedBranches } from "./engine/git-state";
import { branchesOfReflog, CodeWorktreeTraces } from "./worked-branches";

const run = promisify(execFile);

/** Entries as the reflog lists them, newest first. */
const reflog = (...messages: string[]) => messages.map((message) => ({ at: 0, message }));

describe("branchesOfReflog", () => {
  it("follows a rename, and an unfinished detached commit goes to no branch", () => {
    expect(branchesOfReflog(reflog(
      "commit: detached work",
      "checkout: moving from fix-2 to 46a2592ea41bf81238a7be633ce205c33dfdc537",
      "Branch: renamed refs/heads/fix to refs/heads/fix-2",
      "commit: work",
      "checkout: moving from main to fix",
    ), null)).toEqual({ worked: ["fix-2"], visited: ["main"] });
  });

  it("counts a rebase that replayed commits or ended one of an earlier turn, not one that was dropped", () => {
    expect(branchesOfReflog(reflog(
      "pull --rebase (finish): returning to refs/heads/feat", "pull --rebase (pick): work",
      "pull --rebase (start): checkout 46a2592",
    ), "feat").worked).toEqual(["feat"]);
    expect(branchesOfReflog(reflog("rebase (finish): returning to refs/heads/feat"), "feat").worked).toEqual(["feat"]);
    expect(branchesOfReflog(reflog(
      "rebase (abort): returning to refs/heads/feat", "rebase (pick): work", "rebase (start): checkout main",
    ), "feat")).toEqual({ worked: [], visited: ["feat"] });
    // Nothing of its own was replayed: the branch was brought up to date.
    expect(branchesOfReflog(reflog(
      "pull --rebase (finish): returning to refs/heads/feat", "pull --rebase (start): checkout 46a2592",
    ), "feat").worked).toEqual([]);
  });
});

describe("CodeWorktreeTraces", () => {
  it("tells the branches a turn's commands named from the paths that end like them", () => {
    const traces = new CodeWorktreeTraces();
    traces.add("git switch -c fix-login origin/main && git push origin HEAD:refs/heads/fix-logout", "/repo/.minddy/worktrees/docs");
    expect(["fix-login", "fix-logout", "main"].filter((branch) => !traces.names(branch))).toEqual([]);
    expect(["fix", "login", "docs", "fix-login-2"].filter((branch) => traces.names(branch))).toEqual([]);
  });

  it("keeps a worktree the agent made for the next turns, and one it only named for that turn", () => {
    const first = new CodeWorktreeTraces();
    first.add("git worktree add -b fix ../app-fix origin/main && cd ../app-fix", "/work/other/src/a.ts");
    expect(first.holds("/work/app-fix")).toBe(true);
    expect(first.holds("/work/other")).toBe(true);
    expect(first.holds("/work/app")).toBe(false);
    const second = first.next();
    expect(second.holds("/work/app-fix")).toBe(true);
    expect(second.holds("/work/other")).toBe(false);
  });

  it("leaves another conversation's worktree alone, even named, but not one made inside its own", () => {
    const traces = new CodeWorktreeTraces();
    traces.add("ls /repo/.minddy/worktrees/min-7", "cat /repo/.minddy/worktrees/min-42/.claude/worktrees/fix/a.ts");
    expect(traces.holds("/repo/.minddy/worktrees/min-7")).toBe(false);
    expect(traces.holds("/repo/.minddy/worktrees/min-42/.claude/worktrees/fix")).toBe(true);
  });
});

describe("workedBranches", () => {
  let root: string;
  let repo: string;
  const git = async (cwd: string, ...args: string[]) => (await run("git", ["-c", "user.name=minddy",
    "-c", "user.email=agent@example.test", "-c", "commit.gpgsign=false", ...args], { cwd })).stdout;
  const commit = (cwd: string, message = "work") => git(cwd, "commit", "--allow-empty", "-m", message);
  /** The start of a turn, in a second of its own: a reflog has no finer time. */
  const turn = async () => {
    await new Promise((resolve) => setTimeout(resolve, 1_000 - (Date.now() % 1_000) + 5));
    return new Date();
  };

  beforeEach(async () => {
    root = realpathSync(mkdtempSync(path.join(tmpdir(), "minddy-worked-")));
    const origin = path.join(root, "origin.git");
    mkdirSync(origin);
    await git(origin, "init", "--bare", "-b", "trunk");
    repo = path.join(root, "app");
    await git(root, "clone", origin, repo);
    await git(repo, "checkout", "-b", "trunk");
    await commit(repo, "first");
    await git(repo, "push", "-u", "origin", "trunk");
    await git(repo, "remote", "set-head", "origin", "trunk");
  });
  afterEach(() => rmSync(root, { recursive: true, force: true }));

  it("finds every branch a turn committed on or pushed, and not those it only read or the default one", async () => {
    await git(repo, "checkout", "-b", "earlier");
    await commit(repo);
    await git(repo, "checkout", "-b", "read-only");
    const since = await turn();
    await git(repo, "checkout", "-b", "feature/one", "trunk");
    await commit(repo);
    await git(repo, "checkout", "read-only");
    await git(repo, "checkout", "earlier");
    await git(repo, "push", "origin", "earlier");
    await git(repo, "checkout", "trunk");
    await commit(repo);
    expect((await workedBranches(repo, since, () => false)).toSorted()).toEqual(["earlier", "feature/one"]);
    expect(await workedBranches(repo, await turn(), () => false)).toEqual([]);
  });

  it("reads the other worktrees the caller accepts", async () => {
    const since = await turn();
    const own = path.join(root, "app-fix");
    const other = path.join(root, "app-other");
    for (const [folder, branch] of [[own, "fix"], [other, "other"]]) {
      await git(repo, "worktree", "add", "-b", branch, folder);
      await commit(folder);
    }
    expect(await workedBranches(repo, since, (folder) => folder === own)).toEqual(["fix"]);
    expect(await workedBranches(own, since, () => false)).toEqual(["fix"]);
  });

  it("answers nothing outside git", async () => {
    expect(await workedBranches(root, new Date(0), () => true)).toEqual([]);
  });
});
