"use client";

import { create } from "zustand";

/**
 * A merge asked from a board card's menu. `PrCardMergeHost`, mounted once at
 * the app's root, opens the Code review page's merge dialog (commit message,
 * method, Numo merge) over the current page, gated by the same fresh read, so
 * merging never takes the user away from the board.
 */
export const usePrMergeIntentStore = create<{ prId: string | null }>(() => ({ prId: null }));

export function requestPullRequestMerge(prId: string): void {
  usePrMergeIntentStore.setState({ prId });
}

/** Ends the request, whether the merge ran, was cancelled or was refused. */
export function releasePullRequestMerge(): void {
  usePrMergeIntentStore.setState({ prId: null });
}
