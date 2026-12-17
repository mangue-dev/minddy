"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { useAuthOptional } from "./auth-context";
import type { CodeStartFailure } from "./code-agent/desktop";
import { buildPullRequestPrompt, type CodePullRequestTarget } from "./code-agent/pull-request-target";
import { quickStartCodeSession } from "./code-agent/quick-start";
import { useCodeBridge } from "./code-agent/use-code-desktop";
import { fetchIssueCodeSessions, fetchMyCodeSessions } from "./code-sessions-api";
import { getDesktopBridge } from "./desktop/bridge";
import { useProjects } from "./projects-context";
import { issueCodeSessionsQueryKey, MY_CODE_SESSIONS_KEY } from "./query-keys";
import { capabilitiesForProject } from "./use-project-capabilities";

/** What the assistant's Code mode shows. */
export type MyCodeView =
  | { kind: "list" }
  /** The composer of a new conversation, on a pull request when its one-click start could not finish alone. */
  | { kind: "new"; pullRequest?: {
      target: CodePullRequestTarget; message: string; problem?: { reason: CodeStartFailure; message?: string };
    } }
  /** The agent is starting on a pull request. */
  | { kind: "starting"; pullRequestId: string }
  /** A conversation, by id, or by the short code of a link. */
  | { kind: "chat"; sessionId: string };

/**
 * The assistant's Code mode (MIN-1132): the viewer's own conversations on a
 * pull request or on no record at all, across projects. Those started from an
 * issue stay in that issue. A link also opens another member's conversation
 * here, without listing it.
 *
 * Starting one needs the desktop app and a project the viewer can write to.
 * Elsewhere the mode shows only when there is something to read.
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

  const listed = bridge !== null || (sessions?.length ?? 0) > 0;

  // With nothing to list, the mode opens on the composer.
  const view: MyCodeView = chosen ?? { kind: sessions?.length === 0 && canStart ? "new" : "list" };

  const started = useCallback((sessionId: string) => {
    setView({ kind: "chat", sessionId });
    void client.invalidateQueries({ queryKey: MY_CODE_SESSIONS_KEY });
  }, [client]);

  const starting = useRef(new Set<string>());
  /** Starts an agent on a pull request, or shows the one already at work in its worktree. */
  const startOnPullRequest = useCallback(async (target: CodePullRequestTarget) => {
    // Read here: the click that mounts the panel comes before `bridge` is set.
    const bridge = getDesktopBridge()?.code;
    if (!bridge) return;
    setView({ kind: "starting", pullRequestId: target.id });
    if (starting.current.has(target.id)) return;
    starting.current.add(target.id);
    const { issue } = target;
    const message = buildPullRequestPrompt(target);
    const result = await quickStartCodeSession(bridge, {
      projectId: target.projectId, origin: "pull_request", pullRequestId: target.id, issueId: issue?.id ?? null,
      branch: target.branch, fromFork: target.fromFork, message,
    }, {
      userId,
      worktreeSessions: async () => issue
        ? fetchIssueCodeSessions(issue.id)
        : (await fetchMyCodeSessions()).filter((session) => session.pullRequestId === target.id),
    });
    starting.current.delete(target.id);
    if (result.kind === "started") {
      void client.invalidateQueries({ queryKey: MY_CODE_SESSIONS_KEY });
      if (issue) void client.invalidateQueries({ queryKey: issueCodeSessionsQueryKey(issue.id) });
    }
    // The person may have moved on to another conversation.
    setView((current) => (current?.kind !== "starting" || current.pullRequestId !== target.id ? current
      : result.kind === "compose"
        ? { kind: "new", pullRequest: { target, message, ...(result.problem ? { problem: result.problem } : {}) } }
        : { kind: "chat", sessionId: result.sessionId }));
  }, [client, userId]);

  return {
    sessions,
    failed: query.isError,
    /** The projects a conversation can start in. */
    projects,
    allProjects,
    canStart,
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
