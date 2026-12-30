import { execFile } from "node:child_process";
import { mkdirSync, mkdtempSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { gitRemotes, workedBranches } from "./engine/git-state";
import { branchesOfReflog, CodeWorktreeTraces, type CodeTurnClaims } from "./worked-branches";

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

  it("gives a branch or a worktree two turns name at once to the one that made it, else to neither (MIN-1402)", () => {
    const maker = new CodeWorktreeTraces();
    const reader = new CodeWorktreeTraces();
    maker.add("git worktree add -b fix-login /tmp/fix origin/main", "git log docs");
    reader.add("git -C /tmp/fix log fix-login", "git diff docs", "git push origin alone", "git -C notes status");
    const claims = (own: CodeWorktreeTraces, other: CodeWorktreeTraces) => ({
      branches: ["fix-login", "docs", "alone", "unnamed"].filter((branch) => own.claimsBranch(branch, [other])),
      worktree: own.claimsWorktree("/tmp/fix", [other]),
    });
    expect(claims(maker, reader)).toEqual({ branches: ["fix-login"], worktree: true });
    expect(claims(reader, maker)).toEqual({ branches: ["alone"], worktree: false });
    // Made once, its own in the turns that follow; only named, no longer.
    const next = maker.next();
    expect(claims(next, reader)).toEqual({ branches: ["fix-login"], worktree: true });
    // Alone, a turn may work where another conversation did.
    expect(reader.claimsBranch("fix-login", [])).toBe(true);
    expect(reader.claimsWorktree("/tmp/fix", [])).toBe(true);
    // A folder given to `-C` is no new branch.
    const mentions = new CodeWorktreeTraces();
    mentions.add("ls notes");
    expect(reader.claimsBranch("notes", [mentions])).toBe(false);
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

  /** A turn alone in its folder, which named nothing else. */
  const claims = (extra: Partial<CodeTurnClaims> = {}): CodeTurnClaims =>
    ({ folder: true, worktree: () => false, branch: () => false, ...extra });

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
    expect((await workedBranches(repo, since, claims())).toSorted()).toEqual(["earlier", "feature/one"]);
    expect(await workedBranches(repo, await turn(), claims())).toEqual([]);
  });

  it("reads the other worktrees the caller accepts", async () => {
    const since = await turn();
    const own = path.join(root, "app-fix");
    const other = path.join(root, "app-other");
    for (const [folder, branch] of [[own, "fix"], [other, "other"]]) {
      await git(repo, "worktree", "add", "-b", branch, folder);
      await commit(folder);
    }
    expect(await workedBranches(repo, since, claims({ worktree: (folder) => folder === own }))).toEqual(["fix"]);
    expect(await workedBranches(own, since, claims())).toEqual(["fix"]);
  });

  it("finds a branch by its name once the worktree it was made in is gone (MIN-1402)", async () => {
    await git(repo, "branch", "read");
    const since = await turn();
    const own = path.join(root, "gone");
    await git(repo, "worktree", "add", "-b", "feature/gone", own);
    await commit(own);
    await git(own, "push", "-u", "origin", "HEAD");
    await git(repo, "worktree", "remove", own);
    const named = (...names: string[]) => claims({ folder: false, branch: (name) => names.includes(name) });
    expect(await workedBranches(repo, since, claims())).toEqual([]);
    expect(await workedBranches(repo, since, named("feature/gone", "read", "trunk"))).toEqual(["feature/gone"]);
    // The local branch deleted too, its push still tells.
    await git(repo, "branch", "-D", "feature/gone");
    expect(await workedBranches(repo, since, named("feature/gone"))).toEqual(["feature/gone"]);
    expect(await workedBranches(repo, await turn(), named("feature/gone"))).toEqual([]);
  });

  it("keeps the agent's own worktree when the folder is shared, and leaves the others' (MIN-1402)", async () => {
    const since = await turn();
    const own = path.join(root, "app-fix");
    const other = path.join(root, "app-other");
    for (const [folder, branch] of [[own, "fix"], [other, "other"]]) {
      await git(repo, "worktree", "add", "-b", branch, folder);
      await commit(folder);
    }
    await git(repo, "checkout", "-b", "theirs");
    await commit(repo);
    // Named or not, a branch checked out in a worktree that is not the turn's is not either.
    const shared = claims({ folder: false, worktree: (folder) => folder === own, branch: (name) => name === "other" });
    expect(await workedBranches(repo, since, shared)).toEqual(["fix"]);
  });

  it("names the repositories of its remotes, never their address or what signs in to them (MIN-1337)", async () => {
    // A clone of a local folder: its path stays on the computer.
    expect(await gitRemotes(repo)).toBeUndefined();
    const remotes = {
      origin: "https://github.com/acme/web.git", upstream: "https://github.com/Acme/Web-Base.git",
      lab: "ssh://gitlab.com:22/acme/team/api", work: "github.com-work:acme/mobile.git",
      self: "https://robot:s3cret@git.acme.test:8443/acme/ops",
      again: "https://github.com/acme/web",
    };
    for (const [name, url] of Object.entries(remotes)) {
      await git(repo, "remote", ...(name === "origin" ? ["set-url"] : ["add"]), name, url);
    }
    // Signed in with a token, or a password no address should hold: neither ever leaves with the name.
    await git(repo, "remote", "add", "odd", "https://robot:s3/cr@t@git.acme.test/acme/odd.git");
    await git(repo, "remote", "add", "windows", "C:/Users/me/app");
    expect((await gitRemotes(repo))?.toSorted()).toEqual([
      "git.acme.test/acme/odd", "git.acme.test/acme/ops", "github.com-work/acme/mobile", "github.com/Acme/Web-Base", "github.com/acme/web",
      "gitlab.com/acme/team/api",
    ]);
  });

  it("answers nothing outside git", async () => {
    expect(await gitRemotes(root)).toBeUndefined();
    expect(await workedBranches(root, new Date(0), claims({ worktree: () => true, branch: () => true }))).toEqual([]);
  });
});
