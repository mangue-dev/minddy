import { shownCodeStatus } from "./code-agent/running-agents";
import type { CodeSession } from "./code-agent/sessions";
import { PRIORITY_RANK, type IssueStatus } from "./issue-constants";
import type { PullRequestReadinessState } from "./pr-readiness";
import type { PullRequestListItem } from "./pull-request-contract";
import type { HomeSummaryIssue, HomeSummaryPage } from "./types";

/**
 * What Home offers to pick up again (MIN-1354): agent conversations, pull
 * requests, issues and pages, in one list. First what waits for the reader,
 * then what is in progress, the last moved first. No model is involved, so
 * the order is plain and predictable.
 *
 * A piece of work appears once on the page. The agent working on an issue
 * stands for that issue and for its pull request; a pull request stands for
 * its issues; a review asked of the reader, or a pull request of theirs that
 * can be merged, stays in the code review panel.
 */

/** Cards of the Resume section, at most. */
export const RESUME_SHOWN = 6;
/** Issues offered instead when nothing is in progress. */
export const TO_START_SHOWN = 3;
/** Rows of the code review and inbox panels, at most. */
export const PANEL_ROWS = 3;
/** Pages among the cards, at most: reading notes never push the work out. */
const PAGES_SHOWN = 2;
/** Late issues nobody started, at most: a neglected backlog never hides the work under way. */
const NOT_STARTED_SHOWN = 2;
/** A conversation its owner has already read counts as open work this long. */
const QUIET_SESSION_MS = 7 * 86_400_000;
/** A page not touched for longer than this is no longer work in progress. */
const PAGE_MS = 14 * 86_400_000;

/** Why a card is there, which is also what it says. */
export type ResumeState =
  | "waiting" // an agent asks something
  | "changes_requested" // a review asks for changes on the reader's pull request
  | "failed" // an agent stopped on an error nobody saw
  | "finished" // an agent handed the work back, unread
  | "due" // an issue whose deadline is close or past
  | "in_progress"
  | "recent"; // open work with nothing to say about it: a page, a quiet conversation

export type ResumeItem = { state: ResumeState; at: string } & (
  | { kind: "session"; session: CodeSession }
  | { kind: "pull_request"; pullRequest: PullRequestListItem }
  | { kind: "issue"; issue: HomeSummaryIssue }
  | { kind: "page"; page: HomeSummaryPage }
);

/** What waits for the reader, the most blocking first. The other states follow by date. */
const ATTENTION: Partial<Record<ResumeState, number>> = {
  waiting: 0, changes_requested: 1, failed: 2, finished: 3, due: 4,
};

export type ReviewRow = { state: "requested" | "ready"; pullRequest: PullRequestListItem };

/** An issue to start, `due` when its deadline is close or past. */
export type StartItem = { issue: HomeSummaryIssue; due: boolean };

export interface HomeWork {
  resume: ResumeItem[];
  /** The next issues to start; empty as soon as there is something to resume. */
  toStart: StartItem[];
  review: ReviewRow[];
}

export interface HomeWorkInput {
  now: number;
  sessions: readonly CodeSession[];
  /** The open pull requests of the linked repositories. */
  pullRequests: readonly PullRequestListItem[];
  /** Where the reader's own pull requests stand, for those read so far. */
  readiness: Readonly<Record<string, { state: PullRequestReadinessState } | undefined>>;
  /** The reader's open issues. */
  assigned: readonly HomeSummaryIssue[];
  /** Those whose deadline is close or past, the earliest first. */
  dueSoon: readonly HomeSummaryIssue[];
  pages: readonly HomeSummaryPage[];
  /** Whether a project is one the reader lists: not hidden, not trashed. */
  shown: (projectId: string) => boolean;
}

/** The reader's own open pull requests, drafts included, the last moved first. */
export function ownPullRequests(pullRequests: readonly PullRequestListItem[]): PullRequestListItem[] {
  return pullRequests
    .filter((pr) => pr.createdByMe && (pr.pr_state === "open" || pr.pr_state === "draft"))
    .sort((a, b) => b.updated_at.localeCompare(a.updated_at));
}

function sessionState(session: CodeSession, now: number): ResumeState | null {
  const status = shownCodeStatus(session, now);
  if (status === "waiting_input") return "waiting";
  if (status === "running") return "in_progress";
  if (session.unread) return status === "error" ? "failed" : "finished";
  // Read and quiet: still open work for a while, unless its pull requests all ended.
  const ended = session.pullRequests.length > 0 &&
    session.pullRequests.every((pr) => pr.state === "merged" || pr.state === "closed");
  return !ended && now - Date.parse(session.updatedAt) < QUIET_SESSION_MS ? "recent" : null;
}

const linkedIssueIds = (pr: PullRequestListItem): string[] =>
  [...(pr.issues ?? []).map((issue) => issue.id), ...(pr.issue ? [pr.issue.id] : [])];

function compareResume(a: ResumeItem, b: ResumeItem): number {
  const rank = (item: ResumeItem) => ATTENTION[item.state] ?? 5;
  if (rank(a) !== rank(b)) return rank(a) - rank(b);
  // Deadlines read the other way round: the earliest first.
  return a.state === "due" ? a.at.localeCompare(b.at) : b.at.localeCompare(a.at);
}

export function homeWork({
  now, sessions, pullRequests, readiness, assigned, dueSoon, pages, shown,
}: HomeWorkInput): HomeWork {
  const visible = (projectId: string | null | undefined) => !projectId || shown(projectId);
  const items: ResumeItem[] = [];
  const takenIssues = new Set<string>();
  const takenPullRequests = new Set<string>();

  const listedPullRequests = pullRequests.filter((pr) => visible(pr.project?.id));
  const own = ownPullRequests(listedPullRequests);
  const ownIds = new Set(own.map((pr) => pr.prId));

  // The conversations that ask for something come before the quiet ones, so an
  // issue or a pull request two of them share shows the one that matters.
  const conversations = sessions
    .filter((session) => !session.sideChatOf && visible(session.projectId))
    .flatMap((session): Extract<ResumeItem, { kind: "session" }>[] => {
      const state = sessionState(session, now);
      return state ? [{ kind: "session", session, state, at: session.updatedAt }] : [];
    })
    .sort(compareResume);
  for (const item of conversations) {
    const { session, state } = item;
    if (session.issueId && takenIssues.has(session.issueId)) continue;
    // Nothing new in it: its open pull request says more about where the work stands.
    if (state === "recent" && session.pullRequests.some((pr) => ownIds.has(pr.id))) continue;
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
    } else {
      items.push({ kind: "pull_request", pullRequest, at: pullRequest.updated_at,
        state: readinessState === "changes_requested" ? "changes_requested" : "in_progress" });
    }
    for (const id of issueIds) takenIssues.add(id);
  }

  const seen = new Set<string>();
  const addIssue = (issue: HomeSummaryIssue, state: "due" | "in_progress") => {
    if (seen.has(issue.id) || takenIssues.has(issue.id) || !visible(issue.project_id)) return;
    seen.add(issue.id);
    items.push({ kind: "issue", issue, state, at: state === "due" ? issue.due_date ?? "" : issue.updated_at });
  };
  let notStarted = 0;
  for (const issue of dueSoon) {
    if (isNotStarted(issue) && !takenIssues.has(issue.id) && visible(issue.project_id) && ++notStarted > NOT_STARTED_SHOWN) continue;
    addIssue(issue, "due");
  }
  for (const issue of assigned) {
    if (issue.status === "in_progress" || issue.status === "in_review") addIssue(issue, "in_progress");
  }

  for (const page of pages.filter((candidate) =>
    visible(candidate.project_id) && now - Date.parse(candidate.updated_at) < PAGE_MS).slice(0, PAGES_SHOWN)) {
    items.push({ kind: "page", page, state: "recent", at: page.updated_at });
  }

  // A close deadline on an issue nobody started is not work to resume: alone,
  // it opens the issues to start instead.
  const started = items.some((item) => item.kind !== "issue" || item.state !== "due" || !isNotStarted(item.issue));
  const due = new Set(dueSoon.map((issue) => issue.id));
  return {
    resume: started ? items.sort(compareResume).slice(0, RESUME_SHOWN) : [],
    toStart: started ? [] : orderToStart(
      [...dueSoon, ...assigned.filter((issue) => !due.has(issue.id))]
        .filter((issue) => visible(issue.project_id) && !takenIssues.has(issue.id)), due,
    ).slice(0, TO_START_SHOWN),
    review: review.slice(0, PANEL_ROWS),
  };
}

const isNotStarted = (issue: HomeSummaryIssue): boolean =>
  issue.status !== "in_progress" && issue.status !== "in_review";

const START_RANK: Partial<Record<IssueStatus, number>> = { todo: 0, backlog: 1 };

/** The next issues to start: close deadlines, then ready before backlog, then by priority, the last moved first. */
function orderToStart(issues: readonly HomeSummaryIssue[], due: ReadonlySet<string>): StartItem[] {
  const rank = (issue: HomeSummaryIssue) => (due.has(issue.id) ? -1 : START_RANK[issue.status] ?? 2);
  return [...issues].sort((a, b) =>
    rank(a) - rank(b) ||
    (due.has(a.id) ? (a.due_date ?? "").localeCompare(b.due_date ?? "") : 0) ||
    PRIORITY_RANK[b.priority] - PRIORITY_RANK[a.priority] ||
    b.updated_at.localeCompare(a.updated_at))
    .map((issue) => ({ issue, due: due.has(issue.id) }));
}
