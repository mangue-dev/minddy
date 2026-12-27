import "server-only";

import { resolveCodeAutoFix, resolveCodeAutoMerge } from "@/lib/code-agent/pull-request-preferences";
import { enableMergeFlow } from "@/lib/server/agent/merge-flow";
import { broadcastPrChanged } from "@/lib/server/agent/pr-live";
import { actorCall, resolvePrScope } from "@/lib/server/agent/pr-scope";
import { findPullRequest, isLivePullRequest, rowProvider, type PullRequestRow } from "@/lib/server/agent/pull-requests";
import { getServiceClient } from "@/lib/supabase-service";
import { checkCodeAutoFix, releaseCodeAutoFix, setCodeAutoFix } from "./auto-fix";

/**
 * The owner's preferences for the pull requests of their conversations
 * (MIN-1315): auto-fix and auto-merge, turned on once for each pull request
 * opened during the conversation. What they set on a pull request afterwards
 * stands.
 *
 * One conversation receives them: the one whose agent opened the pull request
 * (MIN-1363), or the first one linked to it while none is known to have, as
 * for one opened outside minddy. The opener may be found second: what the
 * other was given then moves to it, unless a person set it.
 *
 * Auto-merge may have to wait, for a draft to be ready or for a pipeline to
 * start: `auto_merge_head_sha` keeps it until a later event of the pull request,
 * for that commit alone. The merge is signed by the owner, and someone else may
 * have pushed the next one.
 */

interface SessionRow { id: string; user_id: string; pull_request_id: string | null; created_at: string }

/** Read at the source: a cached account could still say yes to a merge just refused. */
async function preferencesOf(userId: string): Promise<{ autoFix: boolean; autoMerge: boolean }> {
  const { data, error } = await getServiceClient().auth.admin.getUserById(userId);
  if (error) throw new Error("Unable to read the account's pull request preferences");
  const meta = data.user?.user_metadata;
  return { autoFix: resolveCodeAutoFix(meta), autoMerge: resolveCodeAutoMerge(meta) };
}

/** Moves the auto-merge a pull request waits for from one commit, or none, to another. False when it was not there. */
async function moveWish(sessionId: string, pullRequestId: string, from: string | null, to: string | null): Promise<boolean> {
  const query = getServiceClient().from("code_session_pull_requests").update({ auto_merge_head_sha: to })
    .eq("session_id", sessionId).eq("pull_request_id", pullRequestId);
  const { data, error } = await (from === null ? query.is("auto_merge_head_sha", null) : query.eq("auto_merge_head_sha", from))
    .select("session_id");
  if (error) throw new Error("Unable to change the pending auto-merge");
  return (data?.length ?? 0) > 0;
}

interface PullRequestLink {
  session_id: string;
  opened: boolean;
  auto_fix: boolean;
  auto_merge_head_sha: string | null;
  auto_fix_by_hand: boolean;
  auto_merge_by_hand: boolean;
}

/** The conversations of a pull request, the first one linked first. */
async function linksOf(pullRequestId: string): Promise<PullRequestLink[]> {
  const { data, error } = await getServiceClient().from("code_session_pull_requests")
    .select("session_id, opened, auto_fix, auto_merge_head_sha, auto_fix_by_hand, auto_merge_by_hand")
    .eq("pull_request_id", pullRequestId).order("created_at").order("session_id");
  if (error) throw new Error("Unable to read the pull request's sessions");
  return (data ?? []) as PullRequestLink[];
}

async function applyDefaults(session: SessionRow, preferences: Awaited<ReturnType<typeof preferencesOf>>,
  pullRequest: PullRequestRow): Promise<void> {
  const { id } = pullRequest;
  const links = await linksOf(id);
  const own = links.find((link) => link.opened) ?? links[0];
  if (own?.session_id !== session.id) return;
  const fix = !links.some((link) => link.auto_fix_by_hand);
  const merge = !links.some((link) => link.auto_merge_by_hand);
  if (own.opened) {
    // Whatever the opener's owner prefers, the others keep nothing.
    for (const link of links) {
      if (link !== own && link.auto_merge_head_sha) await moveWish(link.session_id, id, link.auto_merge_head_sha, null);
    }
  }
  if (preferences.autoMerge && merge && pullRequest.head_sha && await moveWish(session.id, id, null, pullRequest.head_sha)) {
    await enablePendingAutoMerge([pullRequest]);
  }
  if (preferences.autoFix && fix && !own.auto_fix && (await setCodeAutoFix(session, id, true, false)).ok) {
    await checkCodeAutoFix([pullRequest]);
  } else if (own.opened && fix && links.some((link) => link !== own && link.auto_fix)) {
    // Only once the opener is known not to take it: if the forge did not answer, the other keeps it.
    await releaseCodeAutoFix(id);
  }
  if (own.opened) return;
  // Its opener may have been found while this one was given them.
  const opener = (await linksOf(id)).find((link) => link.opened);
  if (opener && opener.session_id !== session.id) await applyPullRequestDefaults(opener.session_id, [id]);
}

/** Applies the preferences to the pull requests just linked to a session, or found to be opened by it. Best effort. */
export async function applyPullRequestDefaults(sessionId: string, pullRequestIds: readonly string[]): Promise<void> {
  try {
    const { data, error } = await getServiceClient().from("code_sessions").select("id, user_id, pull_request_id, created_at")
      .eq("id", sessionId).is("archived_at", null).maybeSingle();
    if (error) throw new Error("Unable to read the code session");
    if (!data) return;
    const session = data as unknown as SessionRow;
    const preferences = await preferencesOf(session.user_id);
    for (const id of pullRequestIds) {
      const pullRequest = await findPullRequest(id);
      if (!pullRequest || !isLivePullRequest(pullRequest)) continue;
      // One that was there before is somebody's already: only its own menu changes it.
      if (!pullRequest.opened_at || Date.parse(pullRequest.opened_at) < Date.parse(session.created_at)) continue;
      await applyDefaults(session, preferences, pullRequest);
    }
  } catch {
    console.error("[code-sessions] pull_request_defaults_failed");
  }
}

async function enableOne(userId: string, sessionId: string, pullRequest: PullRequestRow, headSha: string): Promise<void> {
  const forget = () => moveWish(sessionId, pullRequest.id, headSha, null);
  if (!(await preferencesOf(userId)).autoMerge) {
    await forget();
    return;
  }
  const scope = await resolvePrScope(userId, pullRequest);
  if (!scope?.canWrite) return;
  const actor = await scope.actor();
  if (actor.kind !== "actor" || actor.capability !== "write") return;
  const current = await scope.forge.getPullRequest(scope.call);
  // The merge is signed by the owner: a branch's name is not enough to lend their rights to a pull request
  // someone else opened from it, to a fork's, nor to a commit pushed since. One already set needs nothing.
  const login = actor.login?.toLowerCase();
  const own = Boolean(login) && current.user?.login?.toLowerCase() === login;
  if (!own || current.headSha !== headSha || current.headFromBaseRepository !== true || current.mergeFlowActive) {
    await forget();
    return;
  }
  if (current.draft) return;
  // GitLab merges at once when no pipeline runs, even one about to start.
  if (rowProvider(pullRequest) === "gitlab") {
    if ((await scope.forge.listChecks({ ...scope.call, sha: headSha })).state !== "pending") return;
  }
  // Several events tell the same change: the first one to take it asks the forge.
  if (!(await forget())) return;
  try {
    if (await enableMergeFlow(scope, actorCall(actor, scope), current)) broadcastPrChanged(pullRequest.id, ["pr"]);
  } catch (error) {
    await moveWish(sessionId, pullRequest.id, null, headSha);
    throw error;
  }
}

/** Turns on the auto-merge these pull requests still wait for, where they are ready for it. Best effort. */
export async function enablePendingAutoMerge(pullRequests: readonly PullRequestRow[]): Promise<void> {
  const open = new Map(pullRequests.filter(({ state }) => state === "open").map((pullRequest) => [pullRequest.id, pullRequest]));
  if (open.size === 0) return;
  const client = getServiceClient();
  const waiting = await client.from("code_session_pull_requests").select("session_id, pull_request_id, auto_merge_head_sha")
    .in("pull_request_id", [...open.keys()]).not("auto_merge_head_sha", "is", null);
  if (waiting.error) throw new Error("Unable to read the pending auto-merges");
  const links = (waiting.data ?? []) as Array<{ session_id: string; pull_request_id: string; auto_merge_head_sha: string }>;
  if (links.length === 0) return;
  const { data, error } = await client.from("code_sessions").select("id, user_id")
    .in("id", links.map((link) => link.session_id)).is("archived_at", null);
  if (error) throw new Error("Unable to read the sessions of the pending auto-merges");
  const owners = new Map(((data ?? []) as Array<{ id: string; user_id: string }>).map((row) => [row.id, row.user_id]));
  for (const link of links) {
    const userId = owners.get(link.session_id);
    if (!userId) continue;
    try {
      await enableOne(userId, link.session_id, open.get(link.pull_request_id)!, link.auto_merge_head_sha);
    } catch {
      console.error("[code-sessions] auto_merge_default_failed");
    }
  }
}
