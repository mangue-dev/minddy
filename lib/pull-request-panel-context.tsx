"use client";

// The app-wide pull request panel (MIN-1358): a pull request opened from an
// issue, a mention, an agent's conversation or another in-app link is read
// beside the current screen, with "Expand" to reach the Code review page
// (components/global-pull-request-panel.tsx).
//
// It lies above the issue and page panels, whose providers sit inside this
// one: closing it returns to what was underneath, and opening an issue or a
// page from it closes it, so what was just opened is never hidden.
//
// Public pages reach this module through the page panel's, so it never imports
// the app router: `useOpenPullRequest` is in lib/use-open-pull-request.ts.

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { pullRequestHref } from "@/lib/app-urls";

interface PullRequestPanelActions {
  openPullRequest: (prId: string) => void;
  closePullRequest: () => void;
}

const PullRequestPanelStateContext = createContext<
  { target: string | null } | undefined
>(undefined);
const PullRequestPanelActionsContext = createContext<
  PullRequestPanelActions | undefined
>(undefined);

/** Owns the app-wide pull request panel so callers can open one without routing. */
export function PullRequestPanelProvider({ children }: { children: ReactNode }) {
  const [target, setTarget] = useState<string | null>(null);

  const openPullRequest = useCallback((prId: string) => {
    if (prId) setTarget(prId);
  }, []);
  const closePullRequest = useCallback(() => setTarget(null), []);

  const state = useMemo(() => ({ target }), [target]);
  const actions = useMemo(
    () => ({ openPullRequest, closePullRequest }),
    [openPullRequest, closePullRequest],
  );

  return (
    <PullRequestPanelActionsContext.Provider value={actions}>
      <PullRequestPanelStateContext.Provider value={state}>
        {children}
      </PullRequestPanelStateContext.Provider>
    </PullRequestPanelActionsContext.Provider>
  );
}

/**
 * The panel actions, or `null` outside the authenticated app (shared boards,
 * isolated tests), where a pull request link keeps navigating.
 */
export function useOptionalPullRequestPanelActions(): PullRequestPanelActions | null {
  return useContext(PullRequestPanelActionsContext) ?? null;
}

/** Reads stable panel actions without subscribing to the current target. */
export function usePullRequestPanelActions(): PullRequestPanelActions {
  const actions = useContext(PullRequestPanelActionsContext);
  if (!actions) {
    throw new Error("usePullRequestPanelActions must be used inside PullRequestPanelProvider");
  }
  return actions;
}

/** Subscribes only to the pull request currently displayed in the panel. */
export function usePullRequestPanelTarget(): string | null {
  const state = useContext(PullRequestPanelStateContext);
  if (!state) {
    throw new Error("usePullRequestPanelTarget must be used inside PullRequestPanelProvider");
  }
  return state.target;
}

/** Whether a pull request covers the panels under it; false without a provider. */
export function usePullRequestPanelOpen(): boolean {
  return Boolean(useContext(PullRequestPanelStateContext)?.target);
}

/**
 * Opens a pull request in the panel, or through `navigate` where there is
 * none. A board card passes its own `navigate`: it never subscribes to routes.
 */
export function useOpenPullRequestWithNavigation(
  navigate: (href: string) => void,
): (prId: string) => void {
  const openPullRequest = useOptionalPullRequestPanelActions()?.openPullRequest;
  return useCallback((prId: string) => {
    if (openPullRequest) openPullRequest(prId);
    else navigate(pullRequestHref(prId));
  }, [openPullRequest, navigate]);
}
