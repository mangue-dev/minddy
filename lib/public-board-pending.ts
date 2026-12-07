import { useSyncExternalStore } from "react";
import type { PublicSiteTab } from "@/lib/feedback/types";

/**
 * The tab of a collaboration board a visitor just chose, until its page is
 * there (MIN-1060). The tabs set it at the click; the content area shows the
 * skeleton of the chosen tab's kind for as long as the address it was chosen
 * from is still the current one.
 */
export interface PendingBoardTab {
  /** The pathname the tab was chosen from. */
  from: string;
  href: string;
  kind: PublicSiteTab["kind"];
}

let pending: PendingBoardTab | null = null;
const listeners = new Set<() => void>();

export function setPendingBoardTab(next: PendingBoardTab | null): void {
  if (pending === next) return;
  pending = next;
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function usePendingBoardTab(): PendingBoardTab | null {
  return useSyncExternalStore(subscribe, () => pending, () => null);
}
