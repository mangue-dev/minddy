"use client";

import { useQuery, type QueryClient } from "@tanstack/react-query";

import { fetchRoutineRunsApi, fetchRoutinesApi, type Routine } from "./routines-api";
import { refetchOnRevealWhenStale } from "./reveal-freshness";
import { useOptionalRuntimeConfig } from "./runtime-config-provider";
import { isLoopbackOrigin } from "./local-owner-admin";

/**
 * ROUTINES (MIN-185) on the client side.
 *
 * The list does NOT poll: a routine only moves when it is created, when it is edited or
 * when it expires, and all three go through an explicit invalidation (mutation
 * local, or realtime bridge for one passage that starts). A timer would only
 * pay for requests for a list that is immobile 23 hours a day.
 *
 * EXECUTIONS follow the rule for agent runs: ~3 s as long as a
 * passage works, a net of 12 s as long as there are runs, nothing at all all
 * then.
 *
 * Both reads are realtime-covered (`agent_routines` and routine runs on the
 * project topic, plus the catch-up), so a retained Routines tab reads again on
 * reveal only when that coverage cannot vouch for the cache.
 */

/**
 * Whether this instance runs scheduled routines (its `scheduler` capability):
 * without it the server answers scheduling or resuming with a 503.
 */
export function useRoutineSchedulingConfigured(): boolean {
  return useOptionalRuntimeConfig()?.capabilities.scheduler?.configured === true;
}

/**
 * Whether scheduled routines run on this computer (MIN-865): the instance is
 * served from a loopback address and schedules routines. They then run only
 * while the computer is awake and minddy runs, and a missed one runs once
 * when it starts again.
 */
export function useRoutinesRunOnThisComputer(): boolean {
  const config = useOptionalRuntimeConfig();
  return config?.capabilities.scheduler?.configured === true && isLoopbackOrigin(config.appUrl);
}

export function routinesQueryKey() {
  return ["routines"] as const;
}

export function routineRunsQueryKey(routineId: string) {
  return ["routines", routineId, "runs"] as const;
}

/**
 * Writes a routine INTO CACHE, without query — the base of the toggle
 * OPTIMISTIC switch (MIN-185).
 *
 * The column and the detail pane read the same entry: a single write updates
 * both in the same rendering, without waiting for the server. Returns
 * the BEFORE snapshot, to be reinstalled as is if the write is refused —
 * putting back "by hand" the field that we believe to have changed would miss everything that
 * the server changes with it (here `next_run_at`).
 *
 * `undefined` = the list is not yet cached: then there is nothing to undo, and the next load will tell the truth.
 */
export function patchRoutineInCache(
  queryClient: QueryClient,
  routineId: string,
  fields: Partial<Routine>,
): { routines: Routine[] } | undefined {
  const previous = queryClient.getQueryData<{ routines: Routine[] }>(routinesQueryKey());
  if (!previous) return undefined;
  queryClient.setQueryData(routinesQueryKey(), {
    ...previous,
    routines: previous.routines.map((r) =>
      r.id === routineId ? { ...r, ...fields } : r,
    ),
  });
  return previous;
}

/** `enabled: false` reads nothing: the command palette loads the list only
 *  while it is open (MIN-846). */
export function useRoutinesQuery({ enabled = true }: { enabled?: boolean } = {}) {
  const { data, isPending } = useQuery({
    queryKey: routinesQueryKey(),
    queryFn: fetchRoutinesApi,
    refetchOnMount: refetchOnRevealWhenStale,
    enabled,
  });
  return { routines: data?.routines ?? [], loading: isPending };
}

export function useRoutineRunsQuery(routineId: string | null) {
  const enabled = !!routineId;
  const { data, isPending } = useQuery({
    queryKey: routineRunsQueryKey(routineId ?? ""),
    queryFn: () => fetchRoutineRunsApi(routineId as string),
    enabled,
    refetchOnMount: refetchOnRevealWhenStale,
    refetchInterval: (query) => {
      const runs = query.state.data?.runs ?? [];
      if (runs.some((r) => r.status === "queued" || r.status === "running")) return 3000;
      if (runs.length > 0) return 12000;
      return false;
    },
  });
  return { runs: data?.runs ?? [], loading: enabled && isPending };
}

const warmedRoutines = new WeakMap<QueryClient, Set<string>>();

/**
 * Starts a routine pane's runs read before the pane mounts, from browsing intent on its list row or
 * from a selection arriving with the URL. One attempt per routine per query
 * client: repeated hovers do nothing, and `prefetchQuery` itself skips a
 * fresh cache entry.
 */
export function prefetchRoutineDetail(queryClient: QueryClient, routineId: string): void {
  let warmed = warmedRoutines.get(queryClient);
  if (!warmed) warmedRoutines.set(queryClient, (warmed = new Set()));
  if (warmed.has(routineId)) return;
  warmed.add(routineId);
  void queryClient.prefetchQuery({
    queryKey: routineRunsQueryKey(routineId),
    queryFn: () => fetchRoutineRunsApi(routineId),
  });
}
