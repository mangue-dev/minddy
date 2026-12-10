import "server-only";

import type { NumoStreamEventType, NumoStreamPayloads } from "@/lib/numo-stream-events";

export function sseEncode(event: string, data: unknown): string {
  return `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
}

/** Safe emitter that continues processing even if the client disconnects. */
export interface SafeEmitter {
  emit<E extends NumoStreamEventType>(event: E, data: NumoStreamPayloads[E]): void;
  close(): void;
  readonly isClosed: boolean;
}

/** The emitter a durable turn hands to the loop. */
export interface TurnEmitter extends SafeEmitter {
  /**
   * Records an event for readers that follow the turn's journal, without
   * sending it on the live stream.
   */
  journal<E extends NumoStreamEventType>(event: E, data: NumoStreamPayloads[E]): void;
}

export function createSafeEmitter(
  controller: ReadableStreamDefaultController,
  encoder: TextEncoder
): SafeEmitter {
  let closed = false;
  return {
    emit(event, data) {
      if (closed) return;
      try {
        controller.enqueue(encoder.encode(sseEncode(event, data)));
      } catch {
        closed = true;
      }
    },
    close() {
      if (closed) return;
      closed = true;
      try {
        controller.close();
      } catch {
        /* already closed */
      }
    },
    get isClosed() {
      return closed;
    },
  };
}
