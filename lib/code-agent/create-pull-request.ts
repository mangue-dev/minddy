/**
 * The message "Create a pull request" sends to a conversation's agent
 * (MIN-1132). The agent does all of it with its own tools: minddy neither
 * pushes nor calls the forge, and follows the pull request once the agent
 * opened it. `identifier` is the conversation's issue, when it has one.
 */
export function buildCreatePullRequestPrompt(identifier: string | null): string {
  return [
    "Create a pull request for the work in this worktree.",
    "Commit what is not committed yet, push the branch, and open the pull request with your own tools, following this repository's conventions for commits, branches and pull requests. If you are on the default branch, create a branch first. If this branch already has an open pull request, push to it instead of opening another.",
    identifier
      ? `Keep ${identifier} in the branch name or the pull request title, or add a "Fixes ${identifier}" line to its description: this links the pull request to its issue in minddy.`
      : null,
    "Then give me its link. If something stops you, such as failing checks, a missing remote or a command line tool that isn't signed in, tell me instead of working around it.",
  ].filter(Boolean).join("\n\n");
}
