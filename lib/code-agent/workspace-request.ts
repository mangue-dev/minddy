import { shortCode } from "@/lib/app-urls";
import type { CodeWorkspaceRequest } from "./desktop";
import type { CodeSession } from "./sessions";

/**
 * Where a session asks the desktop to work (MIN-1132): the repository folder,
 * or with `worktree` (MIN-1233) a worktree for an issue, shared with the
 * conversations of the pull requests linked to it; for a pull request's head
 * branch; or for a free conversation's own `minddy-<code>` branch. `branch`
 * is what an entry point knows to create the worktree the first time (the
 * issue's suggested branch, the pull request's head); the desktop remembers
 * the session's worktree after that. A pull request from a fork has no branch
 * to check out in a worktree, whatever issue it is linked to.
 */
export function codeWorkspaceRequest(
  session: Pick<CodeSession, "id" | "origin" | "issueId">,
  options: { branch?: string | null; fromFork?: boolean; worktree?: boolean } = {},
): CodeWorkspaceRequest {
  const branch = options.branch ?? null;
  const worktree = options.worktree ? { worktree: true } : {};
  const onPullRequest = session.origin === "pull_request";
  if (onPullRequest && options.fromFork) {
    return { kind: "pull_request", issueId: session.issueId, branch, ...worktree, fromFork: true };
  }
  const head = { ...worktree, ...(onPullRequest && branch ? { pullRequestHead: true } : {}) };
  if (session.issueId) return { kind: "issue", issueId: session.issueId, branch, ...head };
  if (onPullRequest) return { kind: "pull_request", issueId: null, branch, ...head };
  return { kind: "free", issueId: null, branch: `minddy-${shortCode(session.id)}`, ...worktree };
}
