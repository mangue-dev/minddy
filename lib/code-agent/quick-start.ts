import type { DesktopCodeBridge } from "@/lib/desktop/bridge";
import { codePermissionModeForKind } from "./capabilities";
import {
  defaultCodeCli, readCodeCliPreference, readCodeModelPreference, readCodePermissionPreference,
} from "./cli-preference";
import { restoreCodeChoice } from "./model-options";
import type { CodeStartFailure } from "./desktop";
import { isCodeSessionFresh } from "./running-agents";
import type { CodeSession } from "./sessions";
import { startCodeSession, type CodeSessionStart } from "./start-session";

export type CodeQuickStartResult =
  | { kind: "started"; sessionId: string; session: CodeSession }
  /** An agent of this account is already at work there. */
  | { kind: "working"; sessionId: string }
  /** The composer takes over: it says what is missing and offers the fix. */
  | { kind: "compose"; problem?: { reason: CodeStartFailure; message?: string } };

function isWorking(session: CodeSession, now: number): boolean {
  return (session.status === "running" || session.status === "waiting_input") && isCodeSessionFresh(session, now);
}

/** The conversation of `userId`'s already at work among `sessions`, if any. */
export function workingCodeSession(sessions: readonly CodeSession[], userId: string | null): CodeSession | null {
  const now = Date.now();
  return sessions.find((session) => session.owner.id === userId && isWorking(session, now)) ?? null;
}

/**
 * Starts an agent in one click (MIN-1132), with the CLI last picked on this
 * computer and the model last used with it (`restoreCodeChoice`): Build on
 * an issue. `worktreeSessions` are the conversations sharing the worktree
 * it would work in. One of `userId`'s already at work there is returned
 * instead, since two agents would edit the same files.
 */
export async function quickStartCodeSession(
  bridge: DesktopCodeBridge,
  start: Omit<CodeSessionStart, "cli" | "cliVersion" | "model" | "effort" | "permissionMode">,
  { userId, worktreeSessions }: { userId: string | null; worktreeSessions: () => Promise<CodeSession[]> },
): Promise<CodeQuickStartResult> {
  // Nothing to look up: the branch is not in this repository.
  if (start.fromFork) return { kind: "compose", problem: { reason: "fork" } };
  try {
    const working = workingCodeSession(await worktreeSessions(), userId);
    if (working) return { kind: "working", sessionId: working.id };

    const [statuses, repo] = await Promise.all([bridge.clis({ refresh: false }), bridge.repo(start.projectId)]);
    const cli = defaultCodeCli(statuses, readCodeCliPreference());
    const status = statuses.find((candidate) => candidate.cli === cli);
    if (!cli || !status || status.signedIn === false || !repo) return { kind: "compose" };

    // The model last used with this CLI here, when it still declares it.
    const capabilities = await bridge.capabilities(cli, start.projectId).catch(() => null);
    const choice = restoreCodeChoice(capabilities, readCodeModelPreference(cli));
    // The kind of permission mode last picked here, as this CLI names it.
    const kind = readCodePermissionPreference();
    const permissionMode = kind ? codePermissionModeForKind(capabilities, kind)?.id ?? null : null;
    const result = await startCodeSession(bridge, {
      ...start, cli, cliVersion: status.version ?? null, ...choice, permissionMode,
    });
    return result.ok
      ? { kind: "started", sessionId: result.sessionId, session: result.session }
      : { kind: "compose", problem: { reason: result.reason, message: result.message } };
  } catch (error) {
    return { kind: "compose", problem: { reason: "failed", message: error instanceof Error ? error.message : String(error) } };
  }
}
