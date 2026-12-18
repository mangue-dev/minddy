import { shortCode } from "@/lib/app-urls";
import type { CodeWorkspaceRequest } from "./desktop";
import type { CodeSession } from "./sessions";

/**
 * The worktree a session asks the desktop for (MIN-1132): an issue's, shared
 * with the conversations of the pull requests linked to it; a pull request's
 * head branch; or a free conversation's own `minddy-<code>` branch. `branch`
 * is what an entry point knows to create the worktree the first time (the
 * issue's suggested branch, the pull request's head); the desktop remembers
 * the session's worktree after that. A pull request from a fork has no branch
 * to work on here, whatever issue it is linked to.
 */
export function codeWorkspaceRequest(
  session: Pick<CodeSession, "id" | "origin" | "issueId">,
  options: { branch?: string | null; fromFork?: boolean } = {},
): CodeWorkspaceRequest {
  const branch = options.branch ?? null;
  const onPullRequest = session.origin === "pull_request";
  if (onPullRequest && options.fromFork) return { kind: "pull_request", issueId: null, branch, fromFork: true };
  const head = onPullRequest && branch ? { pullRequestHead: true } : {};
  if (session.issueId) return { kind: "issue", issueId: session.issueId, branch, ...head };
  if (onPullRequest) return { kind: "pull_request", issueId: null, branch, ...head };
  return { kind: "free", issueId: null, branch: `minddy-${shortCode(session.id)}` };
}
