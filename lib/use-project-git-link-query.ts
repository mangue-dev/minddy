"use client";

import { useQuery } from "@tanstack/react-query";
import { fetchProjectGitLinkApi, fetchProjectGitWarningsApi } from "./git-integration-api";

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

/** Git link status of a project (current link, owner, providers available). */
export function useProjectGitLinkQuery(projectId: string | null) {
  const enabled = !!projectId;
  const { data, isPending } = useQuery({
    ...projectGitLinkQueryOptions(projectId ?? ""),
    enabled,
  });
  return {
    link: data?.link ?? null,
    isOwner: !!data?.isOwner,
    providers: data?.providers ?? [],
    loading: enabled && isPending,
  };
}

/**
 * What the linked repository's GitHub installation has not granted; null when
 * there is nothing to report, or not yet known. Under the link's key, so
 * invalidating the link reads these again too.
 */
export function useProjectGitWarningsQuery(projectId: string, enabled: boolean) {
  const { data } = useQuery({
    queryKey: [...projectGitLinkQueryKey(projectId), "warnings"],
    queryFn: () => fetchProjectGitWarningsApi(projectId),
    enabled,
  });
  return {
    writeMissingUrl: (enabled && data?.writeMissingUrl) || null,
    pushMissingUrl: (enabled && data?.pushMissingUrl) || null,
  };
}
