"use client";

import { createContext, useContext } from "react";
import type { MentionOption } from "@/components/mention-suggest";

/**
 * What a database's text cells offer after “@” (MIN-1187): the page's own
 * mention sources, read when the menu opens. Its identity never changes, so a
 * table of a thousand cells does not render again when the lists arrive.
 */
export interface DatabaseTextMentions {
  items(): MentionOption[];
  /** The first “@” typed: loads the lists the menu reads. */
  onQuery?(): void;
}

export const DatabaseMentions = createContext<DatabaseTextMentions | null>(null);

export function useDatabaseMentions(): DatabaseTextMentions | null {
  return useContext(DatabaseMentions);
}
