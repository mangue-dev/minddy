"use client";

import { useCallback, useEffect, useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { resolveRef } from "./app-urls";
import { useOptionalAssistantPanelActions } from "./assistant-panel-context";
import type { CodePendingMessage } from "./code-agent/pending-message";
import { useCodeBridge } from "./code-agent/use-code-desktop";
import { useCodeMachines } from "./code-agent/use-code-machines";
import { fetchIssueCodeSessions } from "./code-sessions-api";
import { issueCodeSessionsQueryKey } from "./query-keys";

/**
 * The code agent conversations of an open issue (MIN-1132) and what its Code
 * tab shows: every member's conversations, over the composer of a new one.
 * A conversation opens in the assistant's Code mode, where the viewer's own
 * are also in the history. Starting one needs the desktop app and write
 * access to the project. The tab shows there; elsewhere, once the issue has a
 * conversation to read, or while a computer of the viewer can run an agent
 * (MIN-1200), from which its conversations are driven.
 *
 * Build prepares a conversation on the issue in the assistant's Code mode
 * (MIN-1206, `use-issue-build.tsx`).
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
  const client = useQueryClient();
  const assistant = useOptionalAssistantPanelActions();
  const machines = useCodeMachines({ enabled: open && bridge === null && canWrite && issueId !== null });

  const query = useQuery({
    queryKey: issueCodeSessionsQueryKey(issueId ?? ""),
    queryFn: () => fetchIssueCodeSessions(issueId!),
    enabled: open && issueId !== null,
  });

  const sessions = query.data;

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
    openSession,
    refresh,
  };
}

export type IssueCodeSessionsState = ReturnType<typeof useIssueCodeSessions>;
