import "server-only";

import { unavailableMergePolicy } from "@/lib/pr-readiness";
import { getServiceClient } from "@/lib/supabase-service";
import { withPrOperation } from "./pr-operation-lock";
import { lockTarget, type PrScope } from "./pr-scope";

/**
 * Has the forge merge `pr` once it is ready, signed by `call`: auto-merge, or
 * the merge queue where the branch requires it. False when the repository
 * allows neither.
 */
export async function enableMergeFlow(scope: PrScope, call: PrScope["call"],
  pr: Awaited<ReturnType<PrScope["forge"]["getPullRequest"]>>): Promise<boolean> {
  const policy = pr.base
    ? await scope.forge.getRepositoryMergePolicy({ ...scope.call, base: pr.base })
    : unavailableMergePolicy(scope.target.provider, "unknown");
  if (!policy.available || (!policy.mergeQueueRequired && !policy.autoMergeAllowed)) return false;
  await withPrOperation(lockTarget(scope), "merge-flow", () =>
    scope.forge.enablePullRequestMergeFlow({
      ...call,
      nodeId: pr.nodeId,
      headSha: pr.headSha,
      method: policy.preferredMethod ?? undefined,
      queue: policy.mergeQueueRequired === true,
    }),
  );
  return true;
}

/**
 * Someone set auto-merge on this pull request by hand: the account preference
 * still waiting to be applied to it (MIN-1315) no longer is.
 */
export async function forgetPendingAutoMerge(pullRequestId: string): Promise<void> {
  const { error } = await getServiceClient().from("code_session_pull_requests").update({ auto_merge_head_sha: null })
    .eq("pull_request_id", pullRequestId).not("auto_merge_head_sha", "is", null);
  if (error) throw new Error("Unable to forget the pending auto-merge");
}
