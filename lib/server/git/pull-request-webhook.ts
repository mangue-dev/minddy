import "server-only";

import { afterOrNow } from "@/lib/server/after-safe";
import type { PrActionEventType } from "@/lib/pr-events";
import type { PrLivePart } from "@/lib/pr-live";
import type { PullRequestState } from "@/lib/pull-request-contract";
import type { RepoProviderId } from "@/lib/repo-providers";
import { applyForgePrToIssue } from "@/lib/server/agent/pr-activity";
import { backfillPendingPrComments } from "@/lib/server/agent/pr-comment-sync";
import { broadcastPrChanged, broadcastPrChangedByNumber } from "@/lib/server/agent/pr-live";
import { scanPullRequestSecurity } from "@/lib/server/agent/pr-security-scan";
import {
  notifyPullRequestOpened, notifyPullRequestOwners, notifyPullRequestReviewRequested,
} from "@/lib/server/agent/pr-notify";
import {
  findPullRequestByNumber,
  type PullRequestUpsertOutcome,
} from "@/lib/server/agent/pull-requests";
import { journalPullRequestSignal } from "@/lib/server/numo/forge-signals";
import { enablePendingAutoMerge } from "@/lib/server/code-sessions/pull-request-defaults";
import { followPullRequests } from "@/lib/server/code-sessions/repository";
import { reconcilePullRequestCommits } from "@/lib/server/git/commit-ingest";

type PullRequestRow = NonNullable<PullRequestUpsertOutcome["row"]>;

/**
 * One pull request (GitHub) or merge request (GitLab) delivery, reduced to
 * what the shared sequence needs. Each receiver parses its own payload into
 * this shape; every divergence between the forges is one of these fields.
 */
export interface ForgePullRequestEvent {
  provider: RepoProviderId;
  repoFullName: string;
  number: number;
  /** Writes the pull request row, or null when the action is not ingested. */
  ingest: (() => Promise<PullRequestUpsertOutcome | null>) | null;
  /** Commits the merge produced, handed to the reconcile of a merged pull request. */
  mergeCommitShas: readonly string[];
  /** Best-effort bookkeeping that runs once the row is written, stale or not (GitHub's edit history). */
  afterIngest?: () => Promise<void>;
  /**
   * The reviewers this delivery asked, when a person asked them. Runs before
   * the stale check, which is why it receives the ingestion: GitHub signals a
   * request whose snapshot ties with the stored one, GitLab never signals a
   * stale one.
   */
  reviewRequest: (ingestion: PullRequestUpsertOutcome | null) => Promise<{
    pullRequest: PullRequestRow;
    reviewerLogins: string[];
  } | null>;
  /** The delivery opened the pull request. */
  opened: boolean;
  /** A bot opened it (GitHub): its pull requests are not announced. */
  openedByBot: boolean;
  /** The forge merged it by itself once it was ready. */
  autoMerged: boolean;
  actor: { accountId: string | null; login: string | null };
  /** The delivery carried new commits: the commits tab moves too. */
  pushedCommits: boolean;
  /** The state the delivery sets, null when it carries none (a push). */
  state: PullRequestState | null;
  /** The gesture to trace on the linked tickets. */
  actionType: PrActionEventType | null;
  /** The forge instant of the gesture. */
  occurredAt: string | null;
  /** The gesture is the echo of an in-app action: the state still syncs, the gesture is not traced again. */
  isEcho: (actionType: PrActionEventType | null) => Promise<boolean>;
}

/**
 * The sequence both forges follow for a pull request delivery: ingest the row,
 * drop a stale delivery, reconcile commits, signal review requests, announce
 * a new pull request, broadcast to the open panel, then sync the tickets.
 */
export async function handleForgePullRequestEvent(event: ForgePullRequestEvent): Promise<void> {
  const { provider, repoFullName, number } = event;

  // Ingestion FIRST (MIN-143): the PR exists in minddy whether Numo or a human
  // opened it, and the ticket link below rereads the row just written.
  const ingestion = event.ingest ? await event.ingest() : null;
  const ingested = ingestion?.row ?? null;
  // A stale or replayed delivery must not drive runs, ticket status,
  // notifications or activity once the row refused its snapshot.
  const stale = !!ingestion && !ingestion.applied;

  // A ticket linked by this event receives the comments the PR already
  // carries (MIN-802). Off the response path; each link is imported once.
  if (ingested) afterOrNow(() => backfillPendingPrComments(ingested));

  // The pull request takes the commits that are its own (MIN-1037).
  if (ingested && !stale) {
    await reconcilePullRequestCommits(ingested, ingested.state === "merged" ? [...event.mergeCommitShas] : []);
    // The conversation whose agent opened it follows it (MIN-1132).
    await followPullRequests(event, [ingested]);
    // A draft now ready takes the auto-merge that waited for it (MIN-1315).
    afterOrNow(() => enablePendingAutoMerge([ingested]));
  }
  // Opened, reopened, ready for review or given new commits: the security scan
  // reads the new head once (MIN-1329). Drafts wait until they are ready. A
  // stale delivery counts too: the row may already hold this state because it
  // was set from minddy, and the scan reads the forge again before it starts.
  if (ingested?.state === "open" && (event.pushedCommits || event.state === "open")) {
    afterOrNow(() => scanPullRequestSecurity(ingested));
  }

  await event.afterIngest?.();

  // Background Numo (MIN-926).
  const request = await event.reviewRequest(ingestion);
  if (request) {
    await journalPullRequestSignal({
      provider,
      pullRequest: request.pullRequest,
      type: "pr_review_requested",
      reviewerLogins: request.reviewerLogins,
    });
    await notifyPullRequestReviewRequested(request.pullRequest, request.reviewerLogins, event.actor);
  }

  if (stale) return;

  // Inbox. Before the echo guards: whoever acts from minddy acts under their
  // own forge account, and hears nothing of their own gesture.
  if (event.opened && !event.openedByBot) {
    await notifyPullRequestOpened(ingested, event.actor);
  } else if (event.actionType === "pr_accepted") {
    await notifyPullRequestOwners(ingested, "pr_merged", event.actor, { automatic: event.autoMerged });
  } else if (event.actionType === "pr_approved") {
    await notifyPullRequestOwners(ingested ?? await findPullRequestByNumber({ provider, repoFullName, number }),
      "pr_approved", event.actor);
  }

  // Direct: the header moved. The conversation moves with it, since it carries
  // the pull request's activity (MIN-159). Issued before the echo guards: the
  // pull request moved whoever acted.
  const parts: PrLivePart[] = event.pushedCommits ? ["pr", "conversation", "commits"] : ["pr", "conversation"];
  if (ingested) {
    broadcastPrChanged(ingested.id, parts);
  } else {
    await broadcastPrChangedByNumber({ provider, repoFullName, number, parts });
  }

  // Two independent axes: a push changes no state but is still traced.
  if (!event.state && !event.actionType) return;

  // Only an event that itself changes the state may move the tickets: falling
  // back to the stored state would put a ticket the user moved by hand back
  // to `in_review` on every push.
  const linkedPr = event.state ? await findPullRequestByNumber({ provider, repoFullName, number }) : null;
  const currentState = event.state ? (linkedPr?.state ?? ingested?.state ?? event.state) : null;
  const echoed = await event.isEcho(event.actionType);

  await applyForgePrToIssue({
    provider,
    repoFullName,
    prNumber: number,
    prState: currentState,
    actionType: echoed ? null : event.actionType,
    accountId: event.actor.accountId,
    login: event.actor.login,
    occurredAt: event.occurredAt,
  });
}
