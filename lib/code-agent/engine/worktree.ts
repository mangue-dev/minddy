import { existsSync, lstatSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { lstat, readdir, stat } from "node:fs/promises";
import path from "node:path";

import type {
  CodeStartFailure, CodeStartInput, CodeWorktreeRemoval, CodeWorktreeRemoveInput, CodeWorktreeSummary,
} from "@/lib/code-agent/desktop";
import {
  CODE_WORKTREES_DIR, CODE_WORKTREES_EXCLUDE, countStatusChanges, fallbackWorktreeBranch, parseWorktreeList,
  worktreeFolderName, worktreeKey,
} from "@/lib/code-agent/worktree-git";
import { isGitFolder } from "./git-state";

/**
 * The folder each code agent session works in: the project's folder
 * itself, which minddy leaves as it is, unless the person asked for a
 * worktree (MIN-1233). minddy makes those (MIN-1132) with `git worktree add`
 * rather than by a CLI's own worktree option: one issue, one branch, one
 * worktree, shared by every conversation of the issue and of its pull
 * requests that asked for it; a pull request without an issue works on its
 * head branch; a free conversation gets its own `minddy-<code>` branch.
 *
 * A worktree this computer already made for the same key is reopened as it
 * is, whatever branch it is on now: once a session runs, the CLI does what it
 * wants with git and minddy no longer touches it. A git error is returned in
 * git's own words.
 *
 * The worktrees under `.minddy/worktrees` are listed for the account settings
 * and for the cleanup that removes those whose work is over: removing one
 * keeps its branch, so the next message makes it again.
 */

export type GitRunner = (args: string[], cwd: string) => Promise<{ ok: boolean; stdout: string; output: string }>;

export interface WorktreeRecord {
  path: string;
  branch: string;
  /** When a session last started in it (ISO). */
  usedAt?: string;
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
  /** Every worktree of a project, by key. */
  projectWorktrees(projectId: string): Record<string, WorktreeRecord>;
  /** The sessions that started in a project's worktree of this key. */
  sessionsOf(projectId: string, key: string): string[];
}

export interface CodeWorktreesDeps {
  /** The project's repository on this computer, or null. */
  repository(projectId: string): string | null;
  /** The projects linked to a repository on this computer. */
  projects(): string[];
  git: GitRunner;
  store: WorktreeStore;
}

type WorktreeStart = Pick<CodeStartInput, "sessionId" | "workspace" | "sideChat"> & { projectId: string };

export type CodeWorkspace = { cwd: string } | { reason: CodeStartFailure; message?: string };

function real(target: string): string {
  try {
    return realpathSync(target);
  } catch {
    return path.resolve(target);
  }
}

/**
 * A folder's identity for comparisons. Windows paths ignore case, and git
 * lists them with forward slashes (`C:/repo/.minddy/worktrees/min-42`).
 */
function folderKey(target: string): string {
  const resolved = real(target);
  return process.platform === "win32" ? resolved.toLowerCase() : resolved;
}

const samePath = (a: string, b: string) => folderKey(a) === folderKey(b);

function failure(reason: CodeStartFailure, output?: string): CodeWorkspace {
  const message = output?.trim().slice(0, 2_000);
  return message ? { reason, message } : { reason };
}

export class CodeWorktrees {
  /** The last preparation asked for in each project: two at once would make the same branch twice. */
  private readonly preparing = new Map<string, Promise<unknown>>();

  constructor(private readonly deps: CodeWorktreesDeps) {}

  /**
   * The folder a session starts in: the worktree it used before, else the
   * project's folder unless it asks for a worktree: an existing one for its
   * key, or a new one. A folder without git has no worktree to give
   * (MIN-1291): the session works in the folder itself. A side chat works
   * where its main conversation does (MIN-1279), and never asks for a worktree.
   */
  async ensure(input: WorktreeStart): Promise<CodeWorkspace> {
    const repo = this.deps.repository(input.projectId);
    if (!repo) return { reason: "no_repo" };
    if (!this.own(input) && (input.sideChat || !input.workspace?.worktree || !isGitFolder(repo))) return { cwd: repo };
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

  /**
   * The folder a conversation works in, without making anything (MIN-1278):
   * its worktree if it has one, else the project's folder. Null when that
   * folder is gone: the project's would show the files of other work.
   */
  find({ sessionId, projectId, sideChatOf }: { sessionId: string; projectId: string; sideChatOf: string | null }): string | null {
    const repo = this.deps.repository(projectId);
    if (!repo) return null;
    const own = this.own({ sessionId, projectId, sideChat: sideChatOf ? { sessionId: sideChatOf, nativeSessionId: null } : undefined });
    const folder = own ? this.deps.store.worktree(projectId, own.key)?.path : repo;
    return folder && existsSync(folder) ? folder : null;
  }

  /** The worktree the session started in, or its main conversation, if it did in one of this project. */
  private own(input: Pick<WorktreeStart, "sessionId" | "projectId" | "sideChat">): SessionWorktree | null {
    const remembered = this.deps.store.sessionWorktree(input.sessionId)
      ?? (input.sideChat ? this.deps.store.sessionWorktree(input.sideChat.sessionId) : null);
    return remembered?.projectId === input.projectId ? remembered : null;
  }

  private async prepare(input: WorktreeStart): Promise<CodeWorkspace> {
    const { git, store } = this.deps;
    const repo = this.deps.repository(input.projectId);
    if (!repo) return { reason: "no_repo" };

    const own = this.own(input);
    const request = input.workspace;
    if (!own && request?.kind === "pull_request" && request.fromFork) return { reason: "fork" };
    const key = own?.key ?? worktreeKey(request, input.sessionId);
    const branch = own?.branch ?? request?.branch ?? fallbackWorktreeBranch(input.sessionId);
    const remember = (cwd: string) => {
      store.setWorktree(input.projectId, key, { path: cwd, branch, usedAt: new Date().toISOString() });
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

    if (!ownFolder(repo)) {
      return failure("worktree_failed",
        `${CODE_WORKTREES_DIR} in this repository is a link or a file, not a folder: minddy makes no worktree through it.`);
    }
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

  /**
   * The worktrees minddy made in the linked repositories, those git still
   * knows; `git worktree prune` first forgets the ones whose folder is gone.
   * A repository linked to two projects lists each worktree once.
   */
  async list(options: { size: boolean; inUse: (cwd: string) => boolean }): Promise<CodeWorktreeSummary[]> {
    const found = await this.located();
    return Promise.all(found.map(async (entry): Promise<CodeWorktreeSummary> => {
      const changes = await this.changesIn(entry);
      return {
        id: entry.id,
        projectId: entry.projectId,
        issueId: entry.key?.startsWith("issue:") ? entry.key.slice("issue:".length) : null,
        sessionIds: entry.key ? this.deps.store.sessionsOf(entry.projectId, entry.key) : [],
        folderName: path.basename(entry.path),
        branch: entry.branch,
        sizeBytes: options.size ? await folderSize(entry.path) : null,
        changes: changes ?? 0,
        inUse: options.inUse(entry.path),
        usedAt: entry.usedAt ?? await modifiedAt(entry.path),
      };
    }));
  }

  /**
   * Removes worktrees by id. One with uncommitted changes stays unless
   * `force`; one where a CLI runs stays with `unusedOnly`, and otherwise
   * `release` stops its conversations first, answering false when one is in
   * the middle of a turn. The branch stays.
   */
  async removeMany(input: CodeWorktreeRemoveInput, deps: {
    release: (cwd: string) => Promise<boolean>;
    inUse: (cwd: string) => boolean;
  }): Promise<CodeWorktreeRemoval[]> {
    const found = new Map((await this.located()).map((entry) => [entry.id, entry]));
    const results: CodeWorktreeRemoval[] = [];
    // One at a time: two `git worktree remove` in the same repository race for its lock.
    for (const id of input.ids) {
      const entry = found.get(id);
      results.push(entry ? await this.removeOne(entry, input, deps) : { id, status: "missing" });
    }
    return results;
  }

  private async removeOne(entry: LocatedWorktree, input: CodeWorktreeRemoveInput, deps: {
    release: (cwd: string) => Promise<boolean>;
    inUse: (cwd: string) => boolean;
  }): Promise<CodeWorktreeRemoval> {
    const { git, store } = this.deps;
    const id = entry.id;
    if (!input.force) {
      const changes = await this.changesIn(entry);
      if (changes === null) return { id, status: "failed" };
      if (changes > 0) return { id, status: "dirty", changes };
    }
    if (input.unusedOnly && deps.inUse(entry.path)) return { id, status: "busy" };
    if (!(await deps.release(entry.path))) return { id, status: "busy" };
    // git looks for changes itself, unless the person's settings hide new files from it.
    const removed = await git(["-c", "status.showUntrackedFiles=normal", "worktree", "remove", ...(input.force ? ["--force"] : []), entry.path], entry.repo);
    if (!removed.ok) {
      const message = removed.output.trim().slice(0, 2_000);
      return message ? { id, status: "failed", message } : { id, status: "failed" };
    }
    if (entry.key) store.setWorktree(entry.projectId, entry.key, null);
    return { id, status: "removed" };
  }

  /**
   * What removing a worktree would lose (MIN-1275): its uncommitted files,
   * whatever the person's settings hide, and the commits no branch or tag
   * holds. Files git ignores are not counted. Null when git cannot tell.
   */
  private async changesIn(entry: LocatedWorktree): Promise<number | null> {
    const { git } = this.deps;
    // A submodule is not entered: git would run there under that folder's own configuration.
    const status = await git(["status", "--porcelain", "--untracked-files=normal", "--ignore-submodules=dirty"], entry.path);
    if (!status.ok) return null;
    const changes = countStatusChanges(status.stdout);
    if (entry.branch) return changes;
    const holders = await git(["for-each-ref", "--count=1", "--contains", "HEAD"], entry.path);
    return holders.ok && holders.stdout.trim() ? changes : changes + 1;
  }

  /** The worktrees under each linked repository's `.minddy/worktrees`, with the key that made each. */
  private async located(): Promise<LocatedWorktree[]> {
    const { git, store } = this.deps;
    const result: LocatedWorktree[] = [];
    const seen = new Set<string>();
    for (const projectId of this.deps.projects()) {
      const repo = this.deps.repository(projectId);
      if (!repo || !isGitFolder(repo)) continue;
      await git(["worktree", "prune"], repo);
      const listing = await git(["worktree", "list", "--porcelain"], repo);
      if (!listing.ok) continue;
      // The real folder of the repository: a link there would point at someone else's worktrees.
      const root = path.join(folderKey(repo), CODE_WORKTREES_DIR);
      const records = Object.entries(store.projectWorktrees(projectId));
      for (const entry of parseWorktreeList(listing.stdout)) {
        const folder = real(entry.path);
        if (entry.prunable || folderKey(path.dirname(folder)) !== root || seen.has(folderKey(folder))) continue;
        seen.add(folderKey(folder));
        const known = records.find(([, record]) => samePath(record.path, entry.path));
        result.push({
          id: `${projectId}/${path.basename(folder)}`,
          projectId, repo, path: entry.path, branch: entry.branch,
          key: known?.[0] ?? null, usedAt: known?.[1].usedAt ?? null,
        });
      }
    }
    return result;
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

/**
 * Makes the worktrees folder. False when the repository itself put a link or a
 * file in its place: the worktree would land wherever it points (MIN-1275).
 */
function ownFolder(repo: string): boolean {
  let folder = repo;
  for (const name of CODE_WORKTREES_DIR.split("/")) {
    folder = path.join(folder, name);
    if (!lstatSync(folder, { throwIfNoEntry: false })) mkdirSync(folder);
    if (!lstatSync(folder).isDirectory()) return false;
  }
  return true;
}

interface LocatedWorktree {
  id: string;
  projectId: string;
  repo: string;
  path: string;
  branch: string | null;
  /** The key minddy made it for; null for a folder its records lost. */
  key: string | null;
  usedAt: string | null;
}

async function modifiedAt(folder: string): Promise<string | null> {
  try {
    return (await stat(folder)).mtime.toISOString();
  } catch {
    return null;
  }
}

/** The bytes of every file under a folder, links not followed; a folder it cannot read counts nothing. */
export async function folderSize(root: string): Promise<number> {
  let total = 0;
  const pending = [root];
  while (pending.length > 0) {
    const batch = pending.splice(0, 16);
    await Promise.all(batch.map(async (folder) => {
      let entries;
      try {
        entries = await readdir(folder, { withFileTypes: true });
      } catch {
        return;
      }
      await Promise.all(entries.map(async (entry) => {
        const full = path.join(folder, entry.name);
        if (entry.isDirectory()) {
          pending.push(full);
          return;
        }
        try {
          total += (await lstat(full)).size;
        } catch {
          // Gone between the listing and the read.
        }
      }));
    }));
  }
  return total;
}
