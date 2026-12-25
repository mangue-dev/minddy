"use client";

import { useMemo } from "react";
import { useQueries, useQuery } from "@tanstack/react-query";
import { pullRequestHref } from "./app-urls";
import type { PullRequestState } from "./pull-request-contract";
import { pullRequestLinkRef, resolvePullRequestLink } from "./pull-request-link";
import { useShare } from "./share-context";

/** Read again after a minute, like a mention's label and card. */
const FRESH_MS = 60_000;

function linkQuery(href: string | null | undefined, enabled: boolean) {
  const ref = enabled ? pullRequestLinkRef(href) : null;
  return {
    queryKey: ["pull-requests", "link", ref?.provider, ref?.repoFullName.toLowerCase(), ref?.number],
    queryFn: () => resolvePullRequestLink(href!),
    enabled: !!ref,
    staleTime: FRESH_MS,
    retry: false,
  } as const;
}

export interface PullRequestLinkTarget {
  id: string;
  state: PullRequestState;
  /** Its address in the app. */
  href: string;
}

/**
 * The pull request a forge link designates, once minddy is known to hold it;
 * `null` keeps the external link. Read ahead of the click because a new tab
 * opened after a request is blocked by the browser. A shared page has no pull
 * request to open: its links stay external, without a request.
 */
export function usePullRequestLink(href: string | null | undefined): PullRequestLinkTarget | null {
  const query = linkQuery(href, !useShare());
  const { data } = useQuery(query);
  return useMemo(
    () => (query.enabled && data ? { ...data, href: pullRequestHref(data.id) } : null),
    [query.enabled, data],
  );
}

/** The state of every pull request among these links that minddy holds, by link. */
export function usePullRequestLinkStates(
  hrefs: readonly string[],
): ReadonlyMap<string, PullRequestState> {
  const share = useShare();
  const found = useQueries({
    queries: hrefs.map((href) => linkQuery(href, !share)),
    combine: (results) => results.map((result) => result.data?.state ?? null).join(),
  });
  return useMemo(() => {
    const states = found.split(",");
    return new Map(hrefs.flatMap((href, index) =>
      (states[index] ? [[href, states[index] as PullRequestState] as const] : [])));
  }, [hrefs, found]);
}
