import "server-only";

import { randomUUID } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { sealTurnEvent } from "./conversation-content";
import type { SafeEmitter, TurnEmitter } from "@/lib/server/assistant/sse";
import { numoStreamEventTraits, type NumoStreamEventType, type NumoStreamPayloads } from "@/lib/numo-stream-events";


/**
 * Past this size a journaled tool result keeps only its outcome: the card
 * shows done, and the turn's final reload brings the full result.
 */
const JOURNAL_TOOL_RESULT_MAX_CHARS = 32_000;

export interface DurableEmitter extends TurnEmitter {
  flush(): Promise<void>;
  /** A last event for the live reader alone: the journal does not record it. */
  finishLive<E extends NumoStreamEventType>(event: E, data: NumoStreamPayloads[E]): void;
}

const DURABLE_ACTIVITY_FLUSH_MS = 250;

/** Persists replay-safe activity while forwarding the lower-latency live feed. */
export function createDurableNumoEmitter(
  service: SupabaseClient,
  turnId: string,
  live?: SafeEmitter,
  userId?: string,
): DurableEmitter {
  let pendingContent = "";
  // Reasoning deltas are snapshots of the trace so far, not increments: only
  // the LATEST one is worth persisting, and the journal replays it before
  // `reasoning_end` re-states the final text.
  let pendingReasoning: string | null = null;
  let chain = Promise.resolve();
  let closed = false;
  let terminal = false;
  let activityTimer: ReturnType<typeof setTimeout> | null = null;
  const enqueue = (operation: () => Promise<void>) => {
    chain = chain.then(operation).catch(() => {
      // Activity is a replay projection. The durable turn checkpoint remains the
      // authority, so a journal outage must not strand an otherwise valid turn.
      console.error("[numo-turn] activity_append_failed");
    });
  };

  const append = (type: string, payload: unknown) => {
    enqueue(async () => {
      const eventId = randomUUID();
      const clear = payload ?? {};
      if (!clear || typeof clear !== "object" || Array.isArray(clear)) {
        throw new Error("Invalid Numo activity payload");
      }
      const stored = await sealTurnEvent(service, {
        turnId, eventId, userId, payload: clear as Record<string, unknown>,
      });
      const { error } = await service.rpc("append_numo_turn_event", {
        p_turn_id: turnId,
        p_event_id: eventId,
        p_type: type,
        p_payload: stored,
      });
      if (error) throw new Error(`Numo activity append failed: ${error.message}`);
    });
  };
  const flushContent = () => {
    if (!pendingContent) return;
    const delta = pendingContent;
    pendingContent = "";
    append("content_delta", { delta });
  };

  const flushReasoning = () => {
    if (pendingReasoning === null) return;
    const text = pendingReasoning;
    pendingReasoning = null;
    append("reasoning_delta", { text });
  };

  const flushActivity = () => {
    if (activityTimer) clearTimeout(activityTimer);
    activityTimer = null;
    flushContent();
    flushReasoning();
  };
  const scheduleActivity = () => {
    if (activityTimer || closed || terminal) return;
    // Reconnected readers follow the durable journal rather than the original
    // HTTP stream. Publish partial output while the provider is still running.
    activityTimer = setTimeout(flushActivity, DURABLE_ACTIVITY_FLUSH_MS);
  };

  return {
    emit(event, data) {
      if (closed || terminal) return;
      live?.emit(event, data);
      if (event === "content_delta") {
        const delta = (data as NumoStreamPayloads["content_delta"] | null)?.delta;
        if (typeof delta === "string" && delta) {
          pendingContent += delta;
          scheduleActivity();
        }
        return;
      }
      if (event === "reasoning_delta") {
        const text = (data as NumoStreamPayloads["reasoning_delta"] | null)?.text;
        if (typeof text === "string") {
          pendingReasoning = text;
          scheduleActivity();
        }
        return;
      }
      const traits = numoStreamEventTraits(event);
      if (traits?.journal !== "persisted") return;
      flushActivity();
      append(event, data);
      if (traits.terminal) terminal = true;
    },
    journal(event, data) {
      if (closed || terminal || numoStreamEventTraits(event)?.journal !== "journal_only") return;
      flushActivity();
      if (event === "tool_result") {
        const payload = data as NumoStreamPayloads["tool_result"] | null;
        if (payload && "result" in payload &&
            (JSON.stringify(payload.result) ?? "").length > JOURNAL_TOOL_RESULT_MAX_CHARS) {
          const { result: _result, ...outcome } = payload;
          append(event, outcome);
          return;
        }
      }
      append(event, data);
    },
    finishLive(event, data) {
      if (closed || terminal) return;
      flushActivity();
      live?.emit(event, data);
      terminal = true;
    },
    close() {
      if (closed) return;
      flushActivity();
      closed = true;
      live?.close();
    },
    get isClosed() {
      return closed || live?.isClosed === true;
    },
    async flush() {
      flushActivity();
      await chain;
    },
  };
}
