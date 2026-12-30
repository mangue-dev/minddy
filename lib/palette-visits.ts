"use client";

import { useEffect } from "react";
import { recordVisit } from "@/lib/command-palette/search/usage";
import { useShare } from "@/lib/share-context";

/** Where the main command palette keeps what was used (account-storage clears it). */
export const PALETTE_STORAGE_PREFIX = "minddy-cp";

export type PaletteRecordKind = "issue" | "objective" | "wiki" | "pull-request" | "routine";

/** The id of a record's row in the palette, which its visits are kept under. */
export function paletteRecordKey(kind: PaletteRecordKind, id: string): string {
  return `${kind}-${id}`;
}

/** How many surfaces show each record right now. */
const onScreen = new Map<string, number>();

/** Whether the record behind a palette row is already on screen. */
export function isPaletteRecordOnScreen(key: string): boolean {
  return onScreen.has(key);
}

/**
 * Tell the command palette that a record is on screen, so that its Recent
 * rows and its ranking follow what is opened from anywhere: a board, a link,
 * a notification.
 *
 * `opened` is false when a page shows the record on its own, as a list does
 * with its first row: nobody asked for it, so it is not a visit. A guest of a
 * shared link has no palette and leaves no trace.
 */
export function usePaletteVisit(kind: PaletteRecordKind, id: string | null | undefined, opened = true): void {
  const guest = useShare() !== null;
  const key = id && !guest ? paletteRecordKey(kind, id) : null;

  useEffect(() => {
    if (!key) return;
    onScreen.set(key, (onScreen.get(key) ?? 0) + 1);
    return () => {
      const left = (onScreen.get(key) ?? 1) - 1;
      if (left > 0) onScreen.set(key, left);
      else onScreen.delete(key);
    };
  }, [key]);

  useEffect(() => {
    if (key && opened) recordVisit(PALETTE_STORAGE_PREFIX, key);
  }, [key, opened]);
}
