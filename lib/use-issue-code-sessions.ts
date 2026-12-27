"use client";

import { useCallback, useEffect, useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { resolveRef } from "./app-urls";
import { useOptionalAssistantPanelActions } from "./assistant-panel-context";
import { workingSessionsPoll } from "./code-agent/code-activity";
import type { CodePendingMessage } from "./code-agent/pending-message";
import { useCodeBridge } from "./code-agent/use-code-desktop";
import { useCodeMachines } from "./code-agent/use-code-machines";
import { fetchIssueCodeSessions } from "./code-sessions-api";
import { issueCodeSessionsQueryKey } from "./query-keys";

/**
 * The code agent conversations of an open issue (MIN-1132) and what its Code
 * tab shows: every member's conversations, over the composer of a new one.
 * A conversation opens in the assistant's Code mode, where the viewer's own
 * are also in the history. Starting one needs write access to the project and
 * a machine that can run it: this computer's app, or any machine of the
 * viewer's online with a CLI, from any device (MIN-1212). Otherwise the tab
 * shows once the issue has a conversation to read.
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
  const machines = useCodeMachines({ enabled: open && canWrite && issueId !== null });

  const query = useQuery({
    queryKey: issueCodeSessionsQueryKey(issueId ?? ""),
    queryFn: () => fetchIssueCodeSessions(issueId!),
    enabled: open && issueId !== null,
    refetchInterval: (query) => workingSessionsPoll(query.state.data),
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

  // This computer's app, or any machine of the account online with a CLI (MIN-1212).
  const canStart = (bridge !== null || machines.available) && canWrite && issueId !== null;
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
    /** The viewer puts their own conversations on the issue, or takes them off it (MIN-1355). */
    canLink: canWrite && issueId !== null,
    visible: canStart || (sessions?.length ?? 0) > 0,
    openSession,
    refresh,
  };
}

export type IssueCodeSessionsState = ReturnType<typeof useIssueCodeSessions>;
