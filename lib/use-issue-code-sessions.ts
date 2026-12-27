"use client";

import { useCallback, useEffect, useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { resolveRef } from "./app-urls";
import { useOptionalAssistantPanelActions } from "./assistant-panel-context";
import { workingSessionsPoll } from "./code-agent/code-activity";
import type { CodePendingMessage } from "./code-agent/pending-message";
import { fetchIssueCodeSessions } from "./code-sessions-api";
import { issueCodeSessionsQueryKey } from "./query-keys";

/**
 * The code agent conversations of an open issue (MIN-1132) and what its Code
 * tab shows: every member's conversations, over the composer of a new one.
 * A conversation opens in the assistant's Code mode, where the viewer's own
 * are also in the history. Whoever writes in the project always has the tab
 * (MIN-1355): without a computer to run an agent, its composer says so and
 * offers to add one. A reader has it once the issue has a conversation.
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
  const client = useQueryClient();
  const assistant = useOptionalAssistantPanelActions();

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

  const contributes = canWrite && issueId !== null;
  /** Reads the list again, after a conversation started from the composer. */
  const refresh = useCallback(
    () => client.invalidateQueries({ queryKey: issueCodeSessionsQueryKey(issueId ?? "") }),
    [client, issueId],
  );
  return {
    sessions,
    loading: query.isPending,
    failed: query.isError,
    /** The viewer starts conversations on the issue, and links or unlinks their own (MIN-1355). */
    canWrite: contributes,
    visible: contributes || (sessions?.length ?? 0) > 0,
    openSession,
    refresh,
  };
}

export type IssueCodeSessionsState = ReturnType<typeof useIssueCodeSessions>;
