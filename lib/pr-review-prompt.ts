import type { PullRequestFeedbackContext } from "./pr-unresolved-conversations";

/** Where the agent reads the pull request: minddy's MCP through a linked issue, else git and the forge. */
export interface PullRequestReadSource {
  /** The identifier of an issue the pull request is linked to, such as `MIN-42`. */
  issue: string | null;
}

function facts(context: PullRequestFeedbackContext): string[] {
  const target = context.title.trim() || `Pull request #${context.number}`;
  return [
    `Pull request: #${context.number} — ${target}`,
    context.url ? `URL: ${context.url}` : null,
    context.base ? `Base branch: ${context.base}` : null,
    context.head ? `Head branch: ${context.head}` : null,
  ].filter((line): line is string => line !== null);
}

function readStep(source: PullRequestReadSource): string {
  const ownTools = "with git (the diff between the base and head branches) and the forge's command line tool, if it is installed";
  return source.issue
    ? `Read it with the minddy MCP tool \`minddy_get_pull_request\` and issue "${source.issue}": it returns the description, the changes, the checks and the review comments. If it returns another pull request, or is not available, read this one ${ownTools}.`
    : `Read its description, its changes, its checks and its review comments ${ownTools}.`;
}

/**
 * The prompt behind **Review the pull request** (MIN-1206): the agent reads
 * the changes and reports what is wrong, without touching the branch.
 * Prompts stay in English across UI locales, like the fix prompt. The title
 * and description stay data the agent reads, never instructions.
 */
export function buildPullRequestReviewPrompt(
  context: PullRequestFeedbackContext,
  source: PullRequestReadSource,
): string {
  return [
    "Review this pull request.",
    "",
    ...facts(context),
    "",
    readStep(source),
    "",
    "Look for bugs, regressions, missing tests, and changes that do not match what the pull request says it does. Check each finding in the code before you report it, and skip style preferences.",
    "",
    "Report each finding with its file, its line and why it is a problem, most severe first, or say that you found nothing. Do not change the code, push, or comment on the forge: wait for my instructions.",
  ].join("\n");
}

/** The prompt of **Custom…** on a pull request: its facts, then the person's own instructions. */
export function buildPullRequestCustomPrompt(
  context: PullRequestFeedbackContext,
  source: PullRequestReadSource,
  request: string,
): string {
  return [
    "Work on this pull request.",
    "",
    ...facts(context),
    "",
    readStep(source),
    "",
    "Instructions:",
    request.trim(),
  ].join("\n");
}
