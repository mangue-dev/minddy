"use client";

import { useCallback, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { postPrAction, type PullRequestListItem } from "@/lib/agent-api";
import type { MergeMethod } from "@/lib/pr-readiness";
import type { PrStateAction } from "@/lib/pull-request-contract";

type PrState = PullRequestListItem["pr_state"];

type StateChangeRequest = {
  prId: string;
  /** The transition, in order; the last action decides the final state and the toast. */
  actions: readonly [PrStateAction, ...PrStateAction[]];
  /** The forge's draft flag before the change: a reopen keeps it. */
  draft: boolean;
  /** Commit choices of a merge, sent with the first action. */
  merge?: { method?: MergeMethod; commitTitle?: string; commitMessage?: string };
};

/** The state a pull request shows once its last action has run. */
function stateAfter(action: PrStateAction, draft: boolean): PrState {
  switch (action) {
    case "merge":
      return "merged";
    case "close":
      return "closed";
    case "ready_for_review":
      return "open";
    case "convert_to_draft":
      return "draft";
    case "reopen":
      return draft ? "draft" : "open";
  }
}

/**
 * Runs a pull request state change for the list and the detail: the
 * optimistic patch (after the forge's answer for a merge), the sequence of forge actions, the toast of the final
 * action and the rollback when one fails. One change runs at a time.
 */
export function usePrStateChange({
  onOptimisticStateChange,
  onStateChange,
  onRefetchList,
}: {
  /** Patches the list at once and returns the function that restores it. */
  onOptimisticStateChange: (prId: string, state: PrState) => () => void;
  /** Aligns the list with the state the forge answered. */
  onStateChange: (prId: string, state: PrState) => void;
  onRefetchList: () => void;
}) {
  const t = useTranslations("PullRequests");
  const [acting, setActing] = useState<PrStateAction | null>(null);

  const change = useCallback(
    async (
      { prId, actions, draft, merge }: StateChangeRequest,
      /** Runs once the outcome is known and the list refetch started (the detail re-reads itself). */
      afterSettled?: () => Promise<unknown>,
    ) => {
      if (acting) return;
      const [first, ...following] = actions;
      const finalAction = following.at(-1) ?? first;
      // A merge is not shown as done before the forge says so: the merge
      // control reads "Merging…" while `acting` is "merge", and the merged
      // state lands with the forge's answer. Other changes are patched at once.
      const deferred = finalAction === "merge";
      const rollback = deferred ? () => {} : onOptimisticStateChange(prId, stateAfter(finalAction, draft));
      setActing(first);
      try {
        let result = await postPrAction(prId, first === "merge" ? { action: first, ...merge } : { action: first });
        for (const next of following) result = await postPrAction(prId, { action: next });
        // The same patch as an optimistic change, applied once confirmed, so
        // the list still holds the pull request on screen as it leaves the lens.
        if (deferred) onOptimisticStateChange(prId, result.pr_state);
        onStateChange(prId, result.pr_state);
        toast.success(
          finalAction === "merge"
            ? t("mergedToast")
            : finalAction === "close"
              ? t("closedToast")
              : finalAction === "reopen"
                ? t("reopenedToast")
                : finalAction === "convert_to_draft"
                  ? t("convertedToDraftToast")
                  : t("readyForReviewToast"),
        );
      } catch (err) {
        rollback();
        toast.error((err as Error).message);
      }
      onRefetchList();
      try {
        await afterSettled?.();
      } finally {
        setActing(null);
      }
    },
    [acting, onOptimisticStateChange, onRefetchList, onStateChange, t],
  );

  return { acting, change };
}
