import type { ToolCallItem } from "./tool-call-view";

export type WorkEvent<T> = {
  key: string;
  /** `block`: something that stands on its own among the work, such as a sub-agent. It joins no group. */
  kind: "text" | "action" | "block";
  content: T;
  count?: number;
  active?: boolean;
  /** Tool calls represented by this event, used for an accurate group heading. */
  toolCalls?: ToolCallItem[];
  /** Changes when a new one-time credential needs to be shown. Contains call IDs only. */
  revealKey?: string;
};

export function workEventsRevealKey<T>(events: WorkEvent<T>[]): string | undefined {
  const keys = events.flatMap((event) => event.revealKey ? [event.revealKey] : []);
  return keys.length > 0 ? JSON.stringify(keys) : undefined;
}

/**
 * Where a turn says that the agent is thinking, so that something always moves
 * while it works. `step`: in the last step of the work, whose actions are all
 * done and whose heading it takes. `line`: alone at the end of the turn, at its
 * start and under text. That line sits below the work whether the text turns
 * out to be the answer or more work, so it stays the same element. `null` while
 * an action or a block at the end runs, or when the agent is not working.
 */
export function thinkingPlace<T>(
  events: readonly WorkEvent<T>[],
  { working, answering }: { working: boolean; answering: boolean },
): "step" | "line" | null {
  if (!working) return null;
  if (answering) return "line";
  const afterBlocks = events.findLastIndex((event) => event.kind !== "block") + 1;
  if (events.slice(afterBlocks).some((event) => event.active)) return null;
  if (events.at(-1)?.kind !== "action") return "line";
  return isLastStepRunning(events) ? null : "step";
}

function isLastStepRunning<T>(events: readonly WorkEvent<T>[]): boolean {
  for (const event of events.toReversed()) {
    if (event.kind !== "action") return false;
    if (event.active) return true;
  }
  return false;
}

/** Keep narration visible and combine every consecutive action, regardless of type. */
export function groupWorkEvents<T>(events: WorkEvent<T>[]) {
  const groups: { key: string; events: WorkEvent<T>[]; count: number; active: boolean }[] = [];
  for (const event of events) {
    const previous = groups.at(-1);
    if (event.kind === "action" && previous?.events[0].kind === "action") {
      previous.events.push(event);
      previous.count += event.count ?? 1;
      previous.active ||= event.active ?? false;
    } else {
      groups.push({
        key: event.key,
        events: [event],
        count: event.kind === "action" ? event.count ?? 1 : 0,
        active: event.active ?? false,
      });
    }
  }
  return groups;
}
