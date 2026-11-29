"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { useAuth } from "@/lib/auth-context";
import { useAnalytics } from "@/lib/use-analytics";
import { useAfterFirstContent } from "@/lib/first-content";
import { useFirstRunOpen } from "@/lib/first-run-open";
import { readSeenTutorials, withSeenTutorial, type FeatureTutorialId } from "@/lib/feature-tutorials";
import {
  activeTutorial,
  closeTutorial,
  offerTutorial,
  subscribeTutorials,
  type TutorialCandidate,
} from "@/lib/feature-tutorial-queue";

/**
 * How long an anchor stays on screen before its tutorial may open: a dialog
 * finishes its entrance, and a screen crossed on the way elsewhere asks nothing.
 */
export const TUTORIAL_OPEN_DELAY_MS = 700;

export type TutorialCloseReason = "action" | "dismissed";

/**
 * One anchor of a tutorial (MIN-1034): whether its tutorial is open here, and
 * how to close it. `enabled` is the anchor's own condition (the person can use
 * the feature here); the account, the first-run pages and the other tutorials
 * are handled here. With `after`, this tutorial waits until the account has
 * seen that one, then opens right behind it.
 */
export function useFeatureTutorial(id: FeatureTutorialId, enabled: boolean, after?: FeatureTutorialId) {
  const { user, updateUserMetadata } = useAuth();
  const { track } = useAnalytics();
  const firstRunOpen = useFirstRunOpen();
  const afterFirstContent = useAfterFirstContent();
  const seenTutorials = readSeenTutorials(user?.user_metadata);
  const seen = seenTutorials.has(id);
  const eligible =
    enabled && !!user && !seen && afterFirstContent && !firstRunOpen && (!after || seenTutorials.has(after));

  const [candidate, setCandidate] = useState<TutorialCandidate | null>(null);
  useEffect(() => {
    if (!eligible) return;
    const mine: TutorialCandidate = { id, after };
    let withdraw: (() => void) | undefined;
    const timer = window.setTimeout(() => {
      setCandidate(mine);
      withdraw = offerTutorial(mine);
    }, TUTORIAL_OPEN_DELAY_MS);
    return () => {
      window.clearTimeout(timer);
      withdraw?.();
      setCandidate(null);
    };
  }, [eligible, id, after]);

  const active = useSyncExternalStore(subscribeTutorials, activeTutorial, () => null);
  const open = candidate !== null && active === candidate;

  useEffect(() => {
    if (open) track("feature_tutorial_shown", { tutorial: id });
  }, [open, id, track]);

  const close = useCallback(
    (reason: TutorialCloseReason) => {
      if (!candidate || activeTutorial() !== candidate) return;
      closeTutorial(candidate);
      track(reason === "action" ? "feature_tutorial_action" : "feature_tutorial_dismissed", { tutorial: id });
      // A failed write only means the tutorial opens once more, later.
      void updateUserMetadata(withSeenTutorial(user?.user_metadata, id)).catch(() => {});
    },
    [candidate, id, track, updateUserMetadata, user],
  );

  return { open, close };
}
