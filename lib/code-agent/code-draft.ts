import type { AssistantPageContext } from "@/lib/assistant-types";
import type { CodePullRequestTarget } from "./pull-request-target";
import type { CodeSessionOrigin, CodeTurnKind } from "./sessions";
import type { ResourceInput } from "@/lib/types";

/**
 * A conversation the Agent button prepares in the assistant's Code mode
 * (MIN-1206), once its settings are confirmed in the launch dialog
 * (MIN-1331): the composer opens on its record with `message` written in.
 * "Launch" means it: a written message starts at once (`autoSend`). An empty
 * one, as from "@", leaves the composer to the person.
 */
export interface CodeDraft {
  /** Names the composer, whose draft is kept under it while Chat shows. */
  key: string;
  /** Null for a conversation without a project (MIN-1308). */
  projectId: string | null;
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
  /**
   * Starts the conversation as soon as the composer can send `message`. An
   * agent of the person's already at work on the same record gets the
   * message in its composer instead: two agents would do the same work.
   */
  autoSend?: boolean;
  /** The agent works without the project's folder (MIN-1308), as chosen where the message was written. */
  withoutFolder?: boolean;
  /** Files sent with an `autoSend` message, as the composer they were attached in had them. */
  attachments?: ResourceInput[];
  /**
   * What its context pills show, in place of the page's own (MIN-1290): the
   * record it is about, not what happens to be open behind.
   */
  context: AssistantPageContext;
}

/** The context of a conversation on an issue. */
export function issueCodeContext(
  { issueId, projectId, identifier, title }: { issueId: string; projectId: string; identifier: string; title: string },
): AssistantPageContext {
  return { projectId, issueId, issueIdentifier: identifier, issueTitle: title };
}

/** On an issue. */
export function issueCodeDraft(
  issue: { issueId: string; projectId: string; branch: string; identifier: string; title: string },
  message: string,
  turnKind: CodeTurnKind | null = null,
): CodeDraft {
  const { issueId, projectId, branch } = issue;
  return {
    key: `issue:${issueId}`, projectId, origin: "issue", issueId, pullRequestId: null, branch, fromFork: false, message,
    turnKind, autoSend: message.trim() !== "", context: issueCodeContext(issue),
  };
}

/**
 * On several issues at once: a conversation belongs to one issue at most, so
 * this one is free, in their project, with the issues in its context. Issues
 * of several projects are only named by the message: what is in one project
 * stays out of a conversation the members of another can read.
 */
export function issuesCodeDraft(
  issues: readonly { issueId: string; projectId: string; identifier: string; title: string }[],
  projectId: string | null, message: string, turnKind: CodeTurnKind | null = null,
): CodeDraft {
  const draft = { ...freeCodeDraft(projectId, message), turnKind };
  if (projectId === null || issues.some((issue) => issue.projectId !== projectId)) return draft;
  return { ...draft, context: {
    projectId, issueIds: issues.map((issue) => issue.issueId), issueIdentifiers: issues.map((issue) => issue.identifier),
    issueTitles: issues.map((issue) => issue.title),
  } };
}

/** On a pull request, and its issue when it has one. */
export function pullRequestCodeDraft(target: CodePullRequestTarget, message: string,
  turnKind: CodeTurnKind | null = null): CodeDraft {
  return {
    key: `pr:${target.id}`, projectId: target.projectId, origin: "pull_request", issueId: target.issue?.id ?? null,
    pullRequestId: target.id, branch: target.branch, fromFork: target.fromFork, message, turnKind,
    autoSend: message.trim() !== "",
    context: {
      projectId: target.projectId, pullRequestId: target.id, prNumber: target.number,
      ...(target.branch ? { prHeadRef: target.branch } : {}),
      ...(target.issue
        ? { issueId: target.issue.id, issueIdentifier: target.issue.identifier, issueTitle: target.issue.title } : {}),
    },
  };
}

/** On a project's code alone, or on no project (MIN-1308). */
export function freeCodeDraft(projectId: string | null, message: string): CodeDraft {
  return {
    key: "free", projectId, origin: "free", issueId: null, pullRequestId: null, branch: null, fromFork: false, message,
    turnKind: null, autoSend: message.trim() !== "", context: projectId === null ? {} : { projectId },
  };
}
