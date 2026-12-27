import { isTerminalPrState } from "@/lib/pull-request-contract";
import { COMPLETED_PULL_REQUESTS_PAGE } from "./pull-request-sections";
import type { InfiniteData, QueryClient, QueryKey } from "@tanstack/react-query";

import type {
  PullRequestDetailResponse,
  PullRequestListItem,
  PullRequestListResponse,
} from "./agent-api";

/**
 * The caches of the Pull Requests page, and the ONE write that keeps them in
 * step with a state change. Pure module, like its cousins
 * `lib/realtime-keys.ts` and `lib/sidebar-deep-link.ts`: the page owns the
 * gesture, this owns the bookkeeping — testable without React.
 */

/** Prefix of every cache variant of the global list (per filter, page, pin). */
export const ALL_PULL_REQUESTS_QUERY_KEY = ["pull-requests", "all"] as const;

/** A pin already in the same list can remain visible while its key revalidates. */
export function cachedPullRequestListForPin(
  client: QueryClient,
  state: string,
  limit: number,
  pin: { pr?: string | null } | undefined,
): PullRequestListResponse | undefined {
  if (!pin?.pr) return;
  const cached = client.getQueryState<PullRequestListResponse>([...ALL_PULL_REQUESTS_QUERY_KEY, state, limit, null]);
  if (cached?.status !== "success" || cached.isInvalidated) return;
  return cached.data?.pullRequests.some((item) => item.prId === pin.pr) ? cached.data : undefined;
}

/** The row of a pull request in any list already loaded, to name it at once. */
export function cachedPullRequestItem(
  client: Pick<QueryClient, "getQueriesData">,
  prId: string,
): PullRequestListItem | null {
  for (const [, data] of client.getQueriesData<PullRequestListResponse | InfiniteData<PullRequestListResponse>>({
    queryKey: ALL_PULL_REQUESTS_QUERY_KEY,
  })) {
    if (!data) continue;
    const pages = "pages" in data ? data.pages : [data];
    for (const page of pages) {
      const found = page.pullRequests.find((pr) => pr.prId === prId);
      if (found) return found;
    }
  }
  return null;
}

/** `open` understands drafts, like the filter served by the API. */
export function matchesStateFilter(
  state: PullRequestListItem["pr_state"],
  filter: unknown,
): boolean {
  return (
    filter === "all" ||
    (filter === "completed" && isTerminalPrState(state)) ||
    (filter === "open" && (state === "open" || state === "draft")) ||
    filter === state
  );
}

/**
 * Applies a state change to all cached variants in the list.
 * A line that leaves the current filter disappears immediately: the sidebar and
 * the detail therefore choose their new state in the same rendering. When the
 * line was the LAST of its lens — the default “open”, most often — the list
 * simply empties and the selection falls to zero; the filter itself never
 * moves. Widening the lens to keep a merged PR visible is the READER's
 * gesture (the filter menu), never a side effect of a merge.
 */
export function updateCachedPullRequestState(
  queryClient: Pick<QueryClient, "getQueriesData" | "setQueryData">,
  prId: string,
  state: PullRequestListItem["pr_state"],
): void {
  const entries = queryClient.getQueriesData<PullRequestListResponse | InfiniteData<PullRequestListResponse>>({
    queryKey: ALL_PULL_REQUESTS_QUERY_KEY,
  });
  const source = entries.flatMap(([, data]) => !data ? [] :
    "pages" in data ? data.pages.flatMap((page) => page.pullRequests) : data.pullRequests,
  ).find((pr) => pr.prId === prId);
  for (const [key, data] of entries) {
    if (!data) continue;
    const filter = (key as QueryKey)[2];
    const updatePage = (page: PullRequestListResponse) => ({
      ...page,
      pullRequests: matchesStateFilter(state, filter)
        ? page.pullRequests.map((pr) => pr.prId === prId ? { ...pr, pr_state: state } : pr)
        : page.pullRequests.filter((pr) => pr.prId !== prId),
    });
    if ("pages" in data) {
      const pages = data.pages.map(updatePage);
      if (source && filter === "completed" && matchesStateFilter(state, filter) && pages[0] &&
          !pages.some((page) => page.pullRequests.some((pr) => pr.prId === prId))) {
        const items = [{ ...source, pr_state: state }, ...pages[0].pullRequests];
        pages[0] = { ...pages[0], pullRequests: items.slice(0, COMPLETED_PULL_REQUESTS_PAGE), hasMore: pages[0].hasMore || items.length > COMPLETED_PULL_REQUESTS_PAGE };
      }
      queryClient.setQueryData(key, { ...data, pages });
    } else if (data.pullRequests.some((pr) => pr.prId === prId)) {
      queryClient.setQueryData(key, updatePage(data));
    }
  }

  // The detail has its own cache, served by the forge. Let it wait for its
  // refetch after having already changed the sidebar — two states of the
  // same PR during one network round trip would flash.
  queryClient.setQueryData<PullRequestDetailResponse>(["pull-request", prId], (data) => {
    if (!data?.pr) return data;
    return {
      ...data,
      pr: {
        ...data.pr,
        state,
        draft: state === "draft",
        merged: state === "merged",
      },
    };
  });
}

/**
 * The same write before the forge answers: returns what puts every list and
 * the detail back exactly as they were, if the forge refuses the action.
 */
export function patchCachedPullRequestState(
  queryClient: Pick<QueryClient, "getQueriesData" | "getQueryData" | "setQueryData">,
  prId: string,
  state: PullRequestListItem["pr_state"],
): () => void {
  const lists = queryClient.getQueriesData<PullRequestListResponse | InfiniteData<PullRequestListResponse>>({
    queryKey: ALL_PULL_REQUESTS_QUERY_KEY,
  });
  const detail = queryClient.getQueryData<PullRequestDetailResponse>(["pull-request", prId]);
  updateCachedPullRequestState(queryClient, prId, state);
  return () => {
    for (const [key, data] of lists) queryClient.setQueryData(key, data);
    queryClient.setQueryData(["pull-request", prId], detail);
  };
}
