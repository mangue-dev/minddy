"use client";

import { useMemo } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { appTabMetadataLocations } from "./app-tab-metadata";
import { useAuth } from "./auth-context";
import { useSeenCodeSessions, workingSessionsPoll } from "./code-agent/code-activity";
import { fetchMyCodeSessions } from "./code-sessions-api";
import { homePlaces, placesToName, type HomePlace } from "./home-places";
import { homeWork, ownPullRequests, type HomeWork } from "./home-work";
import { useProjects } from "./projects-context";
import { MY_CODE_SESSIONS_KEY } from "./query-keys";
import type { HomeSummaryIssue } from "./types";
import { appTabMetadataQuery } from "./use-app-tab-metadata";
import { useHiddenProjects } from "./use-hidden-projects";
import { useHomeSummaryQuery } from "./use-home-summary-query";
import { useLiveNow } from "./use-live-now";
import { capabilitiesForProject } from "./use-project-capabilities";
import { useAllPullRequestsQuery, usePullRequestReadinessBatchQuery } from "./use-pull-request-queries";
import { useVisitedPlaces } from "./visited-places";

/** Pull requests of the reader whose reviews and merge state are read: each one costs a forge read. */
const READINESS_SHOWN = 6;
/** Home reads them as a hint: realtime refreshes them sooner when something moves. */
const READINESS_POLL_MS = 5 * 60_000;

/** Names of the visited places before they are read. */
const NO_NAMES = { pages: [], objectives: [] };

/**
 * What Home shows under the greeting. An account without a project, or
 * without any issue it could see nor page it wrote, is offered its first steps
 * instead of an empty list; `loading` until that is known, so an account with work never
 * sees them.
 */
export type HomeStage = "loading" | "no_project" | "first_issue" | "work";

export function homeStage({ projectsLoading, projectCount, canWrite, summaryLoading, summaryFailed, hasContent }: {
  projectsLoading: boolean;
  projectCount: number;
  /** The reader may create issues in one of their projects. */
  canWrite: boolean;
  summaryLoading: boolean;
  summaryFailed: boolean;
  /** An issue in one of their projects, or a page they wrote. */
  hasContent: boolean;
}): HomeStage {
  if (projectsLoading) return "loading";
  if (projectCount === 0) return "no_project";
  if (summaryLoading) return "loading";
  return canWrite && !hasContent && !summaryFailed ? "first_issue" : "work";
}

export interface HomeWorkState extends HomeWork {
  stage: HomeStage;
  /** The boards, pages and screens the reader goes back to. */
  places: HomePlace[];
  /** The current cycle's issues, for its line. */
  cycles: ReturnType<typeof useHomeSummaryQuery>["cycles"];
  cycleIssues: HomeSummaryIssue[];
  /** One of the reads behind the page has not answered yet. */
  loading: boolean;
}

/** The reads behind Home (MIN-1354), put together by `homeWork`. */
export function useHomeWork(): HomeWorkState {
  const { user } = useAuth();
  const { projects, loading: projectsLoading } = useProjects();
  const { hiddenProjectIds } = useHiddenProjects();
  const summary = useHomeSummaryQuery({ enabled: !!user });
  const now = useLiveNow().getTime();

  const sessionsQuery = useQuery({
    queryKey: MY_CODE_SESSIONS_KEY,
    queryFn: fetchMyCodeSessions,
    enabled: !!user,
    refetchInterval: (query) => workingSessionsPoll(query.state.data),
  });
  const sessions = useSeenCodeSessions(sessionsQuery.data);

  const { pullRequests, loading: pullRequestsLoading } = useAllPullRequestsQuery("open");
  const own = useMemo(
    () => ownPullRequests(pullRequests).filter((pr) => pr.pr_state === "open").slice(0, READINESS_SHOWN).map((pr) => pr.prId),
    [pullRequests],
  );
  const { readinessByPrId, loading: readinessLoading } = usePullRequestReadinessBatchQuery(own, { minPollMs: READINESS_POLL_MS });

  const listed = useMemo(() => projects.filter((project) => !hiddenProjectIds.has(project.id)), [projects, hiddenProjectIds]);
  const { dueSoon, recentPages } = summary;
  const work = useMemo(() => {
    const ids = new Set(listed.map((project) => project.id));
    return homeWork({
      now, pullRequests, dueSoon,
      sessions: sessions ?? [],
      readiness: readinessByPrId,
      shown: (projectId) => ids.has(projectId),
    });
  }, [now, sessions, pullRequests, readinessByPrId, dueSoon, listed]);

  const visited = useVisitedPlaces(now);
  const toName = useMemo(() => appTabMetadataLocations(placesToName(visited, listed)), [visited, listed]);
  // The places known so far stay while the name of a new one is read.
  const { data: names = NO_NAMES, isPending: namesPending } = useQuery({
    ...appTabMetadataQuery(user?.id, toName),
    placeholderData: keepPreviousData,
  });
  // Without a name to read, the query stays pending: it is not loading.
  const namesLoading = toName.length > 0 && namesPending;
  const places = useMemo(
    () => homePlaces({ visited, names, recentPages, projects: listed }),
    [visited, names, recentPages, listed],
  );

  const stage = homeStage({
    projectsLoading,
    projectCount: projects.length,
    canWrite: projects.some((project) => capabilitiesForProject(project, user?.id).canWrite),
    summaryLoading: !user || summary.loading,
    summaryFailed: summary.failed,
    hasContent: summary.hasIssues || recentPages.length > 0,
  });
  return {
    ...work,
    stage,
    places,
    cycles: summary.cycles,
    cycleIssues: summary.cycleIssues,
    loading: stage === "loading" ||
      (stage === "work" && (sessionsQuery.isPending || pullRequestsLoading || readinessLoading || namesLoading)),
  };
}
