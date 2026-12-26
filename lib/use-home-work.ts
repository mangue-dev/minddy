"use client";

import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "./auth-context";
import { useSeenCodeSessions, workingSessionsPoll } from "./code-agent/code-activity";
import { fetchMyCodeSessions } from "./code-sessions-api";
import { homeWork, ownPullRequests, type HomeWork } from "./home-resume";
import { useProjects } from "./projects-context";
import { MY_CODE_SESSIONS_KEY } from "./query-keys";
import type { HomeSummaryIssue } from "./types";
import { useHiddenProjects } from "./use-hidden-projects";
import { useHomeSummaryQuery } from "./use-home-summary-query";
import { useLiveNow } from "./use-live-now";
import { capabilitiesForProject } from "./use-project-capabilities";
import { useAllPullRequestsQuery, usePullRequestReadinessBatchQuery } from "./use-pull-request-queries";

/** Pull requests of the reader whose reviews and merge state are read: each one costs a forge read. */
const READINESS_SHOWN = 6;
/** Home reads them as a hint: realtime refreshes them sooner when something moves. */
const READINESS_POLL_MS = 5 * 60_000;

/**
 * What Home shows under the greeting. An account without a project, or
 * without any issue it could see, is offered its first steps instead of an
 * empty list; `loading` until that is known, so an account with work never
 * sees them.
 */
export type HomeStage = "loading" | "no_project" | "first_issue" | "work";

export function homeStage({ projectsLoading, projectCount, canWrite, summaryLoading, summaryFailed, hasIssues }: {
  projectsLoading: boolean;
  projectCount: number;
  /** The reader may create issues in one of their projects. */
  canWrite: boolean;
  summaryLoading: boolean;
  summaryFailed: boolean;
  hasIssues: boolean;
}): HomeStage {
  if (projectsLoading) return "loading";
  if (projectCount === 0) return "no_project";
  if (summaryLoading) return "loading";
  return canWrite && !hasIssues && !summaryFailed ? "first_issue" : "work";
}

export interface HomeWorkState extends HomeWork {
  stage: HomeStage;
  /** The current cycle's issues, for its line. */
  cycles: ReturnType<typeof useHomeSummaryQuery>["cycles"];
  cycleIssues: HomeSummaryIssue[];
  /** One of the reads behind the page has not answered yet. */
  loading: boolean;
  /** The issues could not be read: finding none says nothing. */
  failed: boolean;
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

  const listed = useMemo(
    () => new Set(projects.filter((project) => !hiddenProjectIds.has(project.id)).map((project) => project.id)),
    [projects, hiddenProjectIds],
  );
  const { assigned, dueSoon, recentPages } = summary;
  const work = useMemo(
    () => homeWork({
      now, pullRequests, assigned, dueSoon,
      sessions: sessions ?? [],
      readiness: readinessByPrId,
      pages: recentPages,
      shown: (projectId) => listed.has(projectId),
    }),
    [now, sessions, pullRequests, readinessByPrId, assigned, dueSoon, recentPages, listed],
  );

  const stage = homeStage({
    projectsLoading,
    projectCount: projects.length,
    canWrite: projects.some((project) => capabilitiesForProject(project, user?.id).canWrite),
    summaryLoading: !user || summary.loading,
    summaryFailed: summary.failed,
    hasIssues: summary.hasIssues,
  });
  return {
    ...work,
    stage,
    cycles: summary.cycles,
    cycleIssues: summary.cycleIssues,
    failed: summary.failed,
    loading: stage === "loading" ||
      (stage === "work" && (sessionsQuery.isPending || pullRequestsLoading || readinessLoading)),
  };
}
