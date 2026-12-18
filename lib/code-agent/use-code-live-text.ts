"use client";

import { useEffect, useMemo, useState } from "react";

import { fetchCodeLiveKeyApi } from "@/lib/code-sessions-api";
import type { CodeEvent } from "./events";
import { onCodeLive } from "./live-signals";
import {
  applyCodeLiveItems, codeLiveDraftEvents, importCodeLiveKey, openCodeLiveEnvelope, pruneCodeLiveDrafts,
  type CodeLiveDrafts, type CodeLiveEnvelope,
} from "./live-text";

/**
 * The text an agent is writing on another of its owner's machines (MIN-1213),
 * as `text_delta` events the chat draws like it does on that machine. The
 * session's key is fetched on the first batch and kept in memory only. A
 * batch that does not open, or a channel that drops, costs nothing: the saved
 * messages arrive as before.
 */

const NO_DRAFTS: CodeLiveDrafts = new Map();
const KEYS_MAX = 20;
const keys = new Map<string, Promise<CryptoKey | null>>();

function keyFor(sessionId: string, version: number): Promise<CryptoKey | null> {
  const id = `${sessionId}:${version}`;
  let key = keys.get(id);
  if (!key) {
    key = fetchCodeLiveKeyApi(sessionId, version).then(
      (answer) => (answer && answer.version === version ? importCodeLiveKey(answer.key) : null),
    ).catch(() => {
      // A network failure: the next batch asks again.
      keys.delete(id);
      return null;
    });
    keys.set(id, key);
    while (keys.size > KEYS_MAX) {
      const oldest = keys.keys().next().value;
      if (oldest === undefined) break;
      keys.delete(oldest);
    }
  }
  return key;
}

/**
 * `sessionId` and `ownerId` as the server names them; `enabled` for the owner
 * on a device that does not run the session. `saved` drops the drafts whose
 * final text is saved.
 */
export function useCodeLiveText(sessionId: string | null, ownerId: string | null, enabled: boolean,
  saved: readonly CodeEvent[]): CodeEvent[] {
  const [held, setHeld] = useState<{ sessionId: string | null; drafts: CodeLiveDrafts }>({
    sessionId, drafts: NO_DRAFTS,
  });
  const active = enabled && sessionId !== null && ownerId !== null;

  useEffect(() => {
    if (!active || !sessionId || !ownerId) return;
    let current = true;
    let queue: Promise<void> = Promise.resolve();
    const open = async (envelope: CodeLiveEnvelope) => {
      const key = await keyFor(sessionId, envelope.keyVersion);
      if (!key || !current) return;
      const items = await openCodeLiveEnvelope(key, envelope, ownerId);
      if (!items || !current) return;
      setHeld((state) => {
        const base = state.sessionId === sessionId ? state.drafts : NO_DRAFTS;
        const drafts = applyCodeLiveItems(base, items);
        return drafts === state.drafts && state.sessionId === sessionId ? state : { sessionId, drafts };
      });
    };
    // In order: a batch extends the text the one before it left.
    const stop = onCodeLive(sessionId, (envelope) => {
      queue = queue.then(() => open(envelope));
    });
    return () => {
      current = false;
      stop();
      setHeld({ sessionId, drafts: NO_DRAFTS });
    };
  }, [active, sessionId, ownerId]);

  const drafts = held.sessionId === sessionId && active ? held.drafts : NO_DRAFTS;
  const pruned = useMemo(() => pruneCodeLiveDrafts(drafts, saved), [drafts, saved]);

  // What the saved events made useless is let go.
  useEffect(() => {
    if (pruned !== drafts) setHeld((state) => (state.drafts === drafts ? { ...state, drafts: pruned } : state));
  }, [pruned, drafts]);

  return useMemo(() => codeLiveDraftEvents(pruned), [pruned]);
}
