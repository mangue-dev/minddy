import { shortCode } from "@/lib/app-urls";
import type { AssistantPageContext } from "@/lib/assistant-types";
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
 * to check out in a worktree, whatever issue it is linked to. `context` is
 * what went with the first message (MIN-1290): the issue or the pull request
 * the person left out of it is not told to the agent either.
 */
export function codeWorkspaceRequest(
  session: Pick<CodeSession, "id" | "origin" | "issueId">,
  options: { branch?: string | null; fromFork?: boolean; worktree?: boolean; context?: AssistantPageContext } = {},
): CodeWorkspaceRequest {
  const branch = options.branch ?? null;
  const onPullRequest = session.origin === "pull_request";
  const { context } = options;
  const shared = {
    ...(options.worktree ? { worktree: true } : {}),
    ...(context && session.issueId && !context.issueId ? { issueHidden: true } : {}),
    ...(context && onPullRequest && !context.pullRequestId ? { pullRequestHidden: true } : {}),
  };
  if (onPullRequest && options.fromFork) {
    return { kind: "pull_request", issueId: session.issueId, branch, ...shared, fromFork: true };
  }
  const head = { ...shared, ...(onPullRequest && branch ? { pullRequestHead: true } : {}) };
  if (session.issueId) return { kind: "issue", issueId: session.issueId, branch, ...head };
  if (onPullRequest) return { kind: "pull_request", issueId: null, branch, ...head };
  return { kind: "free", issueId: null, branch: `minddy-${shortCode(session.id)}`, ...shared };
}
