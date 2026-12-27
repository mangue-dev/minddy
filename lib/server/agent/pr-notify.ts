import "server-only";

import { CODE_AUTO_FIX_MAX_ATTEMPTS } from "@/lib/code-agent/sessions";
import { issueStore } from "@/lib/server/issue-store";
import { insertNotifications, projectMemberIds } from "@/lib/server/notifications";
import type { NotificationRow } from "@/lib/server/notifications";
import { getServiceClient } from "@/lib/supabase-service";
import { minddyUsersForForgeAccount } from "./pr-activity";
import { findPullRequest, isLivePullRequest, projectsForRepo, rowProvider, type PullRequestRow } from "./pull-requests";

/**
 * Inbox: what happens to a pull request, and whom it concerns.
 *
 * - it opens: every member of the projects it reads in;
 * - a review is requested: the reviewer;
 * - it is approved, gets change requests, is merged, or its CI fails: the
 *   people it belongs to (`ownersOf`).
 *
 * Nobody hears about their own gesture. Agents act on the forge under the
 * account of the person they work for, so the forge account alone cannot tell
 * the two apart: a pull request an agent opened is announced to the owner of
 * its conversation (`notifyPullRequestOpenedByAgent`), and an automatic merge
 * is announced to everyone it belongs to, whoever turned it on.
 *
 * Best effort end to end: a webhook does not fail because a notification
 * could not be written.
 */

/** The forge account behind a gesture, as the webhook delivers it. */
export interface PullRequestActor {
  accountId: string | null;
  login: string | null;
}

type PullRequestNotificationType = Extract<NotificationRow["type"],
  "pr_opened" | "pr_review_requested" | "pr_approved" | "pr_changes_requested" | "pr_merged" | "pr_checks_failed">;

/** Every member who can read the pull request, with the project they read it in. */
async function readersOf(pr: PullRequestRow): Promise<Map<string, string>> {
  const readers = new Map<string, string>();
  // A member of two projects that link the repository gets one line: the
  // project is only context, the destination is the pull request.
  for (const projectId of await projectIdsOf(pr)) {
    for (const userId of await projectMemberIds(getServiceClient(), projectId)) {
      if (!readers.has(userId)) readers.set(userId, projectId);
    }
  }
  return readers;
}

/**
 * The projects a pull request reads in: its issue's when it has one, even if
 * other projects link the repository; otherwise every project that links it.
 */
async function projectIdsOf(pr: PullRequestRow): Promise<string[]> {
  if (pr.issue_id) {
    const { data } = await issueStore(getServiceClient()).select("project_id")
      .eq("id", pr.issue_id)
      .is("deleted_at", null)
      .maybeSingle();
    const projectId = (data as { project_id: string } | null)?.project_id;
    return projectId ? [projectId] : [];
  }
  return (await projectsForRepo(rowProvider(pr), pr.repo_full_name)).map((project) => project.id);
}

async function membersBehind(pr: PullRequestRow, actor: PullRequestActor | null | undefined): Promise<string[]> {
  if (!actor?.accountId && !actor?.login) return [];
  return minddyUsersForForgeAccount({ provider: rowProvider(pr), accountId: actor.accountId, login: actor.login });
}

/** The people a pull request belongs to: its author on the forge, and the owner of the conversation whose agent opened it. */
async function ownersOf(pr: PullRequestRow): Promise<Set<string>> {
  const [authors, opener] = await Promise.all([
    membersBehind(pr, { accountId: null, login: pr.author_login }),
    getServiceClient().from("code_session_pull_requests").select("code_sessions(user_id)")
      .eq("pull_request_id", pr.id).eq("opened", true).maybeSingle(),
  ]);
  // Embedded to-one relationship: an object at runtime.
  const session = (opener.data as unknown as { code_sessions: { user_id: string } | null } | null)?.code_sessions;
  return new Set([...authors, ...(session ? [session.user_id] : [])]);
}

function rowsFor(pr: PullRequestRow, type: PullRequestNotificationType, userIds: Iterable<string>,
  readers: ReadonlyMap<string, string>, actorIds: readonly string[] = []): NotificationRow[] {
  return [...new Set(userIds)].flatMap((userId) => {
    const projectId = readers.get(userId);
    if (!projectId) return [];
    return [{
      user_id: userId,
      project_id: projectId,
      type,
      issue_id: null,
      pull_request_id: pr.id,
      // Null for a forge account no member of these projects connected: the
      // inbox then names the forge.
      actor_id: actorIds.find((id) => readers.has(id)) ?? null,
    }];
  });
}

async function bestEffort(work: () => Promise<void>): Promise<void> {
  try {
    await work();
  } catch {
    console.error("[pr-notify] notify_failed");
  }
}

/** A pull request opened on the forge: everyone hears of it except the person whose account opened it. */
export async function notifyPullRequestOpened(pr: PullRequestRow | null, actor: PullRequestActor): Promise<void> {
  if (!pr) return;
  await bestEffort(async () => {
    const [readers, openers] = await Promise.all([readersOf(pr), membersBehind(pr, actor)]);
    const others = [...readers.keys()].filter((id) => !openers.includes(id));
    // The same opening can be delivered twice: one line per person, ever.
    await insertNotifications(getServiceClient(), rowsFor(pr, "pr_opened", others, readers),
      { deduplicatePullRequestOpened: true });
  });
}

/**
 * The agent of `userId`'s conversation opened a pull request. The forge names
 * the person's own account, so the webhook left them out; minddy learns who
 * really opened it from the agent's command, before or after that webhook.
 */
export async function notifyPullRequestOpenedByAgent(pullRequestId: string, userId: string): Promise<void> {
  await bestEffort(async () => {
    const pr = await findPullRequest(pullRequestId);
    // Learned late: a pull request already merged has nothing left to announce.
    if (!pr || !isLivePullRequest(pr)) return;
    await insertNotifications(getServiceClient(), rowsFor(pr, "pr_opened", [userId], await readersOf(pr)),
      { deduplicatePullRequestOpened: true });
  });
}

export async function notifyPullRequestReviewRequested(pr: PullRequestRow, reviewerLogins: readonly string[],
  actor: PullRequestActor): Promise<void> {
  if (reviewerLogins.length === 0) return;
  await bestEffort(async () => {
    const [readers, actorIds, ...reviewers] = await Promise.all([
      readersOf(pr), membersBehind(pr, actor),
      ...reviewerLogins.map((login) => membersBehind(pr, { accountId: null, login })),
    ]);
    const asked = reviewers.flat().filter((id) => !actorIds.includes(id));
    await insertNotifications(getServiceClient(), rowsFor(pr, "pr_review_requested", asked, readers, actorIds),
      { replacePullRequestLine: true });
  });
}

/** Approved, sent back with changes, or merged: told to the people it belongs to. */
export async function notifyPullRequestOwners(pr: PullRequestRow | null,
  type: "pr_approved" | "pr_changes_requested" | "pr_merged", actor: PullRequestActor,
  options: {
    /** The forge merged it by itself: the account it names only turned auto-merge on, maybe hours ago. */
    automatic?: boolean;
  } = {}): Promise<void> {
  if (!pr) return;
  await bestEffort(async () => {
    const [readers, owners, actorIds] = await Promise.all([
      readersOf(pr), ownersOf(pr), membersBehind(pr, options.automatic ? null : actor),
    ]);
    const told = [...owners].filter((id) => !actorIds.includes(id));
    await insertNotifications(getServiceClient(), rowsFor(pr, type, told, readers, actorIds),
      { replacePullRequestLine: true });
  });
}

/**
 * The CI of a pull request ended red. Silent while a conversation fixes it by
 * itself (auto-fix): the person hears of it when that one gives up.
 */
export async function notifyPullRequestChecksFailed(pr: PullRequestRow): Promise<void> {
  if (!isLivePullRequest(pr)) return;
  await bestEffort(async () => {
    const { data: fixing, error } = await getServiceClient().from("code_session_pull_requests").select("session_id")
      .eq("pull_request_id", pr.id).eq("auto_fix", true)
      .lte("auto_fix_attempts", CODE_AUTO_FIX_MAX_ATTEMPTS).limit(1);
    if (error) throw new Error("Unable to read the pull request's auto-fix");
    if ((fixing?.length ?? 0) > 0) return;
    const [readers, owners] = await Promise.all([readersOf(pr), ownersOf(pr)]);
    await insertNotifications(getServiceClient(), rowsFor(pr, "pr_checks_failed", owners, readers),
      { replacePullRequestLine: true });
  });
}
