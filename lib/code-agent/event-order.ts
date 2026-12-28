import type { CodeEvent } from "./events";

/**
 * Events in `seq` order, a repeated `seq` keeping its first event. A list
 * already in order comes back as it is: the chat orders the whole
 * conversation several times on each event.
 */
export function orderedCodeEvents(events: readonly CodeEvent[]): readonly CodeEvent[] {
  if (events.every((event, index) => index === 0 || event.seq > events[index - 1].seq)) return events;
  // The sort is stable: of the events that share a `seq`, the first stays first.
  const sorted = [...events].sort((a, b) => a.seq - b.seq);
  return sorted.filter((event, index) => event.seq !== sorted[index - 1]?.seq);
}
