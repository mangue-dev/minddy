import { codeEventSchema, isPersistedCodeEvent, type CodeEvent } from "./events";
import { codeEventBatches } from "./session-state";

/**
 * Saves a running session's events (MIN-1132). The desktop delivers each
 * event as it happens; the persister keeps those the server does not hold
 * yet and sends them in batches, every few seconds while a turn runs and at
 * once when asked (a turn's end, a question, the page going away), so a
 * crash loses little. A failed batch stays queued for the next attempt; the
 * API ignores a `seq` it already has, so sending twice is harmless.
 *
 * An instance older than the runner refuses a whole batch for one event type
 * it does not know. What became of a message (`RECEIPTS`, MIN-1406) is then
 * left out: losing it costs a word under a message, not the conversation.
 *
 * The desktop also keeps the events in memory and replays them to a page
 * that attaches again, which then saves what this one could not.
 */

export const CODE_PERSIST_INTERVAL_MS = 5_000;

export interface CodeEventPersisterOptions {
  append(events: CodeEvent[]): Promise<unknown>;
  /** The highest `seq` the server already holds, or -1. */
  persistedSeq: number;
  intervalMs?: number;
  onError?(error: unknown): void;
}

export class CodeEventPersister {
  private readonly pending = new Map<number, CodeEvent>();
  private persisted: number;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private running: Promise<void> | null = null;
  private again = false;
  private disposed = false;
  /** The instance does not know `RECEIPTS`. */
  private withoutReceipts = false;

  constructor(private readonly options: CodeEventPersisterOptions) {
    this.persisted = options.persistedSeq;
  }

  /** The highest `seq` saved so far. */
  get persistedSeq(): number {
    return this.persisted;
  }

  get hasPending(): boolean {
    return this.pending.size > 0;
  }

  /**
   * Queues events the server does not hold yet and schedules a save. One the
   * API would refuse is left out: it would hold back every event after it.
   */
  add(events: readonly CodeEvent[]): void {
    for (const event of events) {
      if (this.withoutReceipts && RECEIPTS.has(event.type)) continue;
      if (event.seq > this.persisted && isPersistedCodeEvent(event) && codeEventSchema.safeParse(event).success) {
        this.pending.set(event.seq, event);
      }
    }
    if (this.pending.size > 0) this.schedule();
  }

  /** Saves everything queued now; resolves once it is saved or failed. */
  flush(): Promise<void> {
    this.clearTimer();
    if (this.running) {
      this.again = true;
      return this.running;
    }
    this.running = this.drain().finally(() => {
      this.running = null;
    });
    return this.running;
  }

  /** Stops the timer and saves what is left. */
  dispose(): Promise<void> {
    this.disposed = true;
    return this.flush();
  }

  private async drain(): Promise<void> {
    do {
      this.again = false;
      for (const batch of codeEventBatches([...this.pending.values()])) {
        try {
          await this.options.append(batch);
        } catch (error) {
          if (!this.withoutReceipts && isRefusal(error) && batch.some((event) => RECEIPTS.has(event.type))) {
            this.withoutReceipts = true;
            for (const [seq, event] of this.pending) if (RECEIPTS.has(event.type)) this.pending.delete(seq);
            this.again = true;
            break;
          }
          this.options.onError?.(error);
          this.schedule();
          return;
        }
        const last = batch[batch.length - 1].seq;
        for (const event of batch) this.pending.delete(event.seq);
        if (last > this.persisted) this.persisted = last;
      }
    } while (this.again && this.pending.size > 0);
  }

  private schedule(): void {
    if (this.timer || this.disposed) return;
    this.timer = setTimeout(() => {
      this.timer = null;
      void this.flush();
    }, this.options.intervalMs ?? CODE_PERSIST_INTERVAL_MS);
  }

  private clearTimer(): void {
    if (!this.timer) return;
    clearTimeout(this.timer);
    this.timer = null;
  }
}

const RECEIPTS = new Set<CodeEvent["type"]>(["message_read", "message_failed"]);

/** The API refused the batch itself: neither the network nor the person's access is at fault. */
function isRefusal(error: unknown): boolean {
  return typeof error === "object" && error !== null && "status" in error && error.status === 400;
}
