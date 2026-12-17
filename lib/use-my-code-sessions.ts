"use client";

import { useCallback, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { useAuthOptional } from "./auth-context";
import type { CodeStartFailure } from "./code-agent/desktop";
import { buildPullRequestPrompt, type CodePullRequestTarget } from "./code-agent/pull-request-target";
import { type CodePendingMessage, seedCodeSession } from "./code-agent/pending-message";
import { workingCodeSession } from "./code-agent/quick-start";
import type { CodeSession } from "./code-agent/sessions";
import { useCodeBridge } from "./code-agent/use-code-desktop";
import { useCodeMachines } from "./code-agent/use-code-machines";
import { fetchIssueCodeSessions, fetchMyCodeSessions } from "./code-sessions-api";
import { getDesktopBridge } from "./desktop/bridge";
import { useProjects } from "./projects-context";
import { MY_CODE_SESSIONS_KEY } from "./query-keys";
import { capabilitiesForProject } from "./use-project-capabilities";

/** What the assistant's Code mode shows. */
export type MyCodeView =
  /** The composer of a new conversation; on a pull request, prepared with its message for the person to send. */
  | { kind: "new"; pullRequest?: {
      target: CodePullRequestTarget; message: string; problem?: { reason: CodeStartFailure; message?: string };
    } }
  /** A conversation, by id, or by the short code of a link; `pending` is the message it was just started with. */
  | { kind: "chat"; sessionId: string; pending?: CodePendingMessage };

/**
 * The assistant's Code mode (MIN-1132): the viewer's own conversations on a
 * pull request or on no record at all, across projects. Those started from an
 * issue stay in that issue. A link also opens another member's conversation
 * here, without listing it.
 *
 * Starting one needs the desktop app and a project the viewer can write to.
 * Elsewhere the mode shows when there is something to read or a computer of
 * the viewer can run an agent (MIN-1200), and opens on the latest
 * conversation. The list itself lives in the header's conversations popover.
 */
export function useMyCodeSessions({ open }: { open: boolean }) {
  const bridge = useCodeBridge();
  const userId = useAuthOptional()?.user?.id ?? null;
  const client = useQueryClient();
  const { projects: allProjects } = useProjects();
  const [chosen, setView] = useState<MyCodeView | null>(null);

  const query = useQuery({
    queryKey: MY_CODE_SESSIONS_KEY,
    queryFn: fetchMyCodeSessions,
    enabled: open && userId !== null,
  });
  const sessions = query.data;
  const projects = useMemo(
    () => allProjects.filter((project) => capabilitiesForProject(project, userId).canWrite),
    [allProjects, userId],
  );
  const canStart = bridge !== null && projects.length > 0;
  const machines = useCodeMachines({ enabled: open && bridge === null });

  const listed = bridge !== null || (sessions?.length ?? 0) > 0 || machines.available;

  // The mode opens on the composer, or on the latest conversation for someone who only reads.
  const latest = sessions?.[0]?.id;
  const view: MyCodeView = chosen ?? (!canStart && latest ? { kind: "chat", sessionId: latest } : { kind: "new" });

  /** A conversation the composer started: the chat opens on it with its first message. */
  const started = useCallback((session: CodeSession, pending: CodePendingMessage) => {
    seedCodeSession(client, session);
    setView({ kind: "chat", sessionId: session.id, pending });
    void client.invalidateQueries({ queryKey: MY_CODE_SESSIONS_KEY });
  }, [client]);

  /**
   * Prepares an agent on a pull request: the composer opens with its message,
   * which the person reviews and sends. One of theirs already at work in that
   * worktree opens instead, since two agents would edit the same files.
   */
  const startOnPullRequest = useCallback(async (target: CodePullRequestTarget) => {
    // Read here: the click that mounts the panel comes before `bridge` is set.
    if (!getDesktopBridge()?.code) return;
    const message = buildPullRequestPrompt(target);
    // A fork's branch is not in this repository: the composer says so.
    setView({ kind: "new", pullRequest: { target, message, ...(target.fromFork ? { problem: { reason: "fork" } } : {}) } });
    if (target.fromFork) return;
    const { issue } = target;
    // A pull request of an issue works in that issue's worktree, shared by its conversations.
    const shared = await (issue
      ? fetchIssueCodeSessions(issue.id)
      : fetchMyCodeSessions().then((mine) => mine.filter((session) => session.pullRequestId === target.id))
    ).catch(() => []);
    const working = workingCodeSession(shared, userId);
    if (!working) return;
    // The person may have moved on, or started typing in another conversation.
    setView((current) => (current?.kind === "new" && current.pullRequest?.target.id === target.id
      ? { kind: "chat", sessionId: working.id } : current));
  }, [userId]);

  return {
    sessions,
    failed: query.isError,
    /** The projects a conversation can start in. */
    projects,
    allProjects,
    canStart,
    /** Outside the desktop app: a computer of the viewer can run an agent, so conversations can be driven from here. */
    machineAvailable: bridge === null && machines.available,
    /** There is a list to go to; false for someone who only reads a linked conversation. */
    listed,
    visible: listed || chosen?.kind === "chat",
    view,
    setView,
    started,
    startOnPullRequest,
  };
}

export type MyCodeSessionsState = ReturnType<typeof useMyCodeSessions>;
