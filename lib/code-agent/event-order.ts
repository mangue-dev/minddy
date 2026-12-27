import type { CodeEvent } from "./events";

/** Events in `seq` order, a repeated `seq` keeping its first event. */
export function orderedCodeEvents(events: readonly CodeEvent[]): CodeEvent[] {
  const seen = new Set<number>();
  const unique: CodeEvent[] = [];
  for (const event of events) {
    if (seen.has(event.seq)) continue;
    seen.add(event.seq);
    unique.push(event);
  }
  return unique.sort((a, b) => a.seq - b.seq);
}
