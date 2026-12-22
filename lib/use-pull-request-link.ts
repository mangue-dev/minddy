"use client";

import { useQuery } from "@tanstack/react-query";
import { pullRequestHref } from "./app-urls";
import { pullRequestLinkRef, resolvePullRequestLink } from "./pull-request-link";
import { useShare } from "./share-context";

/**
 * The in-app address of the pull request a forge link designates, once minddy
 * is known to hold it; `null` keeps the external link. Read ahead of the click
 * because a new tab opened after a request is blocked by the browser. A shared
 * page has no pull request to open: its links stay external, without a request.
 */
export function usePullRequestLink(href: string | null | undefined): string | null {
  const share = useShare();
  const ref = share ? null : pullRequestLinkRef(href);
  const { data } = useQuery({
    queryKey: ["pull-requests", "link", ref?.provider, ref?.repoFullName.toLowerCase(), ref?.number],
    queryFn: () => resolvePullRequestLink(href!),
    enabled: !!ref,
    staleTime: 5 * 60_000,
    retry: false,
  });
  return ref && data ? pullRequestHref(data) : null;
}
