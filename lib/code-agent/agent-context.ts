import type { CodeWorkspaceRequest } from "./desktop";

/**
 * What minddy tells a session's CLI about where it runs (MIN-1205): a short
 * text added to the CLI's own system prompt, never shown in the conversation.
 * The agent otherwise believes it talks to a terminal, does not know which
 * issue its worktree is for, nor that minddy follows the pull request opened
 * from its branch. Each adapter hands it over the way its CLI takes one.
 */

export interface CodeAgentContextInput {
  /** The worktree the session asked for; null for a session that works in the repository itself. */
  workspace: CodeWorkspaceRequest | null;
  /** The branch the working folder is on when the CLI starts. */
  branch: string | null;
  /** minddy's MCP server is connected to the session. */
  minddy: boolean;
}

const WORKTREE_FOR: Record<CodeWorkspaceRequest["kind"], string> = {
  issue: "an issue, shared by every conversation about it",
  pull_request: "a pull request, on its head branch",
  free: "this conversation",
};

export function codeAgentContext({ workspace, branch, minddy }: CodeAgentContextInput): string {
  const lines = [
    "You are running inside minddy, an issue tracker. The person reads this conversation and answers you in minddy's app, sometimes from another device than this computer: write in your messages what they need to know rather than expecting them to look at this computer.",
  ];
  if (workspace) {
    const on = branch ? ` It is on the branch ${branch}: keep the work on this branch.` : "";
    lines.push(`Your working folder is a git worktree minddy made for ${WORKTREE_FOR[workspace.kind]}.${on}`);
  }
  if (workspace?.issueId) {
    lines.push(minddy
      ? `This conversation is about minddy issue ${workspace.issueId}. Read its description, plan and comments with minddy's MCP tools (minddy_get_issue) when the request depends on them.`
      : `This conversation is about minddy issue ${workspace.issueId}.`);
  }
  if (minddy) lines.push("A message may name minddy records, such as \"minddy issue <id>\": minddy's MCP tools take those ids.");
  lines.push("When you open a pull request, open it from this branch: minddy finds it by its head branch and shows it in the conversation.");
  return lines.join("\n\n");
}
