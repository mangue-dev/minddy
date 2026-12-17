import { shortCode } from "@/lib/app-urls";
import type { CodeWorkspaceRequest } from "./desktop";
import type { CodeSession } from "./sessions";

/**
 * The worktree a session asks the desktop for (MIN-1132): an issue's, shared
 * with the conversations of the pull requests linked to it; a pull request's
 * head branch; or a free conversation's own `minddy-<code>` branch. `branch`
 * is what an entry point knows to create the worktree the first time (the
 * issue's suggested branch, the pull request's head); the desktop remembers
 * the session's worktree after that.
 */
export function codeWorkspaceRequest(
  session: Pick<CodeSession, "id" | "origin" | "issueId">,
  options: { branch?: string | null; fromFork?: boolean } = {},
): CodeWorkspaceRequest {
  const branch = options.branch ?? null;
  if (session.issueId) return { kind: "issue", issueId: session.issueId, branch };
  if (session.origin === "pull_request") {
    return { kind: "pull_request", issueId: null, branch, ...(options.fromFork ? { fromFork: true } : {}) };
  }
  return { kind: "free", issueId: null, branch: `minddy-${shortCode(session.id)}` };
}
