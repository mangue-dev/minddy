"use client";

import { useCallback, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { resolveRef } from "./app-urls";
import { useAuthOptional } from "./auth-context";
import { defaultCodeCli, readCodeCliPreference } from "./code-agent/cli-preference";
import type { CodeStartFailure } from "./code-agent/desktop";
import { isCodeSessionFresh } from "./code-agent/running-agents";
import type { CodeSession } from "./code-agent/sessions";
import { startCodeSession } from "./code-agent/start-session";
import { useCodeBridge } from "./code-agent/use-code-desktop";
import { fetchIssueCodeSessions } from "./code-sessions-api";
import { issueCodeSessionsQueryKey } from "./query-keys";

/** What the issue panel's Code tab shows. */
export type IssueCodeView =
  | { kind: "list" }
  /** Build is starting the agent. */
  | { kind: "starting" }
  /** The composer of a new conversation; `build` when it stands in for a Build that could not start alone. */
  | { kind: "new"; build: boolean; message?: string; problem?: { reason: CodeStartFailure; message?: string } }
  | { kind: "chat"; sessionId: string };

/** What Build needs from its issue. */
export interface IssueBuildTarget {
  issueId: string;
  projectId: string;
  /** The branch its worktree gets the first time. */
  branch: string;
  prompt: string;
  /** Called once the agent took the prompt. */
  onStarted: () => void;
}

const LIST: IssueCodeView = { kind: "list" };

/**
 * The code agent conversations of an open issue (MIN-1132) and what its Code
 * tab shows. Every member's conversations are listed; starting one needs the
 * desktop app and write access to the project. The tab shows there, and
 * elsewhere once the issue has a conversation to read.
 *
 * `build` starts an agent on the issue in one go. When it cannot (no CLI,
 * no repository folder, a failed start), the composer takes over with the
 * prompt and the reason. An agent of this account already at work on the
 * issue is shown instead: two would edit the same worktree.
 */
export function useIssueCodeSessions({ issueId, open, canWrite, requested = null }: {
  /** Null for a viewer who may not read conversations. */
  issueId: string | null;
  open: boolean;
  canWrite: boolean;
  /** The conversation a link opens, by id or short code (`codeSessionHref`). */
  requested?: string | null;
}) {
  const bridge = useCodeBridge();
  const userId = useAuthOptional()?.user?.id ?? null;
  const client = useQueryClient();
  const [held, setHeld] = useState<{ issueId: string; requested: string | null; view: IssueCodeView } | null>(null);
  const building = useRef(false);

  const query = useQuery({
    queryKey: issueCodeSessionsQueryKey(issueId ?? ""),
    queryFn: () => fetchIssueCodeSessions(issueId!),
    enabled: open && issueId !== null,
  });

  const sessions = query.data;
  // A link shows its conversation until the person moves elsewhere in the tab.
  const linked = resolveRef(requested, sessions);
  const view: IssueCodeView = held && held.issueId === issueId && held.requested === requested ? held.view
    : linked ? { kind: "chat", sessionId: linked.id } : LIST;
  const setView = useCallback((next: IssueCodeView) => {
    if (issueId) setHeld({ issueId, requested, view: next });
  }, [issueId, requested]);

  const build = useCallback(async (target: IssueBuildTarget) => {
    if (!bridge || building.current) return;
    building.current = true;
    const { issueId: builtId, projectId } = target;
    // The panel may have moved on to another issue, or to another conversation.
    const show = (next: IssueCodeView) => setHeld((current) =>
      (current?.issueId === builtId && current.view.kind === "starting" ? { ...current, view: next } : current));
    const compose = (problem?: { reason: CodeStartFailure; message?: string }) =>
      show({ kind: "new", build: true, message: target.prompt, ...(problem ? { problem } : {}) });
    setHeld({ issueId: builtId, requested, view: { kind: "starting" } });
    try {
      const sessions = await client.fetchQuery({
        queryKey: issueCodeSessionsQueryKey(builtId), queryFn: () => fetchIssueCodeSessions(builtId),
      });
      const working = sessions.find((session) => session.owner.id === userId && isWorking(session, Date.now()));
      if (working) return show({ kind: "chat", sessionId: working.id });

      const [statuses, repo] = await Promise.all([bridge.clis({ refresh: false }), bridge.repo(projectId)]);
      const cli = defaultCodeCli(statuses, readCodeCliPreference());
      const status = statuses.find((candidate) => candidate.cli === cli);
      // The composer says what is missing and offers the fix.
      if (!cli || !status || status.signedIn === false || !repo) return compose();

      const result = await startCodeSession(bridge, {
        projectId, origin: "issue", issueId: builtId, branch: target.branch, cli, cliVersion: status.version ?? null,
        model: null, effort: null, message: target.prompt,
      });
      if (!result.ok) return compose({ reason: result.reason, message: result.message });
      target.onStarted();
      show({ kind: "chat", sessionId: result.sessionId });
      void client.invalidateQueries({ queryKey: issueCodeSessionsQueryKey(builtId) });
    } catch (error) {
      compose({ reason: "failed", message: error instanceof Error ? error.message : String(error) });
    } finally {
      building.current = false;
    }
  }, [bridge, client, userId, requested]);

  const canStart = bridge !== null && canWrite && issueId !== null;
  return {
    sessions,
    loading: query.isPending,
    failed: query.isError,
    canStart,
    visible: canStart || (sessions?.length ?? 0) > 0,
    view,
    setView,
    build,
  };
}

function isWorking(session: CodeSession, now: number): boolean {
  return (session.status === "running" || session.status === "waiting_input") && isCodeSessionFresh(session, now);
}

export type IssueCodeSessionsState = ReturnType<typeof useIssueCodeSessions>;
