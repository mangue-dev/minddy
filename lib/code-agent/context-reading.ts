import type { CodeEventInput } from "./events";

/** What a model call read and wrote, the window it had and the model it ran on, when the CLI says them. */
export type CodeContextReading = { usedTokens: number; windowTokens?: number; model?: string };

/**
 * The agent's context as its last top-level model call left it. Each adapter
 * records a reading when its CLI reports one; `stamp` puts it on the next
 * event the chat keeps, so the meter moves while the turn runs (MIN-1327). A
 * field rather than an event of its own, so that an instance that predates it
 * still stores the event.
 */
export class ContextReadings {
  private reading: CodeContextReading | null = null;
  private fresh = false;

  get latest(): CodeContextReading | null {
    return this.reading;
  }

  set(reading: CodeContextReading): void {
    const last = this.reading;
    if (last && last.usedTokens === reading.usedTokens && last.windowTokens === reading.windowTokens
      && last.model === reading.model) return;
    this.reading = reading;
    this.fresh = true;
  }

  clear(): void {
    this.reading = null;
    this.fresh = false;
  }

  stamp(events: CodeEventInput[]): CodeEventInput[] {
    const reading = this.fresh ? this.reading : null;
    // Live text is not stored, and a sub-agent has a context of its own.
    const target = reading ? events.find((event) => !event.parent && event.type !== "text_delta") : undefined;
    if (!reading || !target) return events;
    this.fresh = false;
    // The turn's end carries it as `context`.
    if (target.type === "turn_finished") return events;
    return events.map((event) => (event === target ? { ...event, contextUsage: reading } : event));
  }
}
