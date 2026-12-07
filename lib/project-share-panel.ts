"use client";

// Opening the project's share panel (MIN-1089) from anywhere.
//
// The panel is mounted once, in the application shell
// (components/project-share-panel.tsx). A project header, the command palette
// and the sidebar's project menu all ask for it here, so they open the same
// panel and none of them owns it.

import { useSyncExternalStore } from "react";

/** The link-sharing gesture of whatever the calling screen shows. */
export interface ProjectLinkShare {
  /** What the link would open, so the panel can say it: nothing else is shared. */
  kind: "view" | "page" | "database";
  /** That element's name, as the screen shows it. */
  name: string;
  /** The action's name: "Share view", "Share page"… */
  label: string;
  /** Opens that element's own sharing flow. */
  onOpen: () => void;
}

export interface ProjectSharePanelRequest {
  projectId: string;
  /** Absent where nothing on screen is shared by link. */
  linkShare?: ProjectLinkShare;
}

let current: ProjectSharePanelRequest | null = null;
const listeners = new Set<() => void>();

function set(next: ProjectSharePanelRequest | null) {
  if (current === next) return;
  current = next;
  for (const listener of listeners) listener();
}

export function openProjectSharePanel(request: ProjectSharePanelRequest): void {
  set(request);
}

export function closeProjectSharePanel(): void {
  set(null);
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
const snapshot = () => current;
const serverSnapshot = () => null;

/** The panel to show, or null while it is closed. */
export function useProjectSharePanelRequest(): ProjectSharePanelRequest | null {
  return useSyncExternalStore(subscribe, snapshot, serverSnapshot);
}
