import type { CodeWorkspaceRequest } from "./desktop";
import { CODE_REPLIES_INSTRUCTIONS } from "./next-replies";
import { CODE_SIDE_CHAT_INSTRUCTIONS } from "./side-chat";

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
  /** It is a side chat of another conversation (side-chat.ts). */
  sideChat?: boolean;
  /** Nobody follows it: it is a routine's run (MIN-1362). */
  neverAsks?: boolean;
}

/**
 * How the agent cites minddy records in the conversation (MIN-1325), which
 * draws each typed mention as a live pill, as it does for Numo
 * (docs/mentions.md). Everywhere else the agent writes in the repository or
 * on the forge, the same text would stay a raw link.
 */
const MENTIONS_INSTRUCTIONS = `In your messages, always name a minddy record by a typed mention: [@MIN-42](mention:issue/<id>), [@#12](mention:pull_request/<id>), likewise page, objective, project, routine, resource, secret, member (user_id), or [@Task notebook](mention:scratchpad/notebook). Its pill shows the title: don't repeat it.

<id> is the id minddy's tools return (minddy_get_pull_request for a pull request), never a number. Never invent it: without one, write plain text or the pull request's link. No mention in code, files, commits, the forge, question options or suggested replies: write the identifier.`;

/** Where a secret goes (MIN-1277): this conversation may have other readers. */
const SECRETS_INSTRUCTIONS = "When the person asks you to keep a password, a token, a key or an .env file, use minddy_create_secret: your shell sends the value, and you never print it. Never write one in a message, an issue, a comment or a page.";

/**
 * minddy's auto-merge and auto-fix, set for each pull request, win over what
 * the CLI would do by itself (MIN-1315). True whether they are on or off, since
 * the person changes them while the conversation runs.
 */
const PULL_REQUEST_OPTIONS = `In minddy, the person sets for each pull request whether it merges once ready (auto-merge) and whether you fix its failing CI and the files its security scan flags (auto-fix). This comes before the repository's instructions and your habits. After a push, do not turn on auto-merge, do not wait for the CI, watch it or schedule a check, nor say you will, unless they ask for it in this conversation: with auto-fix on, minddy messages you if it fails or if the scan flags a file.`;

/** The services the person connected in minddy (MIN-1365), which the CLI's own list of servers does not show. */
const MCP_CONNECTIONS_INSTRUCTIONS = "The person may have connected other services in minddy, such as an error tracker or a wiki. When a request needs a service you have no tool for, or a message names a \"minddy MCP server <id>\", look with minddy_list_mcp_tools and call its tools with minddy_call_mcp_tool; that id is the connection_id. Prefer your own server for a service you already have.";

/** A routine's run (MIN-1362): what it would ask is answered without anyone reading it. */
const ROUTINE_INSTRUCTIONS = "This conversation is a run of a routine: minddy started it on a schedule, and nobody is following it. Do not ask questions and do not wait for a confirmation or an approval: whatever you ask is answered automatically. When something is unclear, take the most reasonable option and say so. When a step cannot be done, or would destroy something the instructions do not mention, leave it out and carry on with the rest. End with a short message on what you did and what is left to do: the person reads it later, in the routine's history.";

/**
 * The agent runs as the person's own user, so a signal it sends reaches any of
 * their apps. MIN-1410: `pkill -f "next-server" -n` on macOS, where `-n` after
 * the pattern is a second pattern, stopped minddy's window and Chrome's tabs,
 * whose command lines hold `--num-raster-threads`. This text is on Claude
 * Code's command line, where a pattern can match it too: name no server,
 * browser or short option here that an agent may search for.
 */
const PROCESS_INSTRUCTIONS = "minddy, its other conversations and the person's apps run as the same user as you: a signal you send can stop them. Stop only processes you started, by process id or port. Before a pkill or killall, list what its pattern matches with pgrep, and put every option before the pattern: on macOS, one after it is a second pattern.";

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

/** How a project gets its folder from a conversation that has none (MIN-1292). */
const LINK_FOLDER_INSTRUCTIONS = "To start a project's code, or once you know where it is on this computer, link its folder with minddy_link_project_folder so that the project's next conversations work there. If the project itself does not exist yet, agree on its name and key and create it with minddy_create_project. For a new project, create the folder where the person wants it, not in your working folder, and make it a git repository if they want one. Link only a folder they named or confirmed.";

/**
 * No project's folder (MIN-1308): the folder is there because a CLI needs
 * one, and the person neither chose it nor sees it.
 */
function ownFolderContext(folder: string, project: boolean, workspace: CodeWorkspaceRequest | null, minddy: boolean): string {
  return [
    `${project ? "The person started this conversation without the project's folder" : "This conversation belongs to no project"}: it may be a question, some research or a personal task, with no code to look at. Your working folder, ${folder}, was empty at first and is this conversation's alone. minddy made it, and the person does not have it open.`,
    "When you write a file they will want, give its full path, or save it where they ask. When the request is about code or files you do not have, ask where they are.",
    ...(minddy ? [LINK_FOLDER_INSTRUCTIONS] : []),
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

export function codeAgentContext({ workspace, project, ownFolder, worktree, git, branch, minddy, sideChat = false, neverAsks = false }: CodeAgentContextInput): string {
  const lines = [
    "You are running inside minddy, an issue tracker. The person reads this conversation and answers you in minddy's app, sometimes from another device than this computer: write in your messages what they need to know rather than expecting them to look at this computer.",
    ownFolder !== null ? ownFolderContext(ownFolder, project, workspace, minddy)
      : worktree ? worktreeContext(workspace, branch) : git ? repositoryContext(workspace, branch) : plainFolderContext(workspace),
  ];
  lines.push(PROCESS_INSTRUCTIONS);
  if (workspace?.issueId && !workspace.issueHidden) {
    lines.push(minddy
      ? `This conversation is about minddy issue ${workspace.issueId}. Read its description, plan and comments with minddy's MCP tools (minddy_get_issue) when the request depends on them.`
      : `This conversation is about minddy issue ${workspace.issueId}.`);
  }
  if (minddy) lines.push("A message may name minddy records, such as \"minddy issue <id>\": minddy's MCP tools take those ids.", MCP_CONNECTIONS_INSTRUCTIONS, MENTIONS_INSTRUCTIONS, SECRETS_INSTRUCTIONS);
  if (git && ownFolder === null) lines.push(
    "When you open a pull request, open it from the branch you committed its work on: minddy finds it by its head branch and shows it in the conversation, which can have several.",
    PULL_REQUEST_OPTIONS,
  );
  if (sideChat) lines.push(CODE_SIDE_CHAT_INSTRUCTIONS);
  if (neverAsks) lines.push(ROUTINE_INSTRUCTIONS);
  lines.push(CODE_REPLIES_INSTRUCTIONS);
  return lines.join("\n\n");
}
