import { shownCodeStatus } from "./running-agents";
import type { CodeSession } from "./sessions";

/** What a conversation expects of its owner now, in the order the list shows it (MIN-1234). */
export const CODE_SESSION_GROUPS = ["waiting", "running", "earlier"] as const;
export type CodeSessionGroupKey = (typeof CODE_SESSION_GROUPS)[number];

export interface CodeSessionGroup {
  key: CodeSessionGroupKey;
  sessions: CodeSession[];
}

/**
 * The conversations by what they expect: an answer, nothing while the agent
 * works, or nothing any more. Each keeps the order it came in, latest first,
 * and a group without any is left out. A working session its computer no
 * longer reports reads as ended, as its row says.
 */
export function groupCodeSessions(sessions: readonly CodeSession[], now: number): CodeSessionGroup[] {
  const groups: Record<CodeSessionGroupKey, CodeSession[]> = { waiting: [], running: [], earlier: [] };
  for (const session of sessions) {
    const status = shownCodeStatus(session, now);
    groups[status === "waiting_input" ? "waiting" : status === "running" ? "running" : "earlier"].push(session);
  }
  return CODE_SESSION_GROUPS.flatMap((key) => (groups[key].length > 0 ? [{ key, sessions: groups[key] }] : []));
}
