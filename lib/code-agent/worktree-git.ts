import type { CodeWorkspaceRequest } from "./desktop";

/**
 * What the desktop shell reads and decides about a session's worktree
 * (MIN-1132), without running git: the shell runs the commands and these
 * functions read their output. Bundled into the desktop shell: no
 * dependency beyond the code agent's own types.
 */

/** Where minddy puts the worktrees it creates, inside the repository. */
export const CODE_WORKTREES_DIR = ".minddy/worktrees";
/** The line `.git/info/exclude` gets, so the worktrees never show as untracked files. */
export const CODE_WORKTREES_EXCLUDE = `/${CODE_WORKTREES_DIR}/`;

export interface GitWorktreeEntry {
  path: string;
  /** The checked-out branch, without `refs/heads/`; null when HEAD is detached. */
  branch: string | null;
  /** git knows the worktree's folder is gone. */
  prunable: boolean;
}

/** Reads `git worktree list --porcelain`. */
export function parseWorktreeList(output: string): GitWorktreeEntry[] {
  const entries: GitWorktreeEntry[] = [];
  let current: GitWorktreeEntry | null = null;
  for (const line of output.split(/\r?\n/)) {
    if (line.startsWith("worktree ")) {
      current = { path: line.slice("worktree ".length), branch: null, prunable: false };
      entries.push(current);
    } else if (current && line.startsWith("branch ")) {
      current.branch = line.slice("branch ".length).replace(/^refs\/heads\//, "");
    } else if (current && (line === "prunable" || line.startsWith("prunable "))) {
      current.prunable = true;
    }
  }
  return entries;
}

/**
 * What a worktree is shared by: an issue's conversations (and those of its
 * pull requests) share the issue's; a pull request without an issue its
 * head branch's; anything else the session's own.
 */
export function worktreeKey(request: CodeWorkspaceRequest | null, sessionId: string): string {
  if (request?.kind === "issue" && request.issueId) return `issue:${request.issueId}`;
  if (request?.kind === "pull_request" && request.branch && !request.fromFork) return `branch:${request.branch}`;
  return `session:${sessionId}`;
}

/** The branch a worktree takes when nothing names one: `minddy-<code>`, like a free conversation's. */
export function fallbackWorktreeBranch(sessionId: string): string {
  return `minddy-${sessionId.slice(0, 8).toLowerCase()}`;
}

/** A folder name for a branch's worktree, readable in a file browser. */
export function worktreeFolderName(branch: string): string {
  const name = branch.toLowerCase().replace(/[^a-z0-9._-]+/g, "-").replace(/^[-.]+|[-.]+$/g, "").slice(0, 80);
  return name || "worktree";
}

/** How many files `git status --porcelain` lists as changed. */
export function countStatusChanges(output: string): number {
  return output.split(/\r?\n/).filter((line) => line.trim().length > 0).length;
}
