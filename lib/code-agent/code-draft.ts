import type { CodePullRequestTarget } from "./pull-request-target";
import type { CodeSessionOrigin, CodeTurnKind } from "./sessions";

/**
 * A conversation the Build button prepares in the assistant's Code mode
 * (MIN-1206): the composer opens on its record with `message` written in,
 * and the person reviews it and sends it. Nothing starts on its own.
 */
export interface CodeDraft {
  /** Names the composer, whose draft is kept under it while Chat shows. */
  key: string;
  projectId: string;
  origin: CodeSessionOrigin;
  issueId: string | null;
  pullRequestId: string | null;
  /** The issue's suggested branch, or the pull request's head. */
  branch: string | null;
  fromFork: boolean;
  /** What the composer opens with; empty leaves it to the person. */
  message: string;
  /** What that message asks of the agent (MIN-1216), for the turn it starts; null for a message of the person's own. */
  turnKind: CodeTurnKind | null;
}

/** On an issue, in the worktree its conversations share. */
export function issueCodeDraft(
  { issueId, projectId, branch }: { issueId: string; projectId: string; branch: string },
  message: string,
  turnKind: CodeTurnKind | null = null,
): CodeDraft {
  return {
    key: `issue:${issueId}`, projectId, origin: "issue", issueId, pullRequestId: null, branch, fromFork: false, message,
    turnKind,
  };
}

/** On a pull request: on its head branch, in its issue's worktree when it has one. */
export function pullRequestCodeDraft(target: CodePullRequestTarget, message: string,
  turnKind: CodeTurnKind | null = null): CodeDraft {
  return {
    key: `pr:${target.id}`, projectId: target.projectId, origin: "pull_request", issueId: target.issue?.id ?? null,
    pullRequestId: target.id, branch: target.branch, fromFork: target.fromFork, message, turnKind,
  };
}

/** On a project's code alone, in a worktree of its own. */
export function freeCodeDraft(projectId: string, message: string): CodeDraft {
  return {
    key: "free", projectId, origin: "free", issueId: null, pullRequestId: null, branch: null, fromFork: false, message,
    turnKind: null,
  };
}
