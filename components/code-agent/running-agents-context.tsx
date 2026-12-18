"use client";

import { createContext, useCallback, useContext, useLayoutEffect, useMemo, useSyncExternalStore, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";

import {
  CODE_RUNNING_PROJECTS_MAX, createRunningAgentStore, type RunningAgentStore, type RunningCodeAgent,
} from "@/lib/code-agent/running-agents";
import { fetchRunningCodeAgents } from "@/lib/code-sessions-api";
import { runningCodeAgentsQueryKey } from "@/lib/query-keys";
import { useShare } from "@/lib/share-context";

/** An agent whose computer went silent leaves the cards; nothing announces it. */
const WHILE_RUNNING_POLL_MS = 60_000;

const EMPTY_STORE = createRunningAgentStore();
const RunningAgentsContext = createContext<RunningAgentStore>(EMPTY_STORE);

/**
 * The code agents at work on a board's issues (MIN-1132): one request for
 * the projects on screen, refreshed when a session starts, stops or changes
 * settings (`lib/realtime-keys.ts`). Each card subscribes to its own issue,
 * so an agent that starts does not re-render the other cards.
 */
export function RunningAgentsProvider({ projectIds: shownProjectIds, children }: {
  projectIds: readonly string[];
  children: ReactNode;
}) {
  const projectIds = shownProjectIds.slice(0, CODE_RUNNING_PROJECTS_MAX);
  // The guest of a shared view (MIN-1060) is not shown the project's agents.
  const guest = !!useShare();
  const { data } = useQuery({
    queryKey: runningCodeAgentsQueryKey(projectIds),
    queryFn: () => fetchRunningCodeAgents(projectIds),
    enabled: !guest && projectIds.length > 0,
    refetchInterval: (query) => (query.state.data?.length ? WHILE_RUNNING_POLL_MS : false),
  });
  const scope = projectIds.join(",");
  // Replacing a scope must never show the previous project's agents.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const store = useMemo(() => createRunningAgentStore(), [scope]);
  useLayoutEffect(() => store.update(data ?? []), [store, data]);
  return <RunningAgentsContext.Provider value={store}>{children}</RunningAgentsContext.Provider>;
}

/** The agents at work on one issue, every member's. */
export function useRunningAgents(issueId: string): readonly RunningCodeAgent[] {
  const store = useContext(RunningAgentsContext);
  const subscribe = useCallback((listener: () => void) => store.subscribe(issueId, listener), [store, issueId]);
  const snapshot = useCallback(() => store.get(issueId), [store, issueId]);
  return useSyncExternalStore(subscribe, snapshot, () => EMPTY_STORE.get(issueId));
}
