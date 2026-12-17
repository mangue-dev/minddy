import type { DesktopCodeBridge } from "@/lib/desktop/bridge";
import { defaultCodeCli, readCodeCliPreference } from "./cli-preference";
import type { CodeStartFailure } from "./desktop";
import { isCodeSessionFresh } from "./running-agents";
import type { CodeSession } from "./sessions";
import { startCodeSession, type CodeSessionStart } from "./start-session";

export type CodeQuickStartResult =
  | { kind: "started"; sessionId: string }
  /** An agent of this account is already at work there. */
  | { kind: "working"; sessionId: string }
  /** The composer takes over: it says what is missing and offers the fix. */
  | { kind: "compose"; problem?: { reason: CodeStartFailure; message?: string } };

function isWorking(session: CodeSession, now: number): boolean {
  return (session.status === "running" || session.status === "waiting_input") && isCodeSessionFresh(session, now);
}

/**
 * Starts an agent in one click (MIN-1132), with the CLI last picked on this
 * computer and its default model: Build on an issue, and its counterpart on a
 * pull request. `worktreeSessions` are the conversations sharing the worktree
 * it would work in. One of `userId`'s already at work there is returned
 * instead, since two agents would edit the same files.
 */
export async function quickStartCodeSession(
  bridge: DesktopCodeBridge,
  start: Omit<CodeSessionStart, "cli" | "cliVersion" | "model" | "effort">,
  { userId, worktreeSessions }: { userId: string | null; worktreeSessions: () => Promise<CodeSession[]> },
): Promise<CodeQuickStartResult> {
  // Nothing to look up: the branch is not in this repository.
  if (start.fromFork) return { kind: "compose", problem: { reason: "fork" } };
  try {
    const now = Date.now();
    const working = (await worktreeSessions()).find((session) => session.owner.id === userId && isWorking(session, now));
    if (working) return { kind: "working", sessionId: working.id };

    const [statuses, repo] = await Promise.all([bridge.clis({ refresh: false }), bridge.repo(start.projectId)]);
    const cli = defaultCodeCli(statuses, readCodeCliPreference());
    const status = statuses.find((candidate) => candidate.cli === cli);
    if (!cli || !status || status.signedIn === false || !repo) return { kind: "compose" };

    const result = await startCodeSession(bridge, {
      ...start, cli, cliVersion: status.version ?? null, model: null, effort: null,
    });
    return result.ok
      ? { kind: "started", sessionId: result.sessionId }
      : { kind: "compose", problem: { reason: result.reason, message: result.message } };
  } catch (error) {
    return { kind: "compose", problem: { reason: "failed", message: error instanceof Error ? error.message : String(error) } };
  }
}
