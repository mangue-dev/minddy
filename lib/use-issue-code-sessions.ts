"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { resolveRef } from "./app-urls";
import { useOptionalAssistantPanelActions } from "./assistant-panel-context";
import { useAuthOptional } from "./auth-context";
import type { CodeStartFailure } from "./code-agent/desktop";
import { codePendingMessage, seedCodeSession, type CodePendingMessage } from "./code-agent/pending-message";
import { quickStartCodeSession } from "./code-agent/quick-start";
import { useCodeBridge } from "./code-agent/use-code-desktop";
import { useCodeMachines } from "./code-agent/use-code-machines";
import { fetchIssueCodeSessions } from "./code-sessions-api";
import { issueCodeSessionsQueryKey } from "./query-keys";

/** What the issue panel's Code tab shows; conversations themselves open in the assistant. */
export type IssueCodeView =
  /** The issue's conversations, over the composer of a new one. */
  | { kind: "list" }
  /** Build is starting the agent with its prompt. */
  | { kind: "starting"; pending: CodePendingMessage }
  /** The list, with the prompt of a Build that could not start alone waiting in the composer. */
  | { kind: "new"; build: boolean; message?: string; problem?: { reason: CodeStartFailure; message?: string } };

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
 * tab shows: every member's conversations, over the composer of a new one.
 * A conversation opens in the assistant's Code mode, where the viewer's own
 * are also in the history. Starting one needs the desktop app and write
 * access to the project. The tab shows there; elsewhere, once the issue has a
 * conversation to read, or while a computer of the viewer can run an agent
 * (MIN-1200), from which its conversations are driven.
 *
 * `build` starts an agent on the issue in one go. When it cannot (no CLI,
 * no repository folder, a failed start), the composer takes over with the
 * prompt and the reason. An agent of this account already at work on the
 * issue is opened instead: two would edit the same worktree.
 */
export function useIssueCodeSessions({ issueId, open, canWrite, requested = null }: {
  /** Null for a viewer who may not read conversations. */
  issueId: string | null;
  open: boolean;
  canWrite: boolean;
  /** The conversation a link names, by id or short code: it opens in the assistant. */
  requested?: string | null;
}) {
  const bridge = useCodeBridge();
  const userId = useAuthOptional()?.user?.id ?? null;
  const client = useQueryClient();
  const assistant = useOptionalAssistantPanelActions();
  const machines = useCodeMachines({ enabled: open && bridge === null && canWrite && issueId !== null });
  const [held, setHeld] = useState<{ issueId: string; view: IssueCodeView } | null>(null);
  const building = useRef(false);

  const query = useQuery({
    queryKey: issueCodeSessionsQueryKey(issueId ?? ""),
    queryFn: () => fetchIssueCodeSessions(issueId!),
    enabled: open && issueId !== null,
  });

  const sessions = query.data;
  const view: IssueCodeView = held && held.issueId === issueId ? held.view : LIST;
  const setView = useCallback((next: IssueCodeView) => {
    if (issueId) setHeld({ issueId, view: next });
  }, [issueId]);

  /** Opens a conversation in the assistant, with the message it was just started with. */
  const openSession = useCallback((sessionId: string, pending?: CodePendingMessage) => {
    assistant?.open({ codeSessionId: sessionId, ...(pending ? { codePending: pending } : {}) });
  }, [assistant]);

  // A link to one of the issue's conversations opens it once, in the assistant.
  const opened = useRef<string | null>(null);
  const linked = resolveRef(requested, sessions);
  useEffect(() => {
    if (!open || !linked || opened.current === linked.id) return;
    opened.current = linked.id;
    openSession(linked.id);
  }, [open, linked, openSession]);

  const build = useCallback(async (target: IssueBuildTarget) => {
    if (!bridge || building.current) return;
    building.current = true;
    const { issueId: builtId, projectId } = target;
    // The panel may have moved on to another issue meanwhile.
    const show = (next: IssueCodeView) => setHeld((current) =>
      (current?.issueId === builtId && current.view.kind === "starting" ? { ...current, view: next } : current));
    const pending = codePendingMessage(target.prompt);
    setHeld({ issueId: builtId, view: { kind: "starting", pending } });
    const result = await quickStartCodeSession(bridge, {
      projectId, origin: "issue", issueId: builtId, branch: target.branch, message: target.prompt,
    }, {
      userId,
      worktreeSessions: () => client.fetchQuery({
        queryKey: issueCodeSessionsQueryKey(builtId), queryFn: () => fetchIssueCodeSessions(builtId),
      }),
    });
    building.current = false;
    if (result.kind === "compose") {
      show({ kind: "new", build: true, message: target.prompt, ...(result.problem ? { problem: result.problem } : {}) });
      return;
    }
    show(LIST);
    if (result.kind === "started") {
      target.onStarted();
      seedCodeSession(client, result.session);
      void client.invalidateQueries({ queryKey: issueCodeSessionsQueryKey(builtId) });
      openSession(result.sessionId, pending);
      return;
    }
    openSession(result.sessionId);
  }, [bridge, client, userId, openSession]);

  const canStart = bridge !== null && canWrite && issueId !== null;
  /** Reads the list again, after a conversation started from the composer. */
  const refresh = useCallback(
    () => client.invalidateQueries({ queryKey: issueCodeSessionsQueryKey(issueId ?? "") }),
    [client, issueId],
  );
  return {
    sessions,
    loading: query.isPending,
    failed: query.isError,
    canStart,
    /** Outside the desktop app: a computer of the viewer can run an agent, so conversations can be driven from here. */
    machineAvailable: bridge === null && machines.available,
    visible: canStart || (sessions?.length ?? 0) > 0 || (canWrite && issueId !== null && machines.available),
    view,
    setView,
    openSession,
    build,
    refresh,
  };
}

export type IssueCodeSessionsState = ReturnType<typeof useIssueCodeSessions>;
