"use client";

import { codeLiveEnvelopeSchema, type CodeLiveEnvelope } from "./live-text";

/**
 * Live text of code sessions (MIN-1213), as the realtime bridge receives it
 * on the person's own user topic: sealed batches, handed to the chat that
 * follows the session they name. Nothing is kept: a batch no chat listens to
 * is dropped.
 */

type Listener = (envelope: CodeLiveEnvelope) => void;

const listeners = new Map<string, Set<Listener>>();

export function onCodeLive(sessionId: string, listener: Listener): () => void {
  const key = sessionId.toLowerCase();
  let set = listeners.get(key);
  if (!set) {
    set = new Set();
    listeners.set(key, set);
  }
  set.add(listener);
  return () => {
    const current = listeners.get(key);
    if (!current) return;
    current.delete(listener);
    if (current.size === 0) listeners.delete(key);
  };
}

/** Called by the realtime bridge for each `code_live` broadcast of the user topic. */
export function emitCodeLive(payload: unknown): void {
  const parsed = codeLiveEnvelopeSchema.safeParse(payload);
  if (!parsed.success) return;
  const set = listeners.get(parsed.data.sessionId.toLowerCase());
  if (!set) return;
  for (const listener of set) listener(parsed.data);
}
