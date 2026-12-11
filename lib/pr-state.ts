import { prStateFromRef, type PullRequestState } from "./pull-request-contract";

export { prStateFromRef as pullRequestStateFromRef };

/**
 * The state the OPEN panel may push into the sidebar list, when the forge GET
 * it just reread disagrees with the list's — `null` when there is nothing to
 * push. This is what keeps the column in step with the panel when a merge
 * lands in the background (“Generate then merge”) or the gesture was made on
 * the forge: the panel refetched `pr` on its own topic, the list did not.
 *
 * Two monotonic guards decide, and both say the same thing — an observation
 * older than what we already know must never overwrite it:
 * - the forge timestamp of the GET against the list's own `updated_at` (a GET
 *   that left before an in-app merge and lands after it);
 * - when the GET was RECEIVED against the panel's last local state write
 *   (`notBefore`): a GET that came back before the click says nothing about
 *   the click, whatever its forge timestamp.
 * Without a forge timestamp there is nothing to order by, and the list's own
 * refetch (the `pull_requests` write broadcast) remains the net.
 */
export function pullRequestStateToPropagate(
  ref: {
    state: string;
    draft?: boolean | null;
    merged?: boolean | null;
    updatedAt?: string;
  },
  item: { pr_state: PullRequestState; updated_at: string },
  opts: { fetchedAt?: number; notBefore?: number } = {},
): PullRequestState | null {
  const state = prStateFromRef(ref);
  if (state === item.pr_state) return null;
  if ((opts.fetchedAt ?? 0) < (opts.notBefore ?? 0)) return null;
  if (!ref.updatedAt) return null;
  const at = Date.parse(ref.updatedAt);
  if (!Number.isFinite(at) || at <= Date.parse(item.updated_at)) return null;
  return state;
}
