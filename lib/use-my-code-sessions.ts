"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { useAuthOptional } from "./auth-context";
import { createCodeComposerMemory } from "./code-agent/composer-memory";
import type { CodeStartFailure } from "./code-agent/desktop";
import type { CodeDraft } from "./code-agent/code-draft";
import { type CodePendingMessage, seedCodeSession } from "./code-agent/pending-message";
import { workingCodeSession } from "./code-agent/quick-start";
import type { CodeSession, CodeTurnKind } from "./code-agent/sessions";
import { codeProjects } from "./code-agent/use-code-projects";
import { fetchIssueCodeSessions, fetchMyCodeSessions } from "./code-sessions-api";
import { useProjects } from "./projects-context";
import { MY_CODE_SESSIONS_KEY, issueCodeSessionsQueryKey } from "./query-keys";

/** What the assistant's Code mode shows. */
export type MyCodeView =
  /**
   * The composer of a new conversation; `draft` is one Build prepared on a
   * record, with its message for the person to send. `seed` tells two
   * preparations of the same record apart, so each writes its message.
   */
  | { kind: "new"; draft?: {
      draft: CodeDraft; seed: number; problem?: { reason: CodeStartFailure; message?: string };
      /** Send the draft's message now: no agent of the person's works in its worktree. */
      autoSend?: boolean;
    } }
  /**
   * A conversation, by id, or by the short code of a link; `pending` is the
   * message it was just started with, `draft` the one Build wrote in its
   * composer.
   */
  | { kind: "chat"; sessionId: string; pending?: CodePendingMessage;
    draft?: { message: string; seed: number; turnKind: CodeTurnKind | null } };

/**
 * The assistant's Code mode (MIN-1132): the viewer's own conversations on a
 * pull request or on no record at all, across projects. Those started from an
 * issue stay in that issue. A link also opens another member's conversation
 * here, without listing it.
 *
 * The mode shows for anyone with a project they can write to, whether or not
 * a computer can run the agent now (MIN-1214): its composer then says that
 * none is connected or online, and offers to add one. Without such a
 * project, it shows when there is something to read, and opens on the
 * latest conversation. The list itself lives in the header's conversations popover.
 */
export function useMyCodeSessions({ open }: { open: boolean }) {
  const userId = useAuthOptional()?.user?.id ?? null;
  const client = useQueryClient();
  const { projects: allProjects } = useProjects();
  const [chosen, setView] = useState<MyCodeView | null>(null);
  // What the mode keeps while Chat shows (MIN-1132): the project picked for a
  // new conversation, and each composer's draft and start in flight.
  const [newProjectId, setNewProjectId] = useState<string | null>(null);
  const [composerMemory] = useState(createCodeComposerMemory);

  const query = useQuery({
    queryKey: MY_CODE_SESSIONS_KEY,
    queryFn: fetchMyCodeSessions,
    enabled: open && userId !== null,
  });
  const sessions = query.data;
  const projects = useMemo(() => codeProjects(allProjects, userId), [allProjects, userId]);
  // The composer itself says when no computer can run the agent (MIN-1214).
  const canStart = projects.length > 0;

  const listed = canStart || (sessions?.length ?? 0) > 0;

  // The mode opens on the composer, or on the latest conversation for someone who only reads.
  const latest = sessions?.[0]?.id;
  const view: MyCodeView = chosen ?? (!canStart && latest ? { kind: "chat", sessionId: latest } : { kind: "new" });

  /** A conversation the composer started: the chat opens on it with its first message. */
  const started = useCallback((session: CodeSession, pending: CodePendingMessage) => {
    seedCodeSession(client, session);
    setView({ kind: "chat", sessionId: session.id, pending });
    void client.invalidateQueries({ queryKey: MY_CODE_SESSIONS_KEY });
    // Started on an issue, from its Code tab or Build: the tab lists it.
    if (session.issueId) void client.invalidateQueries({ queryKey: issueCodeSessionsQueryKey(session.issueId) });
  }, [client]);

  /**
   * Prepares a conversation on a record (MIN-1206): the composer opens with
   * its message, which the person reviews and sends. One of theirs already
   * at work in that worktree opens instead, with the message in its
   * composer, since two agents would edit the same files.
   */
  const seeds = useRef(0);
  const openDraft = useCallback(async (draft: CodeDraft) => {
    const seed = ++seeds.current;
    // Asked again from the record: its message, not what was left in the composer.
    composerMemory.drafts.delete(`new:${draft.key}`);
    if (draft.origin === "free") setNewProjectId(draft.projectId);
    // A fork's branch is not in this repository: the composer says so.
    setView({ kind: "new", draft: { draft, seed, ...(draft.fromFork ? { problem: { reason: "fork" } } : {}) } });
    // Sent only once no agent of the person's is known to work in the same
    // worktree: until that is read, the composer just shows the message.
    const sendNow = () => {
      if (!draft.autoSend || !draft.message.trim() || draft.fromFork) return;
      setView((current) => (current?.kind === "new" && current.draft?.seed === seed
        ? { kind: "new", draft: { ...current.draft, autoSend: true } }
        : current));
    };
    if (draft.fromFork || draft.origin === "free") {
      sendNow();
      return;
    }
    // An issue's conversations share its worktree, a pull request of an issue included.
    const shared = await (draft.issueId
      ? fetchIssueCodeSessions(draft.issueId)
      : fetchMyCodeSessions().then((mine) => mine.filter((session) => session.pullRequestId === draft.pullRequestId))
    ).catch(() => []);
    const working = workingCodeSession(shared, userId);
    if (!working) {
      sendNow();
      return;
    }
    if (draft.message) composerMemory.drafts.delete(`session:${working.id}`);
    // The person may have moved on, or started typing in another conversation.
    setView((current) => (current?.kind === "new" && current.draft?.seed === seed
      ? { kind: "chat", sessionId: working.id,
        ...(draft.message ? { draft: { message: draft.message, seed, turnKind: draft.turnKind } } : {}) }
      : current));
  }, [userId, composerMemory]);

  return {
    sessions,
    failed: query.isError,
    /** The projects a conversation can start in. */
    projects,
    allProjects,
    /** A new conversation can be written: there is a project to write to. */
    canStart,
    /** There is a list to go to; false for someone who only reads a linked conversation. */
    listed,
    visible: listed || chosen?.kind === "chat",
    view,
    setView,
    /** The project picked for a new conversation, kept while the mode is hidden. */
    newProjectId,
    setNewProjectId,
    composerMemory,
    started,
    openDraft,
  };
}

export type MyCodeSessionsState = ReturnType<typeof useMyCodeSessions>;
