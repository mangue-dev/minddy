import { isCodeSessionFresh } from "./running-agents";
import type { CodeSession } from "./sessions";

function isWorking(session: CodeSession, now: number): boolean {
  return (session.status === "running" || session.status === "waiting_input") && isCodeSessionFresh(session, now);
}

/**
 * The conversation of `userId`'s already at work among `sessions`, if any:
 * Build opens it rather than a second agent in the same worktree.
 */
export function workingCodeSession(sessions: readonly CodeSession[], userId: string | null): CodeSession | null {
  const now = Date.now();
  return sessions.find((session) => session.owner.id === userId && isWorking(session, now)) ?? null;
}
