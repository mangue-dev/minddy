import "server-only";

import { buildAutoFixMessage } from "@/lib/code-agent/auto-fix-message";
import { CODE_AUTO_FIX_MAX_ATTEMPTS } from "@/lib/code-agent/sessions";
import { prIdentifier } from "@/lib/repo-providers";
import { notifyPullRequestChecksFailed } from "@/lib/server/agent/pr-notify";
import { markSecurityAsked, readSecurityToFix } from "@/lib/server/agent/pr-security-auto-fix";
import { resolvePrScope, type PrScope } from "@/lib/server/agent/pr-scope";
import { findPullRequest, rowProvider, type PullRequestRow } from "@/lib/server/agent/pull-requests";
import { getServiceClient } from "@/lib/supabase-service";
import { createCodeCommand, readCodeCommand } from "./remote";
import { authorizeCodeSession, CODE_SESSION_LIST_LIMIT, type CodeSessionRow } from "./repository";

/**
 * Auto-fix of a pull request (MIN-1252). A conversation's owner turns it on
 * for each of its pull requests; when the CI of one ends red, or the security
 * scan flags it (MIN-1329), the conversation gets a message asking the agent
 * for a fix, as if its owner had sent it from another device. The server
 * watches and the message is an ordinary command, so it works the same with
 * every CLI.
 *
 * One fix per commit and failure, and `CODE_AUTO_FIX_MAX_ATTEMPTS` in a row at most, the
 * count starting over when the CI passes, or the repository has none, with
 * nothing left to check. Beyond, it stops until the owner turns it on again. Findings wait for the CI to end:
 * most often both go in the same message.
 */

/** What one conversation keeps of its auto-fix of one pull request. */
interface AutoFixLink {
  session_id: string;
  pull_request_id: string;
  /** Fixes asked for since the CI last passed; one more than the maximum once it stopped. */
  auto_fix_attempts: number;
  /** The last commit one was asked for. */
  auto_fix_head_sha: string | null;
  /** The command that carried it. */
  auto_fix_command_id: string | null;
}
const LINK_COLUMNS = "session_id, pull_request_id, auto_fix_attempts, auto_fix_head_sha, auto_fix_command_id";

/**
 * Has the open pages refetch these conversations. The write changes nothing by
 * itself, but is in the columns the `code_sessions` broadcast listens to;
 * `updated_at`, which orders the lists, stays.
 */
async function broadcast(sessionIds: readonly string[]): Promise<void> {
  if (sessionIds.length === 0) return;
  const { error } = await getServiceClient().from("code_sessions").update({ archived_at: null })
    .in("id", [...sessionIds]).is("archived_at", null);
  if (error) throw new Error("Unable to announce the sessions' auto-fix");
}

const isLive = (pullRequest: Pick<PullRequestRow, "state">) =>
  pullRequest.state === "open" || pullRequest.state === "draft";

/**
 * The pull request as the forge has it now, or null when its branch is not
 * known to be the repository's own. On a fork's branch, someone outside the
 * project writes the code and picks when the CI fails: the agent would run
 * it on its owner's computer without anyone having looked.
 */
async function readOwnBranch(scope: PrScope) {
  const pullRequest = await scope.forge.getPullRequest(scope.call);
  return pullRequest.headFromBaseRepository === true ? pullRequest : null;
}

export type SetCodeAutoFixResult =
  | { ok: true }
  | { ok: false; status: 403 | 409; reason: "forbidden" | "no_pull_request" | "fork" };

/** Whether `pullRequestId` is one of the session's own. */
async function holdsPullRequest(row: Pick<CodeSessionRow, "id" | "pull_request_id">, pullRequestId: string): Promise<boolean> {
  if (row.pull_request_id === pullRequestId) return true;
  const { data, error } = await getServiceClient().from("code_session_pull_requests").select("session_id")
    .eq("session_id", row.id).eq("pull_request_id", pullRequestId).maybeSingle();
  if (error) throw new Error("Unable to read the session's pull requests");
  return data !== null;
}

/**
 * Turns auto-fix on or off for one of the pull requests of `row`. The caller
 * is the session's owner (`authorizeCodeSession` with "write"). One
 * conversation fixes a pull request: turning it on takes it from the one that
 * had it, so the owner must be able to write in a project that links its
 * repository. `byHand`: a person set it, rather than their account's default,
 * so no default changes it afterwards.
 */
export async function setCodeAutoFix(row: Pick<CodeSessionRow, "id" | "user_id" | "pull_request_id">,
  pullRequestId: string, enabled: boolean, byHand: boolean): Promise<SetCodeAutoFixResult> {
  const mark = byHand ? { auto_fix_by_hand: true } : {};
  const links = () => getServiceClient().from("code_session_pull_requests");
  if (!enabled) {
    const { error } = await links().update({ auto_fix: false, ...mark }).eq("session_id", row.id).eq("pull_request_id", pullRequestId);
    if (error) throw new Error("Unable to change the session's auto-fix");
    await broadcast([row.id]);
    return { ok: true };
  }
  const pullRequest = await holdsPullRequest(row, pullRequestId) ? await findPullRequest(pullRequestId) : null;
  if (!pullRequest || !isLive(pullRequest)) return { ok: false, status: 409, reason: "no_pull_request" };
  const scope = await resolvePrScope(row.user_id, pullRequest);
  if (!scope?.canWrite) return { ok: false, status: 403, reason: "forbidden" };
  if (!(await readOwnBranch(scope))) return { ok: false, status: 409, reason: "fork" };
  const released = await endAutoFix(pullRequestId);
  const { error } = await links().upsert([{
    session_id: row.id, pull_request_id: pullRequestId,
    auto_fix: true, auto_fix_attempts: 0, auto_fix_head_sha: null, auto_fix_command_id: null, ...mark,
  }], { onConflict: "session_id,pull_request_id" });
  if (error) throw new Error("Unable to change the session's auto-fix");
  await broadcast([...new Set([row.id, ...released])]);
  return { ok: true };
}

/** Turns off the auto-fix of a pull request wherever it is on. Returns those conversations. */
async function endAutoFix(pullRequestId: string): Promise<string[]> {
  const { data, error } = await getServiceClient().from("code_session_pull_requests").update({ auto_fix: false })
    .eq("pull_request_id", pullRequestId).eq("auto_fix", true).select("session_id");
  if (error) throw new Error("Unable to release the pull request's auto-fix");
  return ((data ?? []) as Array<{ session_id: string }>).map((link) => link.session_id);
}

/** The same, announced: the conversations that had it only by default lose it to the one that opened the pull request. */
export async function releaseCodeAutoFix(pullRequestId: string): Promise<void> {
  await broadcast(await endAutoFix(pullRequestId));
}

/** Whether the last message never reached the machine: it went offline before taking it. */
async function undelivered(userId: string, link: AutoFixLink): Promise<boolean> {
  if (!link.auto_fix_command_id) return false;
  const command = await readCodeCommand(userId, link.auto_fix_command_id);
  return command?.status === "failed" && command.reason === "device_offline";
}

/** Writes `next` if auto-fix still stands where `link` read it. False when another event got there first. */
async function moveAutoFix(link: AutoFixLink,
  next: Partial<Pick<AutoFixLink, "auto_fix_attempts" | "auto_fix_head_sha" | "auto_fix_command_id">>): Promise<boolean> {
  let query = getServiceClient().from("code_session_pull_requests").update(next)
    .eq("session_id", link.session_id).eq("pull_request_id", link.pull_request_id).eq("auto_fix", true)
    .eq("auto_fix_attempts", link.auto_fix_attempts);
  query = link.auto_fix_head_sha === null
    ? query.is("auto_fix_head_sha", null) : query.eq("auto_fix_head_sha", link.auto_fix_head_sha);
  query = link.auto_fix_command_id === null
    ? query.is("auto_fix_command_id", null) : query.eq("auto_fix_command_id", link.auto_fix_command_id);
  const { data, error } = await query.select("session_id");
  if (error) throw new Error("Unable to update the session's auto-fix");
  if ((data?.length ?? 0) === 0) return false;
  // Only the attempts show on a page: whether it stopped.
  if (next.auto_fix_attempts !== undefined) await broadcast([link.session_id]);
  return true;
}

/** How long after a scan started a forge may still not list the checks of its commit. */
const CHECKS_LISTED_WITHIN_MS = 30_000;

async function runAutoFix(userId: string, link: AutoFixLink, pullRequest: PullRequestRow): Promise<void> {
  const headSha = pullRequest.head_sha;
  if (link.auto_fix_attempts > CODE_AUTO_FIX_MAX_ATTEMPTS) return;
  if (!headSha || !isLive(pullRequest)) return;
  // Its owner may have lost access since they turned it on.
  const access = await authorizeCodeSession(userId, link.session_id, "write");
  if (!access.ok) return;
  const scope = await resolvePrScope(userId, pullRequest);
  if (!scope?.canWrite) return;

  const readChecks = (sha: string) => scope.forge.listChecks({ ...scope.call, sha });
  const summary = await readChecks(headSha);
  // While a check runs, its own end brings the next event.
  if (summary.state === "pending") return;
  const failing = summary.state === "failure"
    ? summary.checks.filter((check) => check.state === "failure" && !check.inconclusive).length : 0;
  const asked = link.auto_fix_head_sha === headSha;
  const lost = await undelivered(userId, link);
  const resend = asked && lost;
  const security = await readSecurityToFix(pullRequest, userId, headSha, lost ? link.auto_fix_head_sha : null);
  // No check at all: the repository has no CI, or the scan ended before the
  // forge listed the checks of a commit just pushed. Findings wait for those.
  if (summary.state === null && security.findings.length > 0 && security.scannedAt) {
    const left = Date.parse(security.scannedAt) + CHECKS_LISTED_WITHIN_MS - Date.now();
    if (left > 0) {
      await new Promise((resolve) => setTimeout(resolve, left));
      const current = await findPullRequest(pullRequest.id);
      if (current) await runAutoFix(userId, link, current);
      return;
    }
  }
  // A commit's red CI is asked for once, and so is each finding. One may end
  // after the other's message left: it then gets its own.
  const checksAsked = asked && !resend && !security.askedAlone;
  const failed = checksAsked ? 0 : failing;
  if (failed === 0 && security.findings.length === 0) {
    // Healthy again: the count starts over. Not while the scan runs, its end
    // looks here again, nor on the commit whose findings were just asked for.
    if (link.auto_fix_attempts === 0 || security.running || (asked && security.askedAlone)) return;
    // Without a check, a clean scan tells it, where the commit asked for had
    // none either: elsewhere this one's checks are only not listed yet.
    const healthy = summary.state === "success" || (summary.state === null && !asked && security.scannedAt !== null
      && link.auto_fix_head_sha !== null && (await readChecks(link.auto_fix_head_sha)).state === null);
    if (healthy) await moveAutoFix(link, { auto_fix_attempts: 0 });
    return;
  }
  // A newer commit has its own CI, whose end is another event.
  if ((await readOwnBranch(scope))?.headSha !== headSha) return;

  const attempt = resend ? link.auto_fix_attempts : link.auto_fix_attempts + 1;
  const claimed = { auto_fix_attempts: attempt, auto_fix_head_sha: headSha, auto_fix_command_id: null };
  // Several events tell the same red CI: the first one to write it sends the message.
  if (!(await moveAutoFix(link, claimed))) return;
  if (attempt > CODE_AUTO_FIX_MAX_ATTEMPTS) {
    // It gives up: from here the red CI is its owner's to know.
    if (failing > 0) await notifyPullRequestChecksFailed(pullRequest);
    return;
  }

  const release = () => moveAutoFix({ ...link, ...claimed }, {
    auto_fix_attempts: link.auto_fix_attempts, auto_fix_head_sha: link.auto_fix_head_sha,
    auto_fix_command_id: link.auto_fix_command_id,
  });
  let result: Awaited<ReturnType<typeof createCodeCommand>>;
  try {
    result = await createCodeCommand(access.row, {
      kind: "send",
      text: buildAutoFixMessage({
        reference: prIdentifier(rowProvider(pullRequest), pullRequest.number), headSha, failed, attempt,
        findings: security.findings,
      }),
      model: access.row.model, effort: access.row.effort, fastMode: access.row.fast_mode === true,
      permissionMode: access.row.permission_mode,
      afterTurn: true,
    });
  } catch (error) {
    await release();
    throw error;
  }
  // Offline: the commit stays to be fixed, and the machine's return looks again.
  if (!result.ok) {
    await release();
    return;
  }
  await moveAutoFix({ ...link, ...claimed }, { auto_fix_command_id: result.command.id });
  if (security.findings.length > 0 || security.askedAlone) {
    await markSecurityAsked(pullRequest.id, headSha, security.findings, failed === 0 && !checksAsked);
  }
  if (access.row.status === "idle") {
    // Boards say what the agent was asked to do.
    const { error } = await getServiceClient().from("code_sessions").update({ turn_kind: "work" })
      .eq("id", link.session_id).eq("status", "idle");
    if (error) throw new Error("Unable to update the code session");
  }
}

/**
 * Looks at the CI and the security scan of these pull requests where a
 * conversation watches them, and asks for a fix where one failed. Best effort:
 * a failure is logged, and the next event looks again.
 */
export async function checkCodeAutoFix(pullRequests: readonly PullRequestRow[]): Promise<void> {
  if (pullRequests.length === 0) return;
  const byId = new Map(pullRequests.map((pullRequest) => [pullRequest.id, pullRequest]));
  const client = getServiceClient();
  const watched = await client.from("code_session_pull_requests").select(LINK_COLUMNS)
    .in("pull_request_id", [...byId.keys()]).eq("auto_fix", true);
  if (watched.error) throw new Error("Unable to read the pull requests with auto-fix");
  const links = (watched.data ?? []) as unknown as AutoFixLink[];
  if (links.length === 0) return;
  const { data, error } = await client.from("code_sessions").select("id, user_id")
    .in("id", [...new Set(links.map((link) => link.session_id))]).is("archived_at", null);
  if (error) throw new Error("Unable to read the sessions with auto-fix");
  const owners = new Map(((data ?? []) as Array<{ id: string; user_id: string }>).map((row) => [row.id, row.user_id]));
  for (const link of links) {
    const pullRequest = byId.get(link.pull_request_id);
    const userId = owners.get(link.session_id);
    if (!pullRequest || !userId) continue;
    try {
      await runAutoFix(userId, link, pullRequest);
    } catch {
      console.error("[code-sessions] auto_fix_failed");
    }
  }
}

/** Pull requests one machine's return looks at, at most. */
const CATCH_UP_LIMIT = 20;

/** A machine is back after a silence: what its latest conversations' CI did meanwhile. */
export async function catchUpCodeAutoFix(userId: string, deviceId: string): Promise<void> {
  const client = getServiceClient();
  const sessions = await client.from("code_sessions").select("id")
    .eq("device_user_id", userId).eq("device_id", deviceId).is("archived_at", null)
    .not("pull_request_id", "is", null).order("updated_at", { ascending: false }).limit(CODE_SESSION_LIST_LIMIT);
  if (sessions.error) throw new Error("Unable to read the machine's sessions");
  const sessionIds = ((sessions.data ?? []) as Array<{ id: string }>).map((row) => row.id);
  if (sessionIds.length === 0) return;
  const { data, error } = await client.from("code_session_pull_requests").select("pull_request_id")
    .in("session_id", sessionIds).eq("auto_fix", true).limit(CATCH_UP_LIMIT);
  if (error) throw new Error("Unable to read the machine's pull requests with auto-fix");
  const pullRequests = await Promise.all(((data ?? []) as Array<{ pull_request_id: string }>)
    .map((link) => findPullRequest(link.pull_request_id)));
  await checkCodeAutoFix(pullRequests.filter((pullRequest) => pullRequest !== null));
}
