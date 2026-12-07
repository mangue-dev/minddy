"use client";

import { createContext, useContext } from "react";
import type { ShareAccess } from "./types";

/**
 * The share a guest's interface runs in (MIN-1065), for the few components
 * that show a guest something else than a member: no member picker, no Numo,
 * no sharing, their own name on what they write. The link is a page's, or a
 * board view's (MIN-1060).
 *
 * Null everywhere in the signed-in application. What a guest may DO is not
 * read from here: capabilities come from `useProjectCapabilities`, like a
 * member's, and the server decides.
 */
export interface ShareViewer {
  token: string;
  projectId: string;
  /** The shared page: the top of what this guest reaches. Empty on the link
      of a board view (MIN-1060), which reaches no page. */
  rootPageId: string;
  /** The shared board view, on the link of one. */
  viewId?: string;
  includeChildren: boolean;
  /** What the link grants, whether or not the guest has given a name yet. */
  access: ShareAccess;
  /** The guest's session, once they have given a name. */
  guest: { id: string; name: string } | null;
  /** The Realtime channel this link's carets travel on (lib/server/share-live.ts),
      or null when the link only reads. */
  liveTopic?: string | null;
}

export const ShareContext = createContext<ShareViewer | null>(null);

/** The share this interface runs in, or null in the signed-in application. */
export function useShare(): ShareViewer | null {
  return useContext(ShareContext);
}

/** The address of a page inside a share: the link itself for its root. */
export function sharePageHref(share: Pick<ShareViewer, "token" | "rootPageId">, pageId: string): string {
  return pageId === share.rootPageId ? `/p/${share.token}` : `/p/${share.token}/${pageId}`;
}

/**
 * How often a guest's tab asks for what others changed. A link that comments
 * or edits works beside its other guests, so it asks on a short timer; a link
 * that only reads may be open in many anonymous tabs at once and follows from
 * further behind.
 */
export function guestRefreshMs(share: Pick<ShareViewer, "access">): number {
  return share.access === "read" ? 15_000 : 2_000;
}
