"use client";

// Opening the project's share panel (MIN-1089) from anywhere.
//
// The panel is mounted once, in the application shell
// (components/project-share-panel-host.tsx). A project header, the command palette
// and the sidebar's project menu all ask for it here, so they open the same
// panel and none of them owns it.

import { useSyncExternalStore } from "react";

/** A share link that exists: its address and who may open it. */
export interface ProjectLink {
  url: string;
  level: "password" | "public";
}

/**
 * How the panel reads whether the element on screen already has a link. It
 * goes through the query its own sharing flow keeps, key and fetcher included,
 * so both read one cache entry and the panel follows what the flow changes.
 */
export interface ProjectLinkQuery {
  queryKey: readonly unknown[];
  queryFn: () => Promise<unknown>;
  select: (data: unknown) => ProjectLink | null;
}

/** Types `select` against what `queryFn` returns, then forgets that type. */
export function projectLinkQuery<T>(
  queryKey: readonly unknown[],
  queryFn: () => Promise<T>,
  select: (data: T) => ProjectLink | null,
): ProjectLinkQuery {
  return { queryKey, queryFn, select: (data) => select(data as T) };
}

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
  /** The link's current state, so the panel shows it without opening the flow. */
  link?: ProjectLinkQuery;
}

export interface ProjectSharePanelRequest {
  projectId: string;
  /** Absent where nothing on screen is shared by link. */
  linkShare?: ProjectLinkShare;
}

/** A request as the panel receives it: each opening has its own number. */
export interface OpenProjectSharePanelRequest extends ProjectSharePanelRequest {
  opening: number;
}

let current: OpenProjectSharePanelRequest | null = null;
let openings = 0;
const listeners = new Set<() => void>();

function set(next: OpenProjectSharePanelRequest | null) {
  if (current === next) return;
  current = next;
  for (const listener of listeners) listener();
}

export function openProjectSharePanel(request: ProjectSharePanelRequest): void {
  openings += 1;
  set({ ...request, opening: openings });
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
export function useProjectSharePanelRequest(): OpenProjectSharePanelRequest | null {
  return useSyncExternalStore(subscribe, snapshot, serverSnapshot);
}
