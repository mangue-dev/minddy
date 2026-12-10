/**
 * The events a Numo turn sends to its readers (MIN-1118). The server loop and
 * the turn service produce them, the live SSE stream carries them, the durable
 * journal stores some of them, and the client folds them into its state. One
 * table of payloads and one table of traits keep those four views aligned.
 *
 * Client-safe: no server imports. The event names and payload keys are a wire
 * contract read by shipped desktop and mobile clients; do not rename them.
 */

export interface NumoStreamPayloads {
  conversation_id: { conversationId: string; turnId?: string };
  content_delta: { delta: string };
  reasoning_start: { started_at: string };
  reasoning_tick: { duration_ms: number };
  /** A snapshot of the whole trace so far, not an increment. */
  reasoning_delta: { text: string };
  reasoning_end: { duration_ms: number; text: string };
  tool_call_start: { id: string; name: string };
  tool_call_args_delta: { id: string; delta: string };
  tool_call_complete: { id: string; name: string; arguments: string };
  /**
   * `result` is absent when a journaled result was cut for size: the card
   * shows done and the turn's final reload brings the full result.
   */
  tool_result: { id: string; name: string; result?: unknown; success: boolean };
  message_complete: { message_id: string };
  /** `after` is the last journal sequence, sent to a reader handed to a new job. */
  done: { status: string; after?: number };
  error: {
    message: string;
    status?: string;
    code?: string;
    tool?: string;
  };
}

export type NumoStreamEventType = keyof NumoStreamPayloads;

/** One event with its payload: the discriminated union readers switch on. */
export type NumoStreamEvent = {
  [K in NumoStreamEventType]: { type: K; payload: NumoStreamPayloads[K] };
}[NumoStreamEventType];

/** How the durable journal treats an event type. */
export type NumoJournalMode =
  /** Recorded when emitted. */
  | "persisted"
  /** Recorded only through `journal()`: the live copy may show a fresh secret once. */
  | "journal_only"
  /** Never recorded. */
  | "live_only";

export interface NumoStreamEventTraits {
  journal: NumoJournalMode;
  /** Consecutive deltas are merged before they are recorded. */
  coalesced: boolean;
  /** Nothing is recorded or relayed after it. */
  terminal: boolean;
}

export const NUMO_STREAM_EVENT_TRAITS: Record<NumoStreamEventType, NumoStreamEventTraits> = {
  conversation_id: { journal: "persisted", coalesced: false, terminal: false },
  content_delta: { journal: "persisted", coalesced: true, terminal: false },
  reasoning_start: { journal: "persisted", coalesced: false, terminal: false },
  reasoning_tick: { journal: "live_only", coalesced: false, terminal: false },
  reasoning_delta: { journal: "persisted", coalesced: true, terminal: false },
  reasoning_end: { journal: "persisted", coalesced: false, terminal: false },
  tool_call_start: { journal: "persisted", coalesced: false, terminal: false },
  tool_call_args_delta: { journal: "persisted", coalesced: false, terminal: false },
  tool_call_complete: { journal: "persisted", coalesced: false, terminal: false },
  tool_result: { journal: "journal_only", coalesced: false, terminal: false },
  message_complete: { journal: "persisted", coalesced: false, terminal: false },
  done: { journal: "persisted", coalesced: false, terminal: true },
  error: { journal: "persisted", coalesced: false, terminal: true },
};

export function numoStreamEventTraits(type: string): NumoStreamEventTraits | null {
  return Object.hasOwn(NUMO_STREAM_EVENT_TRAITS, type)
    ? NUMO_STREAM_EVENT_TRAITS[type as NumoStreamEventType]
    : null;
}

const str = (value: unknown): string | null => typeof value === "string" ? value : null;
const num = (value: unknown): number | null =>
  typeof value === "number" && Number.isFinite(value) ? value : null;

/**
 * Reads an event received over SSE or replayed from the journal. Both are
 * untrusted: an unknown type or a payload missing a required field yields
 * `null` and the event is ignored.
 */
export function parseNumoStreamEvent(type: string, data: unknown): NumoStreamEvent | null {
  if (!data || typeof data !== "object" || Array.isArray(data)) return null;
  const d = data as Record<string, unknown>;
  switch (type) {
    case "conversation_id": {
      const conversationId = str(d.conversationId);
      if (conversationId === null) return null;
      const turnId = str(d.turnId);
      return { type, payload: { conversationId, ...(turnId !== null ? { turnId } : {}) } };
    }
    case "content_delta": {
      const delta = str(d.delta);
      return delta === null ? null : { type, payload: { delta } };
    }
    case "reasoning_start":
      return { type, payload: { started_at: str(d.started_at) ?? "" } };
    case "reasoning_tick": {
      const duration = num(d.duration_ms);
      return duration === null ? null : { type, payload: { duration_ms: duration } };
    }
    case "reasoning_delta": {
      const text = str(d.text);
      return text === null ? null : { type, payload: { text } };
    }
    case "reasoning_end": {
      const duration = num(d.duration_ms);
      const text = str(d.text);
      return duration === null || text === null
        ? null : { type, payload: { duration_ms: duration, text } };
    }
    case "tool_call_start": {
      const id = str(d.id);
      const name = str(d.name);
      return id === null || name === null ? null : { type, payload: { id, name } };
    }
    case "tool_call_args_delta": {
      const id = str(d.id);
      const delta = str(d.delta);
      return id === null || delta === null ? null : { type, payload: { id, delta } };
    }
    case "tool_call_complete": {
      const id = str(d.id);
      const name = str(d.name);
      const args = str(d.arguments);
      return id === null || name === null || args === null
        ? null : { type, payload: { id, name, arguments: args } };
    }
    case "tool_result": {
      const id = str(d.id);
      const name = str(d.name);
      if (id === null || name === null) return null;
      return {
        type,
        payload: {
          id,
          name,
          ...("result" in d ? { result: d.result } : {}),
          success: d.success !== false,
        },
      };
    }
    case "message_complete": {
      const messageId = str(d.message_id);
      return messageId === null ? null : { type, payload: { message_id: messageId } };
    }
    case "done": {
      const after = num(d.after);
      return { type, payload: { status: str(d.status) ?? "", ...(after !== null ? { after } : {}) } };
    }
    case "error": {
      const status = str(d.status);
      const code = str(d.code);
      const tool = str(d.tool);
      return {
        type,
        payload: {
          message: str(d.message) ?? "",
          ...(status !== null ? { status } : {}),
          ...(code !== null ? { code } : {}),
          ...(tool !== null ? { tool } : {}),
        },
      };
    }
    default:
      return null;
  }
}
