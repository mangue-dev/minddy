"use client";

import { useMemo, useSyncExternalStore } from "react";
import { queryOptions, useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "./auth-context";
import { appTabRoute } from "./app-tab-location";
import { useRefRegistryVersion } from "./use-ref-registry-version";
import { APP_TAB_METADATA_BATCH_SIZE, appTabMetadataLocations, appTabSessionLocations, type AppTabMetadata } from "./app-tab-metadata";
import { createPullRequestTabLabels } from "./pull-request-tab-labels";
import type { CodeSession } from "./code-agent/sessions";
import { fetchMyCodeSessions } from "./code-sessions-api";
import { fetchRoutinesApi } from "./routines-api";
import { CODE_SESSION_LISTS_KEY, MY_CODE_SESSIONS_KEY, issuesKey, objectivesKey } from "./query-keys";
import { clientGcTime } from "./query-gc-time";
import { recentPagePreview } from "./page-previews";

const empty: AppTabMetadata = { pages: [], objectives: [], pullRequests: [], routines: [], issues: [], sessions: [] };

async function fetchMetadata(hrefs: string[], signal: AbortSignal): Promise<AppTabMetadata> {
  const result: AppTabMetadata = { pages: [], objectives: [], pullRequests: [], routines: [], issues: [], sessions: [] };
  // Large restored sessions use bounded reads instead of one request per tab.
  for (let offset = 0; offset < hrefs.length; offset += APP_TAB_METADATA_BATCH_SIZE) {
    const response = await fetch("/api/me/app-tabs/metadata", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ hrefs: hrefs.slice(offset, offset + APP_TAB_METADATA_BATCH_SIZE) }),
      signal,
    });
    if (!response.ok) throw new Error("Application tab labels could not be loaded");
    const data = await response.json() as AppTabMetadata;
    result.pages.push(...data.pages);
    result.objectives.push(...data.objectives);
    result.pullRequests.push(...data.pullRequests);
    result.routines.push(...data.routines);
    result.issues.push(...data.issues);
    result.sessions.push(...data.sessions);
  }
  return result;
}

/** The names behind addresses. `locations` comes from `appTabMetadataLocations`; realtime refreshes every read under this key. */
export function appTabMetadataQuery(userId: string | undefined, locations: string[]) {
  return queryOptions({
    queryKey: ["app-tab-metadata", userId, locations],
    queryFn: ({ signal }) => fetchMetadata(locations, signal),
    enabled: !!userId && locations.length > 0,
    staleTime: 30_000,
    gcTime: clientGcTime(60_000),
  });
}

/** Labels read narrow metadata plus existing live caches, without starting full reads. */
export function useAppTabMetadata(hrefs: string[]) {
  const { user } = useAuth();
  const client = useQueryClient();
  const key = JSON.stringify(appTabMetadataLocations(hrefs));
  const locations = useMemo(() => JSON.parse(key) as string[], [key]);
  const { data = empty, dataUpdatedAt: metadataUpdatedAt } = useQuery(appTabMetadataQuery(user?.id, locations));
  // Under the conversation lists' key: never written to disk, as their titles
  // are sealed, and refreshed with them when a title changes.
  const sessionKey = JSON.stringify(appTabSessionLocations(hrefs));
  const sessionLocations = useMemo(() => JSON.parse(sessionKey) as string[], [sessionKey]);
  const { data: storedSessions, dataUpdatedAt: sessionsUpdatedAt } = useQuery({
    queryKey: [...CODE_SESSION_LISTS_KEY, "tab-titles", user?.id, sessionLocations],
    queryFn: async ({ signal }) => (await fetchMetadata(sessionLocations, signal)).sessions,
    enabled: !!user && sessionLocations.length > 0,
    staleTime: 30_000,
    gcTime: clientGcTime(60_000),
  });
  // Short codes expand as records load, the metadata response included.
  const registryVersion = useRefRegistryVersion();
  // eslint-disable-next-line react-hooks/exhaustive-deps -- The registry version is the input that changes the expansion.
  const routes = useMemo(() => locations.map((href) => appTabRoute(href)), [locations, registryVersion]);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- Same as above.
  const sessionIds = useMemo(() => new Set(sessionLocations.map((href) => appTabRoute(href).sessionId)), [sessionLocations, registryVersion]);
  const pageProjects = useMemo(() => [...new Set(routes.filter((route) => route.pageId).map((route) => route.projectId!))], [routes]);
  const objectiveProjects = useMemo(() => [...new Set(routes.filter((route) => route.objectiveId).map((route) => route.projectId!))], [routes]);
  const prIds = useMemo(() => [...new Set(routes.map((route) => route.prId).filter((id): id is string => !!id))], [routes]);
  const familyProjects = useMemo(() => [...new Set(routes.filter((route) => route.familyId).map((route) => route.projectId!))], [routes]);
  const pageQueries = useQueries({ queries: pageProjects.map((projectId) => ({
    queryKey: ["pages", projectId], enabled: false,
    select: (pages: AppTabMetadata["pages"]) => pages.filter((page) => routes.some((route) => route.pageId === page.id)).map(({ id, project_id, title, icon }) => ({ id, project_id, title, icon })),
  })) });
  const objectiveQueries = useQueries({ queries: objectiveProjects.map((projectId) => ({
    queryKey: objectivesKey(projectId), enabled: false,
    select: (objectives: AppTabMetadata["objectives"]) => objectives.filter((objective) => routes.some((route) => route.objectiveId === objective.id)).map(({ id, project_id, name, color, status }) => ({ id, project_id, name, color, status })),
  })) });
  const prLabels = useMemo(() => createPullRequestTabLabels(client, prIds), [client, prIds]);
  const prSnapshot = useSyncExternalStore(prLabels.subscribe, prLabels.getSnapshot, prLabels.getServerSnapshot);
  // Family boards name their tab after the parent issue: the project board's
  // own ["issues", projectId] cache already carries it — reuse, never fetch.
  const familyQueries = useQueries({ queries: familyProjects.map((projectId) => ({
    queryKey: issuesKey(projectId), enabled: false,
    select: (issues: { id: string; number: number; title: string }[]) => issues
      .filter((issue) => routes.some((route) => route.familyId === issue.id))
      .map(({ id, number, title }) => ({ id, project_id: projectId, number, title })),
  })) });
  // Same key as the Routines surface: reuse its cache without fetching.
  // The real fetcher is still required — TanStack rejects a queryFn-less
  // observer even when disabled.
  const routines = useQuery({
    queryKey: ["routines"], queryFn: fetchRoutinesApi, enabled: false,
    select: (result: { routines: AppTabMetadata["routines"] }) => result.routines.filter((routine) => routes.some((route) => route.routineId === routine.id)).map(({ id, title }) => ({ id, title })),
  });
  // The person's own conversations, as the Agents page lists them: a title the
  // agent just gave, or a rename, shows on the tab as soon as it does there.
  const sessions = useQuery({
    queryKey: MY_CODE_SESSIONS_KEY, queryFn: fetchMyCodeSessions, enabled: false,
    select: (mine: CodeSession[]) => mine.filter((session) => sessionIds.has(session.id)).map(({ id, title }) => ({ id, title })),
  });
  const pageById = new Map(data.pages.map((page) => [page.id, page]));
  const objectiveById = new Map(data.objectives.map((objective) => [objective.id, objective]));
  const prById = new Map(data.pullRequests.map((pr) => [pr.id, pr]));
  const routineById = new Map(data.routines.map((routine) => [routine.id, routine]));
  const issueById = new Map(data.issues.map((issue) => [issue.id, issue]));
  const sessionById = new Map((storedSessions ?? []).map((session) => [session.id, session]));
  // A loaded project list is authoritative, including removals and optimistic renames.
  // Once invalidated, it yields to a newer successful metadata read. Failures
  // retain its previous label instead of replacing it with a generic section.
  const superseded = (queryKey: readonly unknown[], readAt = metadataUpdatedAt) => {
    const cached = client.getQueryState(queryKey);
    return cached?.isInvalidated && readAt > cached.dataUpdatedAt;
  };
  pageQueries.forEach((query, index) => {
    if (!query.data || superseded(["pages", pageProjects[index]])) return;
    for (const [id, page] of pageById) if (page.project_id === pageProjects[index]) pageById.delete(id);
    for (const page of query.data) pageById.set(page.id, page);
  });
  // A metadata read can win over an invalidated list and still predate the last
  // letters typed: the tab keeps the title its page shows.
  for (const [id, page] of pageById) {
    const preview = recentPagePreview(id);
    if (preview) pageById.set(id, { ...page, ...preview });
  }
  objectiveQueries.forEach((query, index) => {
    if (!query.data || superseded(objectivesKey(objectiveProjects[index]))) return;
    for (const [id, objective] of objectiveById) if (objective.project_id === objectiveProjects[index]) objectiveById.delete(id);
    for (const objective of query.data) objectiveById.set(objective.id, objective);
  });
  prSnapshot.forEach((label, id) => {
    if (label.invalidated && metadataUpdatedAt > label.updatedAt) return;
    if (label.retiredAt !== undefined && metadataUpdatedAt > label.retiredAt) return;
    if (label.value === null) prById.delete(id);
    else prById.set(id, label.value);
  });
  familyQueries.forEach((query, index) => {
    if (!query.data || superseded(issuesKey(familyProjects[index]))) return;
    for (const [id, issue] of issueById) if (issue.project_id === familyProjects[index]) issueById.delete(id);
    for (const issue of query.data) issueById.set(issue.id, issue);
  });
  if (routines.data && !superseded(["routines"])) {
    routineById.clear();
    for (const routine of routines.data) routineById.set(routine.id, routine);
  }
  // The list stops at the latest ones and at the person's own, so an absent
  // conversation keeps the title the metadata gave.
  if (sessions.data && !superseded(MY_CODE_SESSIONS_KEY, sessionsUpdatedAt)) {
    for (const session of sessions.data) sessionById.set(session.id, session);
  }
  return { pageById, objectiveById, prById, routineById, issueById, sessionById };
}
