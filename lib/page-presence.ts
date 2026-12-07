"use client";

// WHO IS ON WHICH PAGE (MIN-271) — presence, and nothing else.
//
// One channel per project, not one per page. The payload carries `pageId`, so a
// single subscription can show who is reading each wiki page. Moving to another
// page only updates the tracked state; it does not join another channel.
//
// Presence tells an editor before a write that someone else is on the page. The
// conflict response and block merge handle concurrent writes; the avatar helps
// avoid the conflict.
//
// The channel itself belongs to lib/project-presence.ts, which the project's
// own presence (who is in the project at all, MIN-1089) shares: this module is
// the page's view of it. lib/page-presence.test.ts runs the complete lifecycle
// through it and catches subscriptions that remain open after unmount, which
// static checks cannot detect.

import {
  openProjectPresence,
  projectPresenceTopic,
  type PagePresenceMap,
} from "./project-presence";

export type { PagePresenceMap } from "./project-presence";

/** Private topic authorized by `can_access_project`. */
export const pagePresenceTopic = projectPresenceTopic;

/** The minimum state needed to draw an avatar. */
export interface PagePresenceState {
  userId: string;
  pageId: string;
}

export interface PagePresenceHandle {
  /** Track another page without leaving the project channel. */
  move: (pageId: string) => void;
  /** Leave the channel. Every caller must invoke this during cleanup. */
  close: () => void;
}

/**
 * Join project presence and track the current page.
 *
 * `onChange` receives other users after each presence change. It never contains
 * the current account, including its other tabs.
 *
 * Filtering and deduplication happen at the source so every caller receives
 * the same meaning: one avatar per other account. A second tab from the
 * current account must not make an otherwise empty page appear occupied.
 */
export function openPagePresence({
  projectId,
  userId,
  pageId,
  onChange,
  client,
}: {
  projectId: string;
  userId: string;
  pageId: string;
  onChange: (present: PagePresenceMap) => void;
  client?: Parameters<typeof openProjectPresence>[0]["client"];
}): PagePresenceHandle {
  const presence = openProjectPresence({
    projectId,
    userId,
    pageId,
    onPages: onChange,
    client,
  });
  return { move: presence.setPage, close: presence.close };
}
