"use client";

import { useCallback, useState } from "react";
import { useQueryClient, type QueryClient } from "@tanstack/react-query";

/**
 * Comments being written, by pull request. In memory only, and per query
 * client, which belongs to one account: a draft is never stored, nor shown to
 * the next person who signs in.
 */
const draftsByClient = new WeakMap<QueryClient, Map<string, string>>();

/**
 * The comment being written on a pull request (MIN-1358). The side panel
 * closes on a click outside it and expands to the Code review page, which
 * mounts the detail again: what was typed is still there on both.
 */
export function usePrCommentDraft(prId: string) {
  const client = useQueryClient();
  const [body, setBody] = useState(() => draftsByClient.get(client)?.get(prId) ?? "");
  const update = useCallback((next: string | ((current: string) => string)) => {
    setBody((current) => {
      const value = typeof next === "function" ? next(current) : next;
      const drafts = draftsByClient.get(client) ?? new Map<string, string>();
      if (value.trim()) drafts.set(prId, value);
      else drafts.delete(prId);
      draftsByClient.set(client, drafts);
      return value;
    });
  }, [client, prId]);
  return [body, update] as const;
}
