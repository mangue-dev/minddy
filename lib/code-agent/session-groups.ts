import { DATE_BUCKETS, dateBucket, type DateBucket } from "../date-buckets";
import { shownCodeStatus } from "./running-agents";
import type { CodeSession } from "./sessions";

/** How the Agents page arranges its conversations, as its menu lists them. */
export const CODE_SESSION_ARRANGEMENTS = ["status", "date", "project"] as const;
export type CodeSessionArrangement = (typeof CODE_SESSION_ARRANGEMENTS)[number];

/** The arrangement last picked, on the account (`user_metadata`), so it follows the person everywhere. */
export const CODE_SESSION_ARRANGEMENT_META_KEY = "code_sessions_arrangement";

export function resolveCodeSessionArrangement(meta: Record<string, unknown> | null | undefined): CodeSessionArrangement {
  const value = meta?.[CODE_SESSION_ARRANGEMENT_META_KEY];
  return CODE_SESSION_ARRANGEMENTS.find((arrangement) => arrangement === value) ?? "status";
}

/** The conversations the person pinned, shown above every group, and the others; each keeps its order. */
export function splitPinnedCodeSessions(sessions: readonly CodeSession[]): { pinned: CodeSession[]; others: CodeSession[] } {
  return {
    pinned: sessions.filter((session) => session.pinnedAt),
    others: sessions.filter((session) => !session.pinnedAt),
  };
}

/** What a conversation expects of its owner now, in the order the list shows it (MIN-1234). */
export const CODE_SESSION_GROUPS = ["waiting", "running", "earlier"] as const;
export type CodeSessionGroupKey = (typeof CODE_SESSION_GROUPS)[number];

export interface CodeSessionGroup<Key extends string = CodeSessionGroupKey> {
  key: Key;
  sessions: CodeSession[];
}

/**
 * The conversations by what they expect: an answer or a look at how they
 * ended (MIN-1300), nothing while the agent works, or nothing any more. Each keeps the order it came in, latest first,
 * and a group without any is left out. A working session its computer no
 * longer reports reads as ended, as its row says.
 */
export function groupCodeSessions(sessions: readonly CodeSession[], now: number): CodeSessionGroup[] {
  const groups: Record<CodeSessionGroupKey, CodeSession[]> = { waiting: [], running: [], earlier: [] };
  for (const session of sessions) {
    const status = shownCodeStatus(session, now);
    groups[status === "running" ? "running" : status === "waiting_input" || session.unread ? "waiting" : "earlier"].push(session);
  }
  return CODE_SESSION_GROUPS.flatMap((key) => (groups[key].length > 0 ? [{ key, sessions: groups[key] }] : []));
}

/** The conversations by the day of their last activity, which their rows show. */
export function groupCodeSessionsByDate(sessions: readonly CodeSession[], now: number): CodeSessionGroup<DateBucket>[] {
  const today = new Date(now);
  return DATE_BUCKETS.flatMap((key) => {
    const kept = sessions.filter((session) => dateBucket(session.updatedAt, today) === key);
    return kept.length > 0 ? [{ key, sessions: kept }] : [];
  });
}

/** The group of the conversations without a project (MIN-1308), which no project id equals. */
export const NO_PROJECT_GROUP = "no-project";

/** The conversations by project id, the project worked on last first. */
export function groupCodeSessionsByProject(sessions: readonly CodeSession[]): CodeSessionGroup<string>[] {
  const groups = new Map<string, CodeSession[]>();
  for (const session of sessions) {
    const key = session.projectId ?? NO_PROJECT_GROUP;
    const group = groups.get(key);
    if (group) group.push(session);
    else groups.set(key, [session]);
  }
  return [...groups].map(([key, kept]) => ({ key, sessions: kept }));
}

/** Conversations a group shows before "Show more". */
export const CODE_SESSION_GROUP_LIMIT = 6;

/** The first conversations of a group; the open one takes the last place when it comes later. */
export function cappedCodeSessions(sessions: readonly CodeSession[], activeId: string | null): readonly CodeSession[] {
  if (sessions.length <= CODE_SESSION_GROUP_LIMIT) return sessions;
  const active = sessions.slice(CODE_SESSION_GROUP_LIMIT).find((session) => session.id === activeId);
  return active
    ? [...sessions.slice(0, CODE_SESSION_GROUP_LIMIT - 1), active]
    : sessions.slice(0, CODE_SESSION_GROUP_LIMIT);
}
