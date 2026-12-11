"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { PrMergeDialog, type MergeCommitChoice } from "@/components/pull-requests/pr-merge-dialog";
import { postPrAction } from "@/lib/agent-api";
import { defaultMergeCommitMessage } from "@/lib/pr-merge-message";
import { releasePullRequestMerge, usePrMergeIntentStore } from "@/lib/pr-merge-intent";
import { writeNumoMergeMarker } from "@/lib/pr-numo-merge-marker";
import { blockReadinessForRequestedReview } from "@/lib/pr-readiness";
import { viewerReviewIsRequested } from "@/lib/pr-review-request";
import { usePrCommitsQuery, usePullRequestQuery } from "@/lib/use-pull-request-queries";

/**
 * Merges a pull request from a board card without leaving the page: the
 * card's menu files the request (`lib/pr-merge-intent.ts`) and this host,
 * mounted once at the app's root, shows the Code review page's dialog.
 */
export function PrCardMergeHost() {
  const prId = usePrMergeIntentStore((state) => state.prId);
  // A new request starts from a clean read and a closed dialog.
  return prId ? <CardMerge key={prId} prId={prId} /> : null;
}

function CardMerge({ prId }: { prId: string }) {
  const t = useTranslations("PullRequests");
  const queryClient = useQueryClient();
  const { pr, provider, viewer, mergePolicy, readiness, readState } = usePullRequestQuery(prId, true);
  const { commits } = usePrCommitsQuery(prId);
  const [merging, setMerging] = useState(false);
  const [numoStarting, setNumoStarting] = useState(false);

  // Same gate as the page: a fresh read decides, not the board's poll.
  const effectiveReadiness = useMemo(
    () => readiness ? blockReadinessForRequestedReview(readiness, viewerReviewIsRequested(pr, viewer)) : null,
    [pr, readiness, viewer],
  );
  const method = effectiveReadiness?.preferredMethod ?? effectiveReadiness?.methods[0];
  const fresh = readState === "fresh";
  const allowed = fresh && viewer?.capability === "write" && !!pr && !pr.draft &&
    !!effectiveReadiness?.mergeAllowed && !!method;

  // Checked once, when the first read settles: afterwards the merge itself
  // changes the readiness, and that is not a refusal.
  const checked = useRef(false);
  useEffect(() => {
    if (checked.current || readState === "loading" || readState === "refreshing") return;
    checked.current = true;
    if (allowed) return;
    // The read moved on since the menu was built (a new blocker, lost
    // rights): the card's readiness chip says why.
    toast.error(t("mergeNoLongerAllowed"));
    releasePullRequestMerge();
  }, [allowed, readState, t]);

  const defaultDraft = useMemo(
    () => pr && provider && method
      ? defaultMergeCommitMessage({ provider, method, pullRequest: pr, commits, policy: mergePolicy })
      : null,
    [commits, mergePolicy, method, pr, provider],
  );

  const refresh = () => {
    for (const queryKey of [["issue-pull-requests"], ["pull-request-readiness"], ["pull-request", prId], ["pull-requests"]]) {
      void queryClient.invalidateQueries({ queryKey });
    }
  };

  const merge = async (commit: MergeCommitChoice) => {
    if (merging || !allowed) return;
    setMerging(true);
    try {
      await postPrAction(prId, { action: "merge", method, ...commit });
      toast.success(t("mergedToast"));
      releasePullRequestMerge();
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setMerging(false);
      refresh();
    }
  };

  // The job runs on the server; the page restores its wait from the marker
  // if the user opens the pull request before it lands.
  const mergeWithNumo = async () => {
    if (numoStarting || !allowed) return;
    setNumoStarting(true);
    writeNumoMergeMarker({ prId, startedAt: Date.now() });
    try {
      await postPrAction(prId, { action: "merge_with_numo", method: method ?? null });
      toast.success(t("numoMergeStarted"));
      releasePullRequestMerge();
    } catch (error) {
      writeNumoMergeMarker(null);
      toast.error((error as Error).message);
      setNumoStarting(false);
    }
  };

  // Opens at once: the actions wait for the fresh read, and a refusal closes it.
  return (
    <PrMergeDialog
      open
      onOpenChange={(next) => {
        if (!next && !merging && !numoStarting) releasePullRequestMerge();
      }}
      provider={provider ?? "github"}
      defaultDraft={defaultDraft}
      ready={allowed}
      merging={merging}
      numoMerging={numoStarting}
      numoAvailable
      onNumoMerge={() => void mergeWithNumo()}
      onMerge={(commit) => void merge(commit)}
    />
  );
}
