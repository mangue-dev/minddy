"use client";

// A pull request opened from a link anywhere in the app (MIN-1358): the same
// detail as the Code review page, read in a side panel above the current
// screen, and expanded to that page on request.

import { useCallback, useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { useQueryClient } from "@tanstack/react-query";
import { GitPullRequestIcon } from "@hugeicons/core-free-icons";
import { EmptyScene } from "@/components/empty-scene";
import { PagePeekPanel } from "@/components/pages/page-peek-panel";
import { PrDetail } from "@/components/pull-requests/pr-detail";
import { PrDetailBodySkeleton } from "@/components/pull-requests/pr-loading-skeleton";
import { pullRequestReadFailureMessage } from "@/components/pull-requests/pr-read-failure";
import { ReadFailureNotice } from "@/components/read-failure-notice";
import type { PullRequestListItem } from "@/lib/agent-api";
import { pullRequestHref } from "@/lib/app-urls";
import { useCurrentViewTaggedPublication } from "@/lib/current-view-context";
import { prefetchPullRequestDetail } from "@/lib/prefetch-tab-destination";
import { patchCachedPullRequestState, updateCachedPullRequestState } from "@/lib/pull-request-list-cache";
import { prIdentifier } from "@/lib/repo-providers";
import { useAppRouter } from "@/lib/use-app-router";
import { usePullRequestItemQuery } from "@/lib/use-pull-request-queries";
import { usePaletteVisit } from "@/lib/palette-visits";

/** What shows a pull request's state or its readiness outside its detail. */
const PULL_REQUEST_SURFACES = [
  ["pull-requests"], ["pull-request-readiness"], ["issue-pull-requests"], ["issue-pull-request"],
] as const;

export function GlobalPullRequestPanel({
  prId,
  open = true,
  onClose,
  onOpenIssue,
}: {
  prId: string;
  /** False while the host keeps the panel mounted for its exit animation. */
  open?: boolean;
  onClose: () => void;
  /** Opens a linked issue in its own panel, in place of this one. */
  onOpenIssue: (projectId: string, issueId: string) => void;
}) {
  const t = useTranslations("PullRequests");
  const tPages = useTranslations("Pages");
  const router = useAppRouter();
  const queryClient = useQueryClient();
  const href = pullRequestHref(prId);
  const { item, loading, error, refetch } = usePullRequestItemQuery(prId);
  usePaletteVisit("pull-request", open ? item?.prId : null);
  const [header, setHeader] = useState<HTMLElement | null>(null);

  // The detail reads the forge, the slow part: it starts with the row's own
  // read rather than after it.
  useEffect(() => {
    void prefetchPullRequestDetail(queryClient, prId);
  }, [queryClient, prId]);

  // Already the pull request on the Code review page underneath: nothing to
  // open beside it. That page keeps its selection out of the address, and
  // publishes it instead.
  const shownUnderneath = useCurrentViewTaggedPublication()?.snapshot.href === href;
  useEffect(() => {
    if (open && shownUnderneath && window.location.pathname === "/pull-requests") onClose();
  }, [open, shownUnderneath, onClose]);

  const patchState = useCallback(
    (id: string, state: PullRequestListItem["pr_state"]) => patchCachedPullRequestState(queryClient, id, state),
    [queryClient],
  );
  const confirmState = useCallback(
    (id: string, state: PullRequestListItem["pr_state"]) => updateCachedPullRequestState(queryClient, id, state),
    [queryClient],
  );
  const refreshSurfaces = useCallback(() => {
    for (const queryKey of PULL_REQUEST_SURFACES) void queryClient.invalidateQueries({ queryKey });
  }, [queryClient]);

  return (
    <PagePeekPanel
      open={open}
      title={item ? item.title ?? prIdentifier(item.provider, item.pr_number) : t("title")}
      expandLabel={tPages("expand")}
      onExpand={() => {
        onClose();
        router.push(href);
      }}
      newTabHref={href}
      onClose={onClose}
      headerSlot={setHeader}
      // As wide as the issue panel, with the pull request laid out as on a phone.
      className="w-[min(460px,calc(100vw-2rem))]"
    >
      <div className="min-h-0 flex-1">
        {item ? (
          <PrDetail
            item={item}
            panelHeader={header}
            onRefetchList={refreshSurfaces}
            onOptimisticStateChange={patchState}
            onStateChange={confirmState}
            onOpenIssue={(issueId, projectId) => onOpenIssue(projectId, issueId)}
          />
        ) : loading ? (
          <PrDetailBodySkeleton />
        ) : error ? (
          <ReadFailureNotice error={error} className="h-full" retryLabel={t("readRetry")} onRetry={() => void refetch()}
            message={pullRequestReadFailureMessage(t, error, "detail")} />
        ) : (
          <EmptyScene size="compact" icon={GitPullRequestIcon} title={t("prUnavailable")} className="h-full justify-center" />
        )}
      </div>
    </PagePeekPanel>
  );
}
