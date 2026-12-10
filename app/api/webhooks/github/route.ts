import { type NextRequest, NextResponse } from "next/server";
import { repositoryStorageName } from "@/lib/server/git/repository-name-content";
import { getServiceClient } from "@/lib/supabase-service";
import { verifyHmacSha256Signature } from "@/lib/server/forge-relay/hmac";
import { isManagedForgeEnabled } from "@/lib/managed-services";
import { enqueueRelayDeliveryForPayload } from "@/lib/server/forge-relay/fanout";
import { resolveRelayWebhookSecret } from "@/lib/server/forge-relay/relay-webhook-secret";
import {
  applyForgePrToIssue,
  isPrActionEcho,
  recordForgePrGesture,
} from "@/lib/server/agent/pr-activity";
import { notifyPullRequestOpened } from "@/lib/server/agent/pr-opened-notify";
import {
  githubPrState,
  githubPrStateForAction,
  isPullRequestComment,
  prActionForPullRequest,
  prActionForReview,
  prEventOccurredAt,
} from "@/lib/server/agent/pr-webhook-core";
import {
  normalizeGithubIssueCommentEvent,
  normalizeGithubIssueDependencyEvent,
  normalizeGithubIssueEvent,
} from "@/lib/server/git/issue-sync-core";
import {
  syncGithubIssueComment,
  syncGithubIssueDependency,
  syncRemoteIssueEvent,
} from "@/lib/server/git/issue-sync";
import { isReplayedForgeDelivery, releaseForgeDelivery } from "@/lib/server/git/webhook-dedup";
import { reconcileRepoRename } from "@/lib/server/git/repo-rename";
import { ingestPush, reconcilePullRequestCommits } from "@/lib/server/git/commit-ingest";
import { normalizeGithubPush } from "@/lib/server/git/push-core";
import {
  findPullRequestByNumber,
  findPullRequestsByHeadSha,
  resolveIssueForPr,
  upsertPullRequestWithOutcome,
  type PullRequestUpsertOutcome,
} from "@/lib/server/agent/pull-requests";
import { recordPrCommentEditQuiet } from "@/lib/server/agent/pr-comment-edits";
import { afterOrNow } from "@/lib/server/after-safe";
import {
  FAILED_CHECK_CONCLUSIONS,
  FAILED_STATUS_STATES,
  journalPullRequestSignal,
} from "@/lib/server/numo/forge-signals";
import { backfillPendingPrComments, syncPrCommentToIssues } from "@/lib/server/agent/pr-comment-sync";
import {
  mirrorFromGithubConversationComment,
  mirrorFromGithubReview,
  mirrorFromGithubReviewComment,
  type GithubPrReviewCommentSource,
  type PrCommentMirrorAction,
} from "@/lib/pr-comment-mirror";
import { PR_BODY_COMMENT_ID } from "@/lib/pr-review-reactions";
import { handleForgeNumoMention } from "@/lib/server/agent/pr-mention";
import {
  broadcastPrChanged,
  broadcastPrChangedByNumber,
} from "@/lib/server/agent/pr-live";
import type { PrLivePart } from "@/lib/pr-live";
import type { PrActionEventType } from "@/lib/pr-events";

/**
 * POST /api/webhooks/github — webhook receiver from the GitHub App (MIN-47/MIN-46).
 *
 * We check the HMAC signature (`X-Hub-Signature-256`) then we synchronize the state
 * Pull Requests from the repository:
 * - `pull_request` → INGEST the PR in `pull_requests` (MIN-143: from Numo or
 * of a human, it's the same fact of the repository), so the in-app review
 * reflects the real state on the GitHub side, AND trace in the activity
 * of the related issue what was done DIRECTLY on GitHub: open (`opened`),
 *    push commits (`synchronize`), accept or reject (`closed`).
 * - `pull_request_review` → trace “approved the PR” / “requested changes”,
 * and “commented on the PR” when the review carries a message. Reviews
 * “dismissed” are ignored. A human review's message is also MIRRORED as a
 * comment on every linked ticket, and follows its edits (MIN-802).
 * - `pull_request_review_comment` → trace “commented the PR code”. A
 * review of N remarks arrives in N events: they are grouped in one line
 *    (`collapsesInBurst`). Each remark — bots included — is also mirrored on
 *    the linked tickets with its code excerpt; replies thread under their
 *    root; edits and deletions follow (MIN-802).
 * - `pull_request_review_thread` (resolved/unresolved) → writes NOTHING: the
 * resolution of a thread lives at the forge (MIN-139), not at minddy. The event
 * is only there for live — without it, resolving a thread on github.com would not work.
 * was seen in the open panel only when reloading.
 * - `check_run` (requested/completed), `check_suite`
 * (requested/rerequested/completed), `status`, `deployment_status` → same:
 * nothing to write, the CI is not in base. They push the direct so that the CI
 * banner updates without wait for the next poll round.
 * - `issue_comment` (on a PR) → mirrors a HUMAN comment on the linked tickets
 * (created, edited, deleted — MIN-802), traces “commented the PR”, and triggers the
 * rereading of Numo if the message MENTIONS it (MIN-162). Write `@numo`
 * from github.com therefore does the same thing as writing it from minddy — except
 * that the expense is borne by the project owner of the linked ticket, due to lack of
 * minddy account behind the author (see `lib/server/agent/pr-mention`).
 *  - `issues` (opened/closed/reopened) → one-way synchronization of
 * from the repository to the projects that activated it (MIN-97). One Way :
 * minddy never writes at GitHub.
 *  - `push` → commit tracking (MIN-1037), for work pushed without a pull
 * request: a commit that names an issue attaches it and starts it,
 * `Fixes MIN-42` on the default branch completes it, and a branch named after
 * an issue starts it. Commits of a live pull request, and the commit its merge
 * produced, are that pull request's (see `lib/server/git/commit-ingest`).
 * Any other event (ping, etc.) is simply acknowledged.
 *
 * DIRECT (MIN-161): each path also pushes a `changed` on the topic of
 * the PR (`broadcastPrChanged*`), which NAMES the affected parts — the panel
 * open will reread at the forge, with the token of the one who looks. This
 * broadcast passes BEFORE the guards `isBot` / `isPrActionEcho`: these guards
 * protect ACTIVITY and notifications from duplicate, but the fact that PR
 * moved is true in all cases, including when the actor is the bot or
 * when it is the echo of our own writing. Cost assumed: a round trip of
 * too much forge for the author of the gesture, absorbed by customer coalescing.
 *
 * INSTALLATION PREREQUISITES — events the GitHub App subscribes to
 * (App settings, "Permissions & events"). Without them, the event is never
 * delivered. GitHub only lists an event once the App holds its permission:
 * `issue_comment`, `pull_request_review_comment` — comments, otherwise
 * the corresponding activity lines do not appear;
 * `pull_request_review_thread` — the resolution of a live thread;
 * `issues`, `issue_dependencies` — the issue sync (Issues permission);
 * `push` — commit tracking (Contents permission, read-only);
 * `check_run`, `check_suite` (Checks), `status` (Commit statuses),
 * `deployment_status` (Deployments) — the live CI and deployment card.
 * `check_suite` alone is not enough: GitHub Actions sends it only when the
 * suite completes, so checks in progress move live only with `check_run`.
 *
 * Anti-duplicate: minddy in-app actions (merge/close/request changes)
 * are already drawn on the road side with the precise HUMAN actor. Their webhook echo is
 * issued by the GitHub App BOT (`sender.type === "Bot"`) → we ignore it here.
 * Only actions done by a HUMAN on GitHub produce activity.
 *
 * Fail-closed: invalid signature → 401. Secret not deployed → 503 without anything
 * process (GitHub will re-deliver once the secret is in place), aligned with the
 * GitLab receiver. A delivery already seen (`X-GitHub-Delivery`) is acknowledged
 * without being replayed (MIN-333).
 *
 * The secret is that of the App — not that of a repository: unlike
 * GitLab, the endpoint is declared at the App level and its secret can only be read
 * in the App settings, never in those of an installed repository. It is
 * why only the GitLab side needed a secret per repository (MIN-333).
 */

interface GithubActor {
  /** Account Id — the identity key, immutable upon renaming (MIN-154). */
  id?: number;
  login?: string;
  type?: string;
}

function actorAccountId(actor: GithubActor | undefined | null): string | null {
  return actor?.id != null ? String(actor.id) : null;
}

/** The actor is the GitHub App bot, so the action is Numo's own (an echo of an
    agent action already traced) and is not traced again.

    It does not recognize a human gesture made from minddy: since MIN-144 that
    gesture runs under the person's own git account, so the hook actor is the
    same as if they had clicked on github.com. `isPrActionEcho` decides that
    case, against the event already traced by the route. */
function isBot(actor: GithubActor | undefined | null): boolean {
  return actor?.type === "Bot";
}

function prCommentMirrorAction(action: string | undefined): PrCommentMirrorAction | null {
  return action === "created" || action === "edited" || action === "deleted" ? action : null;
}

/** The PR such as GitHub delivers it in a `pull_request` event. */
interface PullRequestPayload {
  number?: number;
  merged?: boolean;
  merged_at?: string | null;
  /** Before the merge this is GitHub's test merge commit: only read once merged. */
  merge_commit_sha?: string | null;
  html_url?: string;
  state?: string;
  draft?: boolean;
  title?: string;
  body?: string | null;
  head?: { ref?: string; sha?: string };
  base?: { ref?: string };
  user?: { login?: string; avatar_url?: string } | null;
  created_at?: string;
  updated_at?: string;
  /** Present on the `closed` action (with `merged_at` when the close is a merge). */
  closed_at?: string | null;
}

interface PullRequestEvent {
  action?: string;
  number?: number;
  pull_request?: PullRequestPayload;
  repository?: { full_name?: string };
  sender?: GithubActor;
  /** On `edited`, the previous values — `changes.body.from` is the body
      BEFORE the rewrite: the snapshot the edit history records for the
      thread's opening message (MIN-548). */
  changes?: { body?: { from?: string | null } } | null;
  /** On `review_requested`: the person asked, or the team instead. */
  requested_reviewer?: { login?: string } | null;
  requested_team?: { slug?: string } | null;
}

/** Two forge timestamps name the same instant (formats may differ). */
function sameInstant(a: string | undefined, b: string | undefined): boolean {
  if (!a || !b) return false;
  const left = Date.parse(a);
  return Number.isFinite(left) && left === Date.parse(b);
}

/**
 * Actions that describe a PR state to INGEST (MIN-143). Wider than
 * `githubPrStateForAction`, which only drives the ticket lifecycle: here the
 * PR itself is kept up to date (title, head, state), and an edited or pushed
 * PR is a PR that changed.
 */
const INGESTED_PR_ACTIONS = new Set([
  "opened",
  "edited",
  "closed",
  "reopened",
  "synchronize",
  "converted_to_draft",
  "ready_for_review",
  // Ingested for its snapshot date, so a stale or replayed review request is
  // told apart from a current one before it is journaled.
  "review_requested",
]);

/**
 * Records the PR in minddy. A PR opened by Numo or by a human is the same fact
 * on the forge (MIN-143). The ticket link comes from what the PR says about it
 * (branch, title, closing line); if that yields nothing, the existing link is
 * left alone, because a run may have set it.
 */
async function ingestPullRequest(
  repoFullName: string,
  number: number,
  pr: PullRequestPayload,
): Promise<PullRequestUpsertOutcome | null> {
  const issueId = await resolveIssueForPr({
    provider: "github",
    repoFullName,
    branch: pr.head?.ref,
    title: pr.title,
    body: pr.body,
  });
  return upsertPullRequestWithOutcome({
    provider: "github",
    repoFullName,
    number,
    state: githubPrState(pr),
    url: pr.html_url ?? null,
    title: pr.title ?? null,
    authorLogin: pr.user?.login ?? null,
    authorAvatarUrl: pr.user?.avatar_url ?? null,
    headBranch: pr.head?.ref ?? null,
    baseBranch: pr.base?.ref ?? null,
    headSha: pr.head?.sha ?? null,
    openedAt: pr.created_at ?? null,
    mergedAt: pr.merged_at ?? null,
    updatedAt: pr.updated_at,
    issueId: issueId ?? undefined,
  });
}

interface PullRequestReviewEvent {
  action?: string;
  /** `body` separates the review which CARRYS a message from the simple envelope of
      remarques de ligne (cf. `prActionForReview`). */
  review?: {
    /** The mirror key and provenance of the review on the ticket (MIN-802). */
    id?: number;
    html_url?: string | null;
    author_association?: string | null;
    state?: string;
    body?: string | null;
    user?: GithubActor;
    /** THE TIME of the review — the activity line dates from it, not from the
        delivery of the hook (a replayed webhook must not say “just now”). */
    submitted_at?: string;
  };
  pull_request?: { number?: number };
  repository?: { full_name?: string };
  sender?: GithubActor;
}

/** Comment from FIL. GitHub serves issues and PRs on the same event —
    `issue.pull_request` is what distinguishes them (see `isPullRequestComment`). */
interface IssueCommentEvent {
  action?: string;
  issue?: { number?: number; pull_request?: unknown } | null;
  /** `body` serves the mention `@numo` (MIN-162): this is the only signal we have
      from a call to Numo written from github.com. */
  comment?:
    | {
        id?: number;
        body?: string | null;
        user?: GithubActor;
        author_association?: string | null;
        html_url?: string | null;
        created_at?: string;
        updated_at?: string;
      }
    | null;
  /** On `edited`, the previous values — `changes.body.from` is the body BEFORE
      the rewrite: the snapshot the edit history records (MIN-548). */
  changes?: { body?: { from?: string | null } } | null;
  repository?: { full_name?: string };
  sender?: GithubActor;
}

/** LINE note (review comment anchored in the diff). */
interface PullRequestReviewCommentEvent {
  action?: string;
  /** The whole note: the ticket mirror needs its anchor and diff hunk (MIN-802). */
  comment?: (GithubPrReviewCommentSource & { user?: GithubActor; created_at?: string }) | null;
  pull_request?: { number?: number };
  repository?: { full_name?: string };
  sender?: GithubActor;
}

async function handlePullRequest(payload: PullRequestEvent): Promise<void> {
  const action = payload.action ?? "";
  const number = payload.number ?? payload.pull_request?.number;
  const repoFullName = payload.repository?.full_name;
  if (number == null || !repoFullName) return;

  // Ingestion FIRST (MIN-143): the PR exists in minddy whether Numo or a human
  // opened it. The guards below only concern the agent lifecycle, which a
  // human PR does not have. It also makes the ticket link readable further
  // down: `applyForgePrToIssue` rereads the row just written.
  const ingestion =
    payload.pull_request && INGESTED_PR_ACTIONS.has(action)
      ? await ingestPullRequest(repoFullName, number, payload.pull_request)
      : null;
  const ingested = ingestion?.row ?? null;

  // A ticket linked by this event (a branch, title or closing line naming it)
  // receives the comments the PR already carries, dated from GitHub (MIN-802).
  // Off the response path; each link is imported once.
  if (ingested) afterOrNow(() => backfillPendingPrComments(ingested));

  // The pull request takes the commits that are its own (MIN-1037): those
  // pushed on its branch before it existed, and the commit its merge produced
  // when the push reached minddy first.
  if (ingested && ingestion?.applied) {
    await reconcilePullRequestCommits(
      ingested,
      ingested.state === "merged" && payload.pull_request?.merge_commit_sha
        ? [payload.pull_request.merge_commit_sha]
        : [],
    );
  }

  // Edit history (MIN-548): GitHub delivers the PREVIOUS body on `edited`
  // (`changes.body.from`), so the snapshot of the thread's opening message is
  // possible without a second read. Best effort — a lost snapshot is a gap in
  // the history, never a broken webhook; the recorder skips the echo of an
  // edit made from minddy (same previous body and forge edit timestamp).
  if (
    action === "edited" &&
    typeof payload.changes?.body?.from === "string"
  ) {
    await recordPrCommentEditQuiet({
      provider: "github",
      repoFullName,
      prNumber: number,
      commentId: PR_BODY_COMMENT_ID,
      body: payload.changes.body.from,
      editedBy: payload.sender?.login ?? null,
      occurredAt: payload.pull_request?.updated_at,
    });
  }

  // Background Numo (MIN-926): a review request is addressed to someone.
  // The App bot asking is Numo's own gesture, which never wakes Numo.
  // GitHub dates deliveries to the second: asking two reviewers at once sends
  // two deliveries with the same updated_at, and the row refuses the second
  // as not newer. A tie is still a new request; an older snapshot is not.
  // Exact replays never get here: the delivery dedup drops them.
  const tiedSnapshot = !!ingestion && !ingestion.applied &&
    sameInstant(ingestion.row?.updated_at, payload.pull_request?.updated_at);
  if (action === "review_requested" && !isBot(payload.sender) &&
      (!ingestion || ingestion.applied || tiedSnapshot)) {
    const pr = await findPullRequestByNumber({ provider: "github", repoFullName, number });
    if (pr) {
      await journalPullRequestSignal({
        provider: "github",
        pullRequest: pr,
        type: "pr_review_requested",
        reviewerLogins: payload.requested_reviewer?.login ? [payload.requested_reviewer.login] : [],
      });
    }
  }

  // Dated, replay-safe snapshots preserve history even when a newer PR won.
  // An older or replayed delivery must not drive runs, issue status,
  // notifications, or activity after the PR row refused its stale snapshot.
  if (ingestion && !ingestion.applied) return;

  // Inbox: The project learns that a pull request is waiting for eyes. Here, right
  // after ingestion, and not lower with the other notifications: these
  // go to the author of a RUN, but a human PR does not have one - it is precisely
  // the one that no one knew about. The App bot is removed: when it
  // opens, it's Numo, and the ad has already gone out on the agent side.
  if (action === "opened" && !isBot(payload.sender)) {
    await notifyPullRequestOpened(ingested, {
      actor: {
        accountId: actorAccountId(payload.sender),
        login: payload.sender?.login ?? null,
      },
    });
  }

  // Direct: the header moved, and a `synchronize` pushed commits. Issued
  // HERE, before the lower lifecycle guards — a PR without a run, an actor
  // bot, an echo of our own gesture: in all these cases the PR moved to
  // TRUE. We reuse the line we just wrote rather than rereading it.
  //
  // The FIL is part of it, and not just the header: since MIN-159 the
  // conversation carries the ACTIVITY of the PR, read in the timeline of the forge
  // (`prCommentsResponse` → `listTimeline`). “pushed 3 commits”, “has
  // merged”, “renamed”, “reviewed”: each of these facts is born
  // of an event `pull_request` and goes INTO the thread. Without `conversation`, the
  // pushed commit appeared in the Commits tab but not in the
  // conversation until the next reload.
  const liveParts: PrLivePart[] =
    action === "synchronize"
      ? ["pr", "conversation", "commits"]
      : ["pr", "conversation"];
  if (ingested) {
    broadcastPrChanged(ingested.id, liveParts);
  } else {
    await broadcastPrChangedByNumber({
      provider: "github",
      repoFullName,
      number,
      parts: liveParts,
    });
  }

  const merged = !!payload.pull_request?.merged;
  // Status comes from PAYLOAD, not action alone (MIN-164): a reopened PR
  // may have remained messy, and `reopened` was “open” in hard copy.
  const prState = githubPrStateForAction(action, payload.pull_request ?? {});
  // Activity: open, push commits, accept (merge) or refuse (close)
  // from GitHub. The in-app gesture made by Numo goes through the App bot →
  // ignored (already drawn on the agent or route side).
  const actionType = prActionForPullRequest(action, merged);
  const prEventAt = prEventOccurredAt(action, payload.pull_request);
  // Two independent axes (same shape as the GitLab receiver): `synchronize`
  // doesn't change ANY run state — it just tells. Take it out here, like
  // did it `if (!prState) return`, amounted to never tracing it.
  if (!prState && !actionType) return;

  // Only an event that itself changes the PR state may move the tickets. A
  // `synchronize` push carries no state: falling back to the stored state
  // would put a ticket the user moved by hand back to `in_review` on every push.
  const linkedPr = prState
    ? await findPullRequestByNumber({ provider: "github", repoFullName, number })
    : null;
  const currentPrState = prState
    ? (linkedPr?.state ?? ingested?.state ?? prState)
    : null;
  const byHuman = !isBot(payload.sender);

  // Align every linked ticket's status and record the human gesture (MIN-46,
  // MIN-143): merged→done, closed→todo, open→in_review, draft→in_progress.
  await applyForgePrToIssue({
    provider: "github",
    repoFullName,
    prNumber: number,
    prState: currentPrState,
    actionType: byHuman ? actionType : null,
    accountId: actorAccountId(payload.sender),
    login: payload.sender?.login ?? null,
    occurredAt: prEventAt,
  });
}

/**
 * Trace a forge gesture WITHOUT state effect — review, thread comment,
 * line remark. The App bot is excluded here: when it acts, it's Numo,
 * and Numo traces his own gestures with his own identity.
 *
 * `recordForgePrGesture` carries the rest (runs or human PR, anti-echo,
 * burst grouping) — it is shared with the GitLab receiver.
 */
async function recordGithubGesture(opts: {
  type: PrActionEventType | null;
  number: number | undefined;
  repoFullName: string | undefined;
  actor: GithubActor | undefined | null;
  /** Forge instant of the gesture (review submitted at, comment created at). */
  occurredAt?: string | null;
}): Promise<void> {
  if (
    !opts.type ||
    opts.number == null ||
    !opts.repoFullName ||
    isBot(opts.actor)
  )
    return;
  await recordForgePrGesture({
    provider: "github",
    repoFullName: opts.repoFullName,
    prNumber: opts.number,
    type: opts.type,
    accountId: actorAccountId(opts.actor),
    login: opts.actor?.login ?? null,
    occurredAt: opts.occurredAt ?? null,
  });
}

/** Live update for an event that only knows a PR number in a repository. */
async function broadcastGithubPr(
  repoFullName: string | undefined,
  number: number | undefined,
  parts: PrLivePart[],
): Promise<void> {
  if (!repoFullName || number == null) return;
  await broadcastPrChangedByNumber({
    provider: "github",
    repoFullName,
    number,
    parts,
  });
}

async function handlePullRequestReview(
  payload: PullRequestReviewEvent,
): Promise<void> {
  // A review moves THREE surfaces: its message goes in the thread, its remarks
  // in the diff, and its verdict changes the approval counter that
  // `prDetailResponse` is used with the header.
  //
  // The direct starts on the THREE actions (submitted/edited/dismissed), like
  // for line remarks, and BEFORE the guard below: REMOVE one
  // approval (`dismissed`) changes the header counter as much as the
  // ask, and puts a `review_dismissed` in the thread; `edited` rewrites it
  // body. The ACTIVITY only traces the submitted review — denouncing its
  // own review is not a gesture to be written on the ticket.
  await broadcastGithubPr(
    payload.repository?.full_name,
    payload.pull_request?.number,
    ["conversation", "reviewComments", "pr"],
  );
  // Ticket mirror (MIN-802): the written part of a review reads on the
  // ticket, and follows its edits.
  if (
    (payload.action === "submitted" || payload.action === "edited") &&
    payload.repository?.full_name &&
    payload.pull_request?.number != null
  ) {
    await syncPrCommentToIssues({
      provider: "github",
      repoFullName: payload.repository.full_name,
      prNumber: payload.pull_request.number,
      mirror: mirrorFromGithubReview(
        payload.review,
        payload.action === "submitted" ? "created" : "edited",
      ),
    });
  }
  if (payload.action !== "submitted") return;
  await recordGithubGesture({
    type: prActionForReview(payload.review ?? {}),
    number: payload.pull_request?.number,
    repoFullName: payload.repository?.full_name,
    actor: payload.review?.user ?? payload.sender,
    occurredAt: payload.review?.submitted_at ?? null,
  });
}

async function handleIssueComment(payload: IssueCommentEvent): Promise<void> {
  const issueComment = normalizeGithubIssueCommentEvent(payload);
  if (issueComment) {
    await syncGithubIssueComment(issueComment);
    return;
  }
  if (!payload.issue?.pull_request) return;
  const actor = payload.comment?.user ?? payload.sender;
  const number = payload.issue?.number;
  const repoFullName = payload.repository?.full_name;

  // Direct: posted, edited or deleted, thread has changed.
  await broadcastGithubPr(repoFullName, number, ["conversation"]);

  // Ticket mirror (MIN-802): a human's words on the PR read on its ticket,
  // and follow their edits and deletion.
  const mirrorAction = prCommentMirrorAction(payload.action);
  if (repoFullName && number != null && mirrorAction) {
    await syncPrCommentToIssues({
      provider: "github",
      repoFullName,
      prNumber: number,
      mirror: mirrorFromGithubConversationComment(payload.comment, mirrorAction),
    });
  }

  // Edit history (MIN-548): GitHub delivers the PREVIOUS body on `edited`
  // (`changes.body.from`), so the snapshot is possible without a second read.
  // Best effort — the delivery already 200s on a handler failure; a lost
  // snapshot is a gap in the history, never a broken webhook.
  if (
    payload.action === "edited" &&
    repoFullName &&
    number != null &&
    payload.comment?.id != null &&
    typeof payload.changes?.body?.from === "string"
  ) {
    await recordPrCommentEditQuiet({
      provider: "github",
      repoFullName,
      prNumber: number,
      commentId: payload.comment.id,
      body: payload.changes.body.from,
      editedBy: actor?.login ?? null,
      occurredAt: payload.comment.updated_at,
    });
  }

  // Edits and deletions refresh the thread but do not create comment activity.
  if (!isPullRequestComment(payload)) return;
  await recordGithubGesture({
    type: "pr_commented",
    number,
    repoFullName,
    actor,
    occurredAt: payload.comment?.created_at ?? null,
  });

  // `@numo` written FROM github.com (MIN-162). Two guards before touching it:
  // · the App bot is Numo itself — letting it call itself would loop
  // the pass on its own synthesis;
  // · a comment posted from minddy comes back here by echo for a few seconds
  // later, and the road has already launched the pass. `isPrActionEcho` on
  // recognizes the event she has just written — the same guard as for
  // activity, on the same gesture.
  if (
    payload.action !== "created" ||
    number == null ||
    !repoFullName ||
    isBot(actor) ||
    !payload.comment?.body ||
    payload.comment.id == null
  ) {
    return;
  }
  const pr = await findPullRequestByNumber({
    provider: "github",
    repoFullName,
    number,
  });
  if (!pr) return;
  const echo = await isPrActionEcho({
    issueIds: [pr.issue_id],
    type: "pr_commented",
    prNumber: number,
    provider: "github",
    accountId: actorAccountId(actor),
    login: actor?.login ?? null,
  });
  if (echo) return;

  await handleForgeNumoMention({
    provider: "github",
    repoFullName,
    prNumber: number,
    body: payload.comment.body,
    authorLogin: actor?.login ?? null,
    authorAccountId: actorAccountId(actor),
    sourceEventId: String(payload.comment.id ?? ""),
  });
}

async function handleIssueDependency(payload: unknown): Promise<void> {
  const dependency = normalizeGithubIssueDependencyEvent(payload);
  if (dependency) await syncGithubIssueDependency(dependency);
}

async function handlePullRequestReviewComment(
  payload: PullRequestReviewCommentEvent,
): Promise<void> {
  // The direct starts on the THREE actions (created/edited/deleted): a note
  // modified or removed changes the diff as much as a comment made. The activity,
  // she only traces creation — modifying one's own message is not a
  // gesture to tell on the ticket.
  await broadcastGithubPr(
    payload.repository?.full_name,
    payload.pull_request?.number,
    ["reviewComments"],
  );
  // Ticket mirror (MIN-802): code comments land with their excerpt, bots
  // included, and replies thread under their root.
  const mirrorAction = prCommentMirrorAction(payload.action);
  if (payload.repository?.full_name && payload.pull_request?.number != null && mirrorAction) {
    await syncPrCommentToIssues({
      provider: "github",
      repoFullName: payload.repository.full_name,
      prNumber: payload.pull_request.number,
      mirror: mirrorFromGithubReviewComment(payload.comment, mirrorAction),
    });
  }
  if (payload.action !== "created") return;
  await recordGithubGesture({
    type: "pr_code_commented",
    number: payload.pull_request?.number,
    repoFullName: payload.repository?.full_name,
    actor: payload.comment?.user ?? payload.sender,
    occurredAt: payload.comment?.created_at ?? null,
  });
}

/** Resolved or reopened thread on github.com (MIN-139) — direct ONLY:
    the resolution lives at the forge, minddy keeps nothing of it. */
interface PullRequestReviewThreadEvent {
  action?: string;
  pull_request?: { number?: number };
  repository?: { full_name?: string };
}

async function handlePullRequestReviewThread(
  payload: PullRequestReviewThreadEvent,
): Promise<void> {
  if (payload.action !== "resolved" && payload.action !== "unresolved") return;
  await broadcastGithubPr(
    payload.repository?.full_name,
    payload.pull_request?.number,
    ["reviewComments"],
  );
}

/**
 * CI moves — `check_suite` (GitHub Actions and company), `check_run` (one job
 * of a suite) or `status` (the API history, which many integrations still
 * use), plus `deployment_status` for environment changes.
 *
 * Direct ONLY, like the comments threads: the state of the CI is not in base,
 * it is read at the forge at each GET of the detail (`prDetailResponse`). THE
 * `CHECKS_POLL_MS` of 15 s remains in place — these events are not guaranteed, and
 * he is the net.
 *
 * The anchor is the SHA and not the PR number: `status` carries none,
 * `check_suite.pull_requests` omits PRs resulting from a fork, and a
 * `deployment_status` carries none either. The fallback covers them all.
 */
interface CheckSuiteEvent {
  action?: string;
  check_suite?: {
    head_sha?: string;
    conclusion?: string | null;
    pull_requests?: Array<{ number?: number }>;
  };
  repository?: { full_name?: string };
}

interface CheckRunEvent {
  action?: string;
  check_run?: {
    head_sha?: string;
    check_suite?: { pull_requests?: Array<{ number?: number }> } | null;
  };
  repository?: { full_name?: string };
}

interface StatusEvent {
  sha?: string;
  state?: string;
  repository?: { full_name?: string };
}

interface DeploymentStatusEvent {
  deployment?: { sha?: string } | null;
  repository?: { full_name?: string };
}

async function broadcastChecksChanged(
  repoFullName: string | undefined,
  headSha: string | undefined,
  numbers: number[],
): Promise<void> {
  if (!repoFullName) return;
  if (numbers.length > 0) {
    await Promise.all(numbers.map((number) => broadcastGithubPr(repoFullName, number, ["pr"])));
    return;
  }
  if (!headSha) return;
  const prs = await findPullRequestsByHeadSha({
    provider: "github",
    repoFullName,
    headSha,
  });
  for (const pr of prs) broadcastPrChanged(pr.id, ["pr"]);
}

/**
 * Failing CI is the one CI fact background Numo hears (MIN-926): the PRs at
 * that head, by number when the payload lists them, else by SHA (forks and
 * commit statuses carry no number). Deduplicated per head in SQL.
 */
async function journalChecksFailed(
  repoFullName: string | undefined,
  headSha: string | undefined,
  numbers: number[],
): Promise<void> {
  if (!repoFullName || !headSha) return;
  const prs = numbers.length > 0
    ? (await Promise.all(numbers.map((number) =>
      findPullRequestByNumber({ provider: "github", repoFullName, number }))))
      .filter((pr): pr is NonNullable<typeof pr> => !!pr)
    : await findPullRequestsByHeadSha({ provider: "github", repoFullName, headSha });
  for (const pr of prs) {
    // A suite reporting on an older commit says nothing about the PR now.
    if (pr.head_sha && pr.head_sha !== headSha) continue;
    await journalPullRequestSignal({ provider: "github", pullRequest: pr, type: "pr_checks_failed", headSha });
  }
}

async function handleCheckSuite(payload: CheckSuiteEvent): Promise<void> {
  // `requested`/`rerequested` flips the banner to "in progress" — the reader
  // sees it too. `completed` changes the verdict itself. The other actions
  // (`created`, `stale`) announce nothing new.
  if (
    payload.action !== "completed" &&
    payload.action !== "requested" &&
    payload.action !== "rerequested"
  ) {
    return;
  }
  const numbers = (payload.check_suite?.pull_requests ?? [])
    .map((p) => p.number)
    .filter((n): n is number => n != null);
  await broadcastChecksChanged(payload.repository?.full_name, payload.check_suite?.head_sha, numbers);
  if (payload.action === "completed" && FAILED_CHECK_CONCLUSIONS.has(payload.check_suite?.conclusion ?? "")) {
    await journalChecksFailed(payload.repository?.full_name, payload.check_suite?.head_sha, numbers);
  }
}

async function handleCheckRun(payload: CheckRunEvent): Promise<void> {
  // A run STARTING (`requested`) or ENDING (`completed`) moves the checks
  // summary. A suite announces its runs (`requested` at the suite level), but
  // the per-run event carries the granular states GitHub's summary is read
  // from — both are worth pushing.
  if (payload.action !== "completed" && payload.action !== "requested") return;
  await broadcastChecksChanged(
    payload.repository?.full_name,
    payload.check_run?.head_sha,
    (payload.check_run?.check_suite?.pull_requests ?? [])
      .map((p) => p.number)
      .filter((n): n is number => n != null),
  );
}

async function handleStatus(payload: StatusEvent): Promise<void> {
  // `pending` is the start of a check, not its result — but it passes the
  // banner to “in progress”, which the reader should also see.
  await broadcastChecksChanged(payload.repository?.full_name, payload.sha, []);
  if (FAILED_STATUS_STATES.has(payload.state ?? "")) {
    await journalChecksFailed(payload.repository?.full_name, payload.sha, []);
  }
}

async function handleDeploymentStatus(payload: DeploymentStatusEvent): Promise<void> {
  // A deployment moved (Vercel publishing its URL, an environment flipping to
  // "in progress" then "success"): the deployment card is read at the forge.
  // The SHA is the only anchor the payload carries.
  await broadcastChecksChanged(
    payload.repository?.full_name,
    payload.deployment?.sha,
    [],
  );
}

/**
 * `issues` actions synchronized. The minddy ticket now REFLECTS the outcome
 * remote: title and body edits, labels and assignments
 * therefore count as much as opening and closing - that's exactly what
 * that v1 of MIN-97 dropped.
 *
 * The list remains CLOSED, it has not become “whatever happens”: GitHub
 * also sends `pinned`, `locked`, `transferred`, `deleted`, `milestoned`,
 * `typed`… none of which changes what minddy copies. Let them pass
 * would make a complete reconciliation — therefore several requests — for a
 * pinning.
 */
const SYNCED_ISSUE_ACTIONS = new Set([
  "opened",
  "closed",
  "reopened",
  "edited",
  "labeled",
  "unlabeled",
  "assigned",
  "unassigned",
  "milestoned",
  "demilestoned",
  "locked",
  "unlocked",
  "typed",
]);

/** Commits pushed to the repository (MIN-1037). */
async function handlePush(payload: unknown, externalRepoId: string | null): Promise<void> {
  const repoFullName = (payload as { repository?: { full_name?: string } } | null)
    ?.repository?.full_name;
  const push = normalizeGithubPush(payload);
  if (!push || !repoFullName || !externalRepoId) return;
  await ingestPush({ ...push, provider: "github", repoFullName, externalRepoId });
}

async function handleIssues(payload: unknown): Promise<void> {
  const remote = normalizeGithubIssueEvent(payload);
  if (!remote || !SYNCED_ISSUE_ACTIONS.has(remote.action)) return;
  await syncRemoteIssueEvent(remote);
}

export async function POST(request: NextRequest) {
  const rawBody = await request.text();

  // Two accepted secrets (docs/managed-forge-relay-plan.md): a DIRECT GitHub
  // delivery verifies against GITHUB_WEBHOOK_SECRET exactly as always; a
  // RELAYED delivery (fan-out from the managed forge relay, marked by
  // X-Minddy-Relay) verifies against the instance relay webhook secret.
  // Relay mode reads only relay material, never local app ones.
  const relayed = request.headers.get("x-minddy-relay") === "1";
  const secret: string | null | undefined = relayed
    ? await resolveRelayWebhookSecret()
    : process.env.GITHUB_WEBHOOK_SECRET;

  // Full FAIL-CLOSED (MIN-118), aligned to GitLab receiver: without
  // secret deployed, NO events are processed — even those that only
  // reflect a state already decided on GitHub side. A forged `pr_state` triggers
  // still writes (sync of issue status, notifications); THE
  // historical partial fail-open left this door open. 503 rather than
  // 200: GitHub will re-deliver once the secret is deployed.
  if (!secret) {
    console.error(
      relayed
        ? "[webhooks/github] MINDDY_FORGE_RELAY_WEBHOOK_SECRET is not set — relayed event refused"
        : "[webhooks/github] GITHUB_WEBHOOK_SECRET is not set — event refused",
    );
    return NextResponse.json(
      { error: "webhook secret not configured" },
      { status: 503 },
    );
  }

  const ok = verifyHmacSha256Signature(
    rawBody,
    request.headers.get("x-hub-signature-256"),
    secret,
  );
  if (!ok) {
    return NextResponse.json({ error: "invalid signature" }, { status: 401 });
  }

  // MANAGED FORGE RELAY (Cloud side): a delivery for an installation claimed
  // by a relayed instance is fanned out to that instance and NOT processed
  // here — the installation belongs to the instance, no local row would ever
  // match. Unclaimed installations (Cloud's own) fall through to the local
  // handlers unchanged.
  //
  // This runs BEFORE the dedup insert on purpose: a failed enqueue must
  // answer 5xx while the delivery is still unmarked, so GitHub re-delivers
  // and nothing is lost. After a dedup mark, a 200 would drop the event and
  // even a manual re-delivery would be absorbed as a replay. Duplicate
  // enqueues of the same GUID are absorbed by the queue's unique constraint.
  if (isManagedForgeEnabled()) {
    try {
      const relayedInstance = await enqueueRelayDeliveryForPayload({
        provider: "github",
        event: request.headers.get("x-github-event"),
        deliveryGuid: request.headers.get("x-github-delivery"),
        rawBody,
      });
      if (relayedInstance) {
        return NextResponse.json({ ok: true, relayed: true });
      }
    } catch (err) {
      console.error(
        "[webhooks/github] relay fan-out enqueue failed:",
        (err as Error).message,
      );
      return NextResponse.json(
        { error: "relay fan-out unavailable" },
        { status: 503 },
      );
    }
  }

  const event = request.headers.get("x-github-event");
  // Repository rename reconciliation: every repository payload carries the
  // stable `repository.id` and current `full_name`. Reconcile that pair, then
  // require every link with the current name to carry that same stable ID.
  // Downstream PR records are still name-scoped, so a single stale link with a
  // different ID makes the name ambiguous and the entire delivery is ignored.
  let repositoryIdentity: { id: string; fullName: string } | null = null;
  try {
    const payload = JSON.parse(rawBody) as {
      repository?: { id?: number; full_name?: string };
    };
    if (
      typeof payload.repository?.id === "number" &&
      Number.isSafeInteger(payload.repository.id) &&
      payload.repository.id > 0 &&
      typeof payload.repository.full_name === "string"
    ) {
      repositoryIdentity = {
        id: String(payload.repository.id),
        fullName: payload.repository.full_name,
      };
    }
    await reconcileRepoRename({
      provider: "github",
      externalRepoId: repositoryIdentity?.id,
      fullName: repositoryIdentity?.fullName,
    });
  } catch (err) {
    console.error(
      "[webhooks/github] repo rename reconcile failed:",
      (err as Error).message,
    );
    return NextResponse.json(
      { error: "repository identity unavailable" },
      { status: 503 },
    );
  }
  if (repositoryIdentity) {
    const { data: registered, error: repositoryError } =
      await getServiceClient()
        .from("project_git_links")
        .select("id, external_repo_id")
        .eq("provider", "github")
        .eq("repo_full_name", await repositoryStorageName("github",
          repositoryIdentity.fullName,false));
    if (repositoryError) {
      return NextResponse.json(
        { error: "repository identity unavailable" },
        { status: 503 },
      );
    }
    const links = (registered ?? []) as Array<{
      id: string;
      external_repo_id: string | null;
    }>;
    if (
      links.length === 0 ||
      links.some((link) => link.external_repo_id !== repositoryIdentity.id)
    ) {
      return NextResponse.json({ ok: true, ignored: true });
    }
  }

  // Replay is reserved only after signature, relay routing, and stable
  // repository identity checks. A transient identity lookup failure must leave
  // the delivery unmarked so GitHub can retry it.
  if (
    await isReplayedForgeDelivery(
      "github",
      request.headers.get("x-github-delivery"),
    )
  ) {
    return NextResponse.json({ ok: true, duplicate: true });
  }
  try {
    if (event === "pull_request") {
      await handlePullRequest(JSON.parse(rawBody) as PullRequestEvent);
    } else if (event === "pull_request_review") {
      await handlePullRequestReview(
        JSON.parse(rawBody) as PullRequestReviewEvent,
      );
    } else if (event === "pull_request_review_comment") {
      await handlePullRequestReviewComment(
        JSON.parse(rawBody) as PullRequestReviewCommentEvent,
      );
    } else if (event === "pull_request_review_thread") {
      await handlePullRequestReviewThread(
        JSON.parse(rawBody) as PullRequestReviewThreadEvent,
      );
    } else if (event === "issue_comment") {
      await handleIssueComment(JSON.parse(rawBody) as IssueCommentEvent);
    } else if (event === "issue_dependencies") {
      await handleIssueDependency(JSON.parse(rawBody));
    } else if (event === "check_suite") {
      await handleCheckSuite(JSON.parse(rawBody) as CheckSuiteEvent);
    } else if (event === "check_run") {
      await handleCheckRun(JSON.parse(rawBody) as CheckRunEvent);
    } else if (event === "status") {
      await handleStatus(JSON.parse(rawBody) as StatusEvent);
    } else if (event === "deployment_status") {
      await handleDeploymentStatus(JSON.parse(rawBody) as DeploymentStatusEvent);
    } else if (event === "issues") {
      await handleIssues(JSON.parse(rawBody));
    } else if (event === "push") {
      await handlePush(JSON.parse(rawBody), repositoryIdentity?.id ?? null);
    }
  } catch (err) {
    // Best effort: we still answer 200. The delivery mark is released so a
    // re-delivery from the App's settings is processed, not absorbed as a
    // replay. The log names the event and the delivery id, never the payload,
    // so a lost update can be traced back to the delivery (MIN-817).
    await releaseForgeDelivery("github", request.headers.get("x-github-delivery"));
    console.error(
      "[webhooks/github] handling_failed",
      JSON.stringify({
        event,
        delivery: request.headers.get("x-github-delivery"),
        error: (err as Error).message,
      }),
    );
  }

  return NextResponse.json({ ok: true });
}
