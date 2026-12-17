import { existsSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import path from "node:path";

import type {
  CodeStartFailure, CodeStartInput, CodeWorktreeRemoval, CodeWorktreeState,
} from "@/lib/code-agent/desktop";
import {
  CODE_WORKTREES_DIR, CODE_WORKTREES_EXCLUDE, countStatusChanges, fallbackWorktreeBranch, parseWorktreeList,
  worktreeFolderName, worktreeKey,
} from "@/lib/code-agent/worktree-git";

/**
 * The worktree each code agent session works in (MIN-1132), made by minddy
 * with `git worktree add` rather than by a CLI's own worktree option: one
 * issue, one branch, one worktree, shared by every conversation of the issue
 * and of its pull requests; a pull request without an issue works on its
 * head branch; a free conversation gets its own `minddy-<code>` branch.
 *
 * A worktree this computer already made for the same key is reopened as it
 * is, whatever branch it is on now: once a session runs, the CLI does what it
 * wants with git and minddy no longer touches it. A git error is returned in
 * git's own words.
 */

export type GitRunner = (args: string[], cwd: string) => Promise<{ ok: boolean; stdout: string; output: string }>;

export interface WorktreeRecord {
  path: string;
  branch: string;
}

export interface SessionWorktree {
  projectId: string;
  key: string;
  branch: string;
}

/** Where this computer keeps its worktrees and which one each session uses. */
export interface WorktreeStore {
  worktree(projectId: string, key: string): WorktreeRecord | null;
  setWorktree(projectId: string, key: string, record: WorktreeRecord | null): void;
  sessionWorktree(sessionId: string): SessionWorktree | null;
  setSessionWorktree(sessionId: string, value: SessionWorktree): void;
}

export interface CodeWorktreesDeps {
  /** The project's repository on this computer, or null. */
  repository(projectId: string): string | null;
  git: GitRunner;
  store: WorktreeStore;
}

export type CodeWorkspace = { cwd: string } | { reason: CodeStartFailure; message?: string };

function real(target: string): string {
  try {
    return realpathSync(target);
  } catch {
    return path.resolve(target);
  }
}

const samePath = (a: string, b: string) => real(a) === real(b);

function failure(reason: CodeStartFailure, output?: string): CodeWorkspace {
  const message = output?.trim().slice(0, 2_000);
  return message ? { reason, message } : { reason };
}

export class CodeWorktrees {
  /** The last preparation asked for in each project: two at once would make the same branch twice. */
  private readonly preparing = new Map<string, Promise<unknown>>();

  constructor(private readonly deps: CodeWorktreesDeps) {}

  /** The worktree a session starts in: the one it used before, an existing one for its key, or a new one. */
  async ensure(input: Pick<CodeStartInput, "sessionId" | "projectId" | "workspace">): Promise<CodeWorkspace> {
    const before = this.preparing.get(input.projectId) ?? Promise.resolve();
    const prepared = before.then(() => this.prepare(input));
    const settled = prepared.catch(() => {});
    this.preparing.set(input.projectId, settled);
    try {
      return await prepared;
    } finally {
      if (this.preparing.get(input.projectId) === settled) this.preparing.delete(input.projectId);
    }
  }

  private async prepare(input: Pick<CodeStartInput, "sessionId" | "projectId" | "workspace">): Promise<CodeWorkspace> {
    const { git, store } = this.deps;
    const repo = this.deps.repository(input.projectId);
    if (!repo) return { reason: "no_repo" };

    const remembered = store.sessionWorktree(input.sessionId);
    const own = remembered?.projectId === input.projectId ? remembered : null;
    const request = input.workspace;
    if (!own && request?.kind === "pull_request" && request.fromFork) return { reason: "fork" };
    const key = own?.key ?? worktreeKey(request, input.sessionId);
    const branch = own?.branch ?? request?.branch ?? fallbackWorktreeBranch(input.sessionId);
    const remember = (cwd: string) => {
      store.setWorktree(input.projectId, key, { path: cwd, branch });
      store.setSessionWorktree(input.sessionId, { projectId: input.projectId, key, branch });
      return { cwd };
    };

    const listing = await git(["worktree", "list", "--porcelain"], repo);
    if (!listing.ok) return failure("worktree_failed", listing.output);
    const listed = parseWorktreeList(listing.stdout).filter((entry) => !entry.prunable && existsSync(entry.path));

    const known = store.worktree(input.projectId, key);
    if (known && listed.some((entry) => samePath(entry.path, known.path))) return remember(known.path);
    // git checks a branch out in one worktree only: one that already has it is the one to use.
    const holder = listed.find((entry) => entry.branch === branch);
    if (holder) return remember(holder.path);

    // Offline, the local branches still do: a failed fetch is not the end.
    await git(["fetch", "origin"], repo);
    const format = await git(["check-ref-format", "--branch", branch], repo);
    if (!format.ok) return failure("worktree_failed", format.output);
    this.excludeWorktrees(repo, await git(["rev-parse", "--git-common-dir"], repo));

    const folder = this.freeFolder(repo, worktreeFolderName(branch));
    const local = await git(["rev-parse", "--verify", "--quiet", `refs/heads/${branch}`], repo);
    let args: string[];
    if (local.ok) {
      args = ["worktree", "add", folder, branch];
    } else if (key.startsWith("branch:") || request?.pullRequestHead ||
      (await git(["rev-parse", "--verify", "--quiet", `refs/remotes/origin/${branch}`], repo)).ok) {
      // A pull request's head, or an issue branch pushed from elsewhere.
      args = ["worktree", "add", "--track", "-b", branch, folder, `origin/${branch}`];
    } else {
      args = ["worktree", "add", "--no-track", "-b", branch, folder, await this.base(repo)];
    }
    const added = await git(args, repo);
    if (!added.ok) return failure("worktree_failed", added.output);
    return remember(folder);
  }

  /** The folder a session works in, when this computer has one for it. */
  pathOf(sessionId: string): { repo: string; projectId: string; key: string; path: string } | null {
    const own = this.deps.store.sessionWorktree(sessionId);
    if (!own) return null;
    const repo = this.deps.repository(own.projectId);
    const record = this.deps.store.worktree(own.projectId, own.key);
    if (!repo || !record || !existsSync(record.path)) return null;
    return { repo, projectId: own.projectId, key: own.key, path: record.path };
  }

  async state(sessionId: string): Promise<CodeWorktreeState | null> {
    const located = this.pathOf(sessionId);
    if (!located) return null;
    const head = await this.deps.git(["rev-parse", "--abbrev-ref", "HEAD"], located.path);
    const branch = head.ok ? head.stdout.trim() : "";
    return {
      folderName: path.basename(located.path),
      branch: branch && branch !== "HEAD" ? branch : null,
      removable: !samePath(located.path, located.repo),
    };
  }

  /**
   * Removes a session's worktree. One with uncommitted changes stays unless
   * `force`; `release` stops the conversations working in it first, and
   * answers false when one of them is in the middle of a turn. The branch
   * stays: the next message makes the worktree again on it.
   */
  async remove(sessionId: string, force: boolean, release: (cwd: string) => Promise<boolean>): Promise<CodeWorktreeRemoval> {
    const { git, store } = this.deps;
    const located = this.pathOf(sessionId);
    if (!located) return { status: "missing" };
    if (samePath(located.path, located.repo)) return { status: "failed" };
    if (!force) {
      const status = await git(["status", "--porcelain"], located.path);
      const changes = status.ok ? countStatusChanges(status.stdout) : 0;
      if (changes > 0) return { status: "dirty", changes };
    }
    if (!(await release(located.path))) return { status: "busy" };
    const removed = await git(["worktree", "remove", ...(force ? ["--force"] : []), located.path], located.repo);
    if (!removed.ok) {
      const message = removed.output.trim().slice(0, 2_000);
      return message ? { status: "failed", message } : { status: "failed" };
    }
    store.setWorktree(located.projectId, located.key, null);
    return { status: "removed" };
  }

  /** The branch new work starts from: the remote's default branch, else the repository's HEAD. */
  private async base(repo: string): Promise<string> {
    const head = await this.deps.git(["symbolic-ref", "--quiet", "--short", "refs/remotes/origin/HEAD"], repo);
    if (head.ok && head.stdout.trim()) return head.stdout.trim();
    for (const candidate of ["origin/main", "origin/master"]) {
      if ((await this.deps.git(["rev-parse", "--verify", "--quiet", `refs/remotes/${candidate}`], repo)).ok) return candidate;
    }
    return "HEAD";
  }

  /** Keeps the worktrees folder out of `git status`, in `info/exclude` rather than the versioned `.gitignore`. */
  private excludeWorktrees(repo: string, commonDir: { ok: boolean; stdout: string }): void {
    if (!commonDir.ok || !commonDir.stdout.trim()) return;
    const file = path.join(path.resolve(repo, commonDir.stdout.trim()), "info", "exclude");
    try {
      const current = existsSync(file) ? readFileSync(file, "utf8") : "";
      if (current.split(/\r?\n/).includes(CODE_WORKTREES_EXCLUDE)) return;
      mkdirSync(path.dirname(file), { recursive: true });
      const separator = current && !current.endsWith("\n") ? "\n" : "";
      writeFileSync(file, `${current}${separator}${CODE_WORKTREES_EXCLUDE}\n`);
    } catch {
      // The worktrees then show as untracked in the repository; nothing breaks.
    }
  }

  /** A folder under `.minddy/worktrees` that does not exist yet. */
  private freeFolder(repo: string, name: string): string {
    const root = path.join(repo, CODE_WORKTREES_DIR);
    let candidate = path.join(root, name);
    for (let index = 2; existsSync(candidate); index += 1) candidate = path.join(root, `${name}-${index}`);
    return candidate;
  }
}
