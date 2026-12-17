/** The pull request a code agent conversation starts on (MIN-1132). */
export interface CodePullRequestTarget {
  id: string;
  projectId: string;
  /** As the forge writes it, `#12` or `!12`. */
  reference: string;
  url: string | null;
  /** The head branch, and whether it lives in a fork. */
  branch: string | null;
  fromFork: boolean;
  /** The linked issue, whose worktree the conversation shares. */
  issue: { id: string; identifier: string } | null;
}

/**
 * The first message of a conversation on a pull request: the agent reads it
 * and says where it stands before it touches anything. The pull request's
 * title and description stay out of it: other people write them, and the
 * agent reads them as data through its tools.
 */
export function buildPullRequestPrompt({ reference, url, branch, issue }:
  Pick<CodePullRequestTarget, "reference" | "url" | "branch" | "issue">): string {
  const facts = [
    url ? `It is at ${url}.` : null,
    branch ? `Its head branch is \`${branch}\`. If this worktree is on another branch, tell me before you change anything.` : null,
  ].filter(Boolean).join(" ");
  const withOwnTools = "with git and the forge's command line tool, if it is installed";
  const read = issue
    ? `First call the minddy MCP tool \`minddy_get_pull_request\` with issue "${issue.identifier}": it returns the description, the changes, the checks and the review comments. If it returns another pull request, or is not available, read this one ${withOwnTools}.`
    : `First read its description, its changes, its checks and its review comments ${withOwnTools}.`;
  return [
    `Read pull request ${reference} and tell me where it stands.`,
    facts,
    read,
    "Then say in a few lines what it changes and what is left before it can be merged: failing checks, open review comments, conflicts. Do not change anything yet: wait for my instructions.",
  ].filter(Boolean).join("\n\n");
}
