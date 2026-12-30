import { shownCodeStatus } from "./code-agent/running-agents";
import type { CodeSession } from "./code-agent/sessions";
import type { PullRequestReadinessState } from "./pr-readiness";
import type { PullRequestListItem } from "./pull-request-contract";
import type { HomeSummaryIssue } from "./types";

/**
 * What waits for the reader on Home (MIN-1354), under the places they go back
 * to: agent conversations, pull requests and issues, the most pressing first.
 * Work that simply goes on is left to the boards, Code review and Agents. No
 * model is involved, so the order is plain and predictable.
 *
 * A piece of work appears once on the page. An agent that waits for the reader
 * stands for its issue and its pull request; a pull request shown stands for
 * its issues; a review asked of the reader, or a pull request of theirs that
 * can be merged, stays in the code review panel.
 */

/** Rows of the panel of what waits, at most. */
export const WAITING_SHOWN = 5;
/** Rows of the code review and inbox panels, at most. */
export const PANEL_ROWS = 3;
/** Issues among them, at most: the boards list every deadline. */
const DUE_SHOWN = 3;
/** Late issues nobody started, at most: a neglected backlog never hides the late work under way. */
const NOT_STARTED_SHOWN = 2;

/** Why a row is there, which is also what it says. */
export type WaitingState =
  | "waiting" // an agent asks something
  | "changes_requested" // a review asks for changes on the reader's pull request
  | "failed" // an agent stopped on an error nobody saw
  | "finished" // an agent handed the work back, unread
  | "due"; // an issue whose deadline is close or past

export type WaitingItem = { state: WaitingState; at: string } & (
  | { kind: "session"; session: CodeSession }
  | { kind: "pull_request"; pullRequest: PullRequestListItem }
  | { kind: "issue"; issue: HomeSummaryIssue }
);

/** The most blocking first. */
const RANK: Record<WaitingState, number> = { waiting: 0, changes_requested: 1, failed: 2, finished: 3, due: 4 };

export type ReviewRow = { state: "requested" | "ready"; pullRequest: PullRequestListItem };

export interface HomeWork {
  waiting: WaitingItem[];
  review: ReviewRow[];
}

export interface HomeWorkInput {
  now: number;
  sessions: readonly CodeSession[];
  /** The open pull requests of the linked repositories. */
  pullRequests: readonly PullRequestListItem[];
  /** Where the reader's own pull requests stand, for those read so far. */
  readiness: Readonly<Record<string, { state: PullRequestReadinessState } | undefined>>;
  /** The reader's open issues whose deadline is close or past, the earliest first. */
  dueSoon: readonly HomeSummaryIssue[];
  /** Whether a project is one the reader lists: not hidden, not trashed. */
  shown: (projectId: string) => boolean;
}

/** The reader's own open pull requests, drafts included, the last moved first. */
export function ownPullRequests(pullRequests: readonly PullRequestListItem[]): PullRequestListItem[] {
  return pullRequests
    .filter((pr) => pr.createdByMe && (pr.pr_state === "open" || pr.pr_state === "draft"))
    .sort((a, b) => b.updated_at.localeCompare(a.updated_at));
}

function sessionState(session: CodeSession, now: number): WaitingState | null {
  const status = shownCodeStatus(session, now);
  if (status === "waiting_input") return "waiting";
  // At work, or read already: the Agents page lists it, nothing here waits for the reader.
  if (status === "running" || !session.unread) return null;
  return status === "error" ? "failed" : "finished";
}

const linkedIssueIds = (pr: PullRequestListItem): string[] =>
  [...(pr.issues ?? []).map((issue) => issue.id), ...(pr.issue ? [pr.issue.id] : [])];

function compareWaiting(a: WaitingItem, b: WaitingItem): number {
  if (a.state !== b.state) return RANK[a.state] - RANK[b.state];
  // Deadlines read the other way round: the earliest first.
  return a.state === "due" ? a.at.localeCompare(b.at) : b.at.localeCompare(a.at);
}

export function homeWork({ now, sessions, pullRequests, readiness, dueSoon, shown }: HomeWorkInput): HomeWork {
  const visible = (projectId: string | null | undefined) => !projectId || shown(projectId);
  const items: WaitingItem[] = [];
  const takenIssues = new Set<string>();
  const takenPullRequests = new Set<string>();

  const listedPullRequests = pullRequests.filter((pr) => visible(pr.project?.id));
  const own = ownPullRequests(listedPullRequests);

  // Of two conversations on one issue, the one that asks for something shows.
  const conversations = sessions
    .filter((session) => !session.sideChatOf && visible(session.projectId))
    .flatMap((session): Extract<WaitingItem, { kind: "session" }>[] => {
      const state = sessionState(session, now);
      return state ? [{ kind: "session", session, state, at: session.updatedAt }] : [];
    })
    .sort(compareWaiting);
  for (const item of conversations) {
    const { session } = item;
    if (session.issueId && takenIssues.has(session.issueId)) continue;
    items.push(item);
    if (session.issueId) takenIssues.add(session.issueId);
    for (const pr of session.pullRequests) takenPullRequests.add(pr.id);
  }

  const review: ReviewRow[] = listedPullRequests
    .filter((pr) => pr.pr_state === "open" && pr.reviewRequestedForMe && !pr.createdByMe)
    .sort((a, b) => b.updated_at.localeCompare(a.updated_at))
    .map((pullRequest) => ({ state: "requested", pullRequest }));

  for (const pullRequest of own) {
    const issueIds = linkedIssueIds(pullRequest);
    if (takenPullRequests.has(pullRequest.prId)) {
      for (const id of issueIds) takenIssues.add(id);
      continue;
    }
    const readinessState = readiness[pullRequest.prId]?.state;
    if (readinessState === "ready") {
      review.push({ state: "ready", pullRequest });
    } else if (readinessState === "changes_requested") {
      items.push({ kind: "pull_request", pullRequest, at: pullRequest.updated_at, state: "changes_requested" });
    } else {
      continue;
    }
    for (const id of issueIds) takenIssues.add(id);
  }

  let due = 0;
  let notStarted = 0;
  for (const issue of dueSoon) {
    if (due === DUE_SHOWN) break;
    if (takenIssues.has(issue.id) || !visible(issue.project_id)) continue;
    if (isNotStarted(issue) && ++notStarted > NOT_STARTED_SHOWN) continue;
    due += 1;
    items.push({ kind: "issue", issue, state: "due", at: issue.due_date ?? "" });
  }

  return { waiting: items.sort(compareWaiting).slice(0, WAITING_SHOWN), review: review.slice(0, PANEL_ROWS) };
}

const isNotStarted = (issue: HomeSummaryIssue): boolean =>
  issue.status !== "in_progress" && issue.status !== "in_review";
