"use client";

import { useSyncExternalStore } from "react";

/**
 * Whether the phone's navigation sidebar is open.
 *
 * The sidebar belongs to the shell (components/mobile-navigation.tsx), and
 * its menu button to the header of every page (components/app-content-header.tsx):
 * this small store ties them without a provider around the pages.
 */
let open = false;
const listeners = new Set<() => void>();

export function setMobileSidebarOpen(next: boolean) {
  if (open === next) return;
  open = next;
  for (const listener of listeners) listener();
}

/**
 * Opens the sidebar on the current page's own list when the page has one,
 * else on every destination. The menu button and a screen that waits for a
 * pick, such as the empty pages screen, use it.
 */
export function openMobileSidebar() {
  setMobileSidebarOpen(true);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function useMobileSidebarOpen(): boolean {
  return useSyncExternalStore(subscribe, () => open, () => false);
}
