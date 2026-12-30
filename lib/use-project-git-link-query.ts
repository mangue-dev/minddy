"use client";

import { useQuery } from "@tanstack/react-query";
import {
  fetchProjectGitLinkApi,
  fetchProjectGitWarningsApi,
  type ProjectGitLinkResponse,
  type ProjectGitWarnings,
} from "./git-integration-api";
import type { ProjectGitLink } from "./types";

export const projectGitLinkQueryKey = (projectId: string) =>
  ["project-git-link", projectId] as const;

export const projectGitLinkQueryOptions = (projectId: string) => ({
  queryKey: projectGitLinkQueryKey(projectId),
  queryFn: () => fetchProjectGitLinkApi(projectId),
});

/**
 * Deliberately OUT of the `["projects", …]` prefix: this is not the list of
 * projects, it is a set of ids — and the RealtimeProvider monitors this prefix
 * to know which topics to subscribe to.
 */
export const GIT_LINKED_PROJECTS_KEY = ["git-linked-projects"] as const;

const NO_LINKS: ProjectGitLink[] = [];
const NO_WARNINGS: ProjectGitWarnings = { writeMissingUrl: null, pushMissingUrl: null };

/** An answer kept on this device from before MIN-1337 holds one `link`. */
function linksOf(data: (Partial<ProjectGitLinkResponse> & { link?: ProjectGitLink | null }) | undefined): ProjectGitLink[] {
  return data?.links ?? (data?.link ? [data.link] : NO_LINKS);
}

/** Git link status of a project (repositories linked, owner, providers available). */
export function useProjectGitLinkQuery(projectId: string | null) {
  const enabled = !!projectId;
  const { data, isPending } = useQuery({
    ...projectGitLinkQueryOptions(projectId ?? ""),
    enabled,
  });
  return {
    links: linksOf(data),
    isOwner: !!data?.isOwner,
    providers: data?.providers ?? [],
    loading: enabled && isPending,
  };
}

/**
 * What the GitHub installation of a linked repository has not granted, per
 * link id; nothing when there is nothing to report, or not yet known. Under
 * the link's key, so invalidating the link reads these again too.
 */
export function useProjectGitWarningsQuery(projectId: string, enabled: boolean) {
  const { data } = useQuery({
    queryKey: [...projectGitLinkQueryKey(projectId), "warnings"],
    queryFn: () => fetchProjectGitWarningsApi(projectId),
    enabled,
  });
  return (linkId: string): ProjectGitWarnings =>
    (enabled && data?.warnings?.[linkId]) || NO_WARNINGS;
}
