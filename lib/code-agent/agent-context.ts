import type { CodeWorkspaceRequest } from "./desktop";
import { CODE_REPLIES_INSTRUCTIONS } from "./next-replies";

/**
 * What minddy tells a session's CLI about where it runs (MIN-1205): a short
 * text added to the CLI's own system prompt, never shown in the conversation.
 * The agent otherwise believes it talks to a terminal, does not know which
 * issue it works on, whether the folder is its own, nor that minddy follows
 * the pull request opened from its branch. Each adapter hands it over the way
 * its CLI takes one.
 *
 * The issue and the pull request it names are those the conversation shows as
 * context pills on its first message (page-context.ts, MIN-1290). Said here
 * too, they outlive a compaction; a pill the person turned off is not said.
 */

export interface CodeAgentContextInput {
  /** What the session works on; null when it asked for nothing in particular. */
  workspace: CodeWorkspaceRequest | null;
  /** The conversation belongs to a minddy project. */
  project: boolean;
  /** The folder minddy made for this conversation alone, which works outside any project's folder (MIN-1308). */
  ownFolder: string | null;
  /** It runs in a worktree minddy made, rather than in the project's folder on this computer. */
  worktree: boolean;
  /** The working folder is in git; otherwise it has no branch, commit nor pull request to speak of (MIN-1291). */
  git: boolean;
  /** The branch the working folder is on when the CLI starts. */
  branch: string | null;
  /** minddy's MCP server is connected to the session. */
  minddy: boolean;
  /** The CLI loads what the repository holds for it; otherwise its instruction files may not all reach the agent (repo-trust.ts). */
  ownSettings: boolean;
}

/**
 * How the agent cites minddy records in the conversation (MIN-1325), which
 * draws each typed mention as a live pill, as it does for Numo
 * (docs/mentions.md). Everywhere else the agent writes in the repository or
 * on the forge, the same text would stay a raw link.
 */
const MENTIONS_INSTRUCTIONS = `In your messages, cite each minddy record you name as a typed mention, [@Label](mention:<type>/<id>): minddy shows it as a pill with the record's current name (an issue's identifier and title), which opens it in one click, so don't repeat that name after it. Use one every time you name an issue ([@MIN-42](mention:issue/<id>)), a pull request ([@#12](mention:pull_request/<id>)), a page, an objective, a project, a routine, a member (their user_id) or a resource, in lists and tables too, instead of its bare identifier, title or URL. The task notebook is [@Task notebook](mention:scratchpad/notebook).

The id is minddy's own, as its MCP tools return it, never a number or an identifier such as MIN-42. For a pull request, it is the id minddy_get_pull_request returns, not the forge's. Look up an id you do not have when one call gives it, and never invent one: a record you did not resolve stays plain text, and a pull request a link to the forge. Write mentions as ordinary text, outside code formatting. Never put one in a file of the repository, a commit, a branch name, a pull request or comment on the forge, a question's options or the replies you suggest: write the plain identifier or link there.`;

const WORKTREE_FOR: Record<CodeWorkspaceRequest["kind"], string> = {
  issue: "an issue, shared by every conversation about it",
  pull_request: "a pull request, on its head branch",
  free: "this conversation",
};

function worktreeContext(workspace: CodeWorkspaceRequest | null, branch: string | null): string {
  const on = branch ? ` It is on the branch ${branch}: keep the work on this branch.` : "";
  return `Your working folder is a git worktree minddy made for ${WORKTREE_FOR[workspace?.kind ?? "free"]}.${on}`;
}

function isAboutPullRequest(workspace: CodeWorkspaceRequest): boolean {
  return workspace.kind === "pull_request" || workspace.pullRequestHead === true;
}

function pullRequestContext(workspace: CodeWorkspaceRequest): string[] {
  if (workspace.pullRequestHidden) return [];
  const fork = workspace.fromFork ? ", in a fork of the repository" : "";
  return [`This conversation is about a pull request whose head branch is ${workspace.branch}${fork}.`];
}

/** A folder without git (MIN-1291): nothing in it can be told apart or undone by git. */
function plainFolderContext(workspace: CodeWorkspaceRequest | null): string {
  return [
    "Your working folder is the one the person chose for this project on this computer, not one made for this conversation. It is not a git repository, though its subfolders may hold some: do not turn it into one unless the person asks. They and other conversations may be using it too, and git keeps no earlier version of its files: leave what you did not write as it is unless the request is about it.",
    ...(workspace?.branch && isAboutPullRequest(workspace) ? pullRequestContext(workspace) : []),
  ].join(" ");
}

/**
 * No project's folder (MIN-1308): the folder is there because a CLI needs
 * one, and the person neither chose it nor sees it.
 */
function ownFolderContext(folder: string, project: boolean, workspace: CodeWorkspaceRequest | null): string {
  return [
    `${project ? "The person started this conversation without the project's folder" : "This conversation belongs to no project"}: it may be a question, some research or a personal task, with no code to look at. Your working folder, ${folder}, was empty at first and is this conversation's alone. minddy made it, and the person does not have it open.`,
    "When you write a file they will want, give its full path, or save it where they ask. When the request is about code or files you do not have, ask where they are.",
    ...(workspace?.branch && isAboutPullRequest(workspace) ? pullRequestContext(workspace) : []),
  ].join(" ");
}

/** The person's own folder: what is in it may not be this conversation's, its branch included. */
function repositoryContext(workspace: CodeWorkspaceRequest | null, branch: string | null): string {
  const on = branch ? ` It is on the branch ${branch} now.` : "";
  const lines = [
    `Your working folder is the person's own copy of the repository, not one made for this conversation.${on} They and other conversations may be using it too: leave uncommitted changes you did not make as they are, and out of your commits.`,
  ];
  if (workspace?.branch && workspace.branch !== branch) {
    if (isAboutPullRequest(workspace)) {
      lines.push(...pullRequestContext(workspace));
    } else if (workspace.kind === "issue") {
      lines.push(`When this ${workspace.issueHidden ? "conversation" : "issue"}'s work needs a branch, name it ${workspace.branch}.`);
    }
  }
  return lines.join(" ");
}

export function codeAgentContext({ workspace, project, ownFolder, worktree, git, branch, minddy, ownSettings }: CodeAgentContextInput): string {
  const lines = [
    "You are running inside minddy, an issue tracker. The person reads this conversation and answers you in minddy's app, sometimes from another device than this computer: write in your messages what they need to know rather than expecting them to look at this computer.",
    ownFolder !== null ? ownFolderContext(ownFolder, project, workspace)
      : worktree ? worktreeContext(workspace, branch) : git ? repositoryContext(workspace, branch) : plainFolderContext(workspace),
  ];
  if (workspace?.issueId && !workspace.issueHidden) {
    lines.push(minddy
      ? `This conversation is about minddy issue ${workspace.issueId}. Read its description, plan and comments with minddy's MCP tools (minddy_get_issue) when the request depends on them.`
      : `This conversation is about minddy issue ${workspace.issueId}.`);
  }
  if (minddy) lines.push("A message may name minddy records, such as \"minddy issue <id>\": minddy's MCP tools take those ids.", MENTIONS_INSTRUCTIONS);
  // Nobody wrote instructions in a folder that was empty.
  if (!ownSettings && ownFolder === null) lines.push("The folder's instructions for agents (CLAUDE.md, AGENTS.md) may be missing from this conversation. Before you work, read the ones at the top of your working folder that you were not given, and those of a folder you are about to work in.");
  if (git && ownFolder === null) lines.push("When you open a pull request, open it from the branch you committed its work on: minddy finds it by its head branch and shows it in the conversation, which can have several.");
  lines.push(CODE_REPLIES_INSTRUCTIONS);
  return lines.join("\n\n");
}
