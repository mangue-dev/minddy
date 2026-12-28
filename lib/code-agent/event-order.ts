import type { CodeEvent } from "./events";

/**
 * Events in `seq` order, a repeated `seq` keeping its first event. A list
 * already in order comes back as it is: the chat orders the whole
 * conversation several times on each event.
 */
export function orderedCodeEvents(events: readonly CodeEvent[]): readonly CodeEvent[] {
  if (events.every((event, index) => index === 0 || event.seq > events[index - 1].seq)) return events;
  const seen = new Set<number>();
  const unique: CodeEvent[] = [];
  for (const event of events) {
    if (seen.has(event.seq)) continue;
    seen.add(event.seq);
    unique.push(event);
  }
  return unique.sort((a, b) => a.seq - b.seq);
}
