"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { useAuthOptional } from "./auth-context";
import { createCodeComposerMemory } from "./code-agent/composer-memory";
import type { CodeStartFailure } from "./code-agent/desktop";
import type { CodeDraft } from "./code-agent/code-draft";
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
  /**
   * The composer of a new conversation; `draft` is one Build prepared on a
   * record, with its message for the person to send. `seed` tells two
   * preparations of the same record apart, so each writes its message.
   */
  | { kind: "new"; draft?: {
      draft: CodeDraft; seed: number; problem?: { reason: CodeStartFailure; message?: string };
    } }
  /**
   * A conversation, by id, or by the short code of a link; `pending` is the
   * message it was just started with, `draft` the one Build wrote in its
   * composer.
   */
  | { kind: "chat"; sessionId: string; pending?: CodePendingMessage; draft?: { message: string; seed: number } };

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
   * Prepares a conversation on a record (MIN-1206): the composer opens with
   * its message, which the person reviews and sends. One of theirs already
   * at work in that worktree opens instead, with the message in its
   * composer, since two agents would edit the same files.
   */
  const seeds = useRef(0);
  const openDraft = useCallback(async (draft: CodeDraft) => {
    // Read here: the click that mounts the panel comes before `bridge` is set.
    if (!getDesktopBridge()?.code) return;
    const seed = ++seeds.current;
    // Asked again from the record: its message, not what was left in the composer.
    composerMemory.drafts.delete(`new:${draft.key}`);
    if (draft.origin === "free") setNewProjectId(draft.projectId);
    // A fork's branch is not in this repository: the composer says so.
    setView({ kind: "new", draft: { draft, seed, ...(draft.fromFork ? { problem: { reason: "fork" } } : {}) } });
    if (draft.fromFork || draft.origin === "free") return;
    // An issue's conversations share its worktree, a pull request of an issue included.
    const shared = await (draft.issueId
      ? fetchIssueCodeSessions(draft.issueId)
      : fetchMyCodeSessions().then((mine) => mine.filter((session) => session.pullRequestId === draft.pullRequestId))
    ).catch(() => []);
    const working = workingCodeSession(shared, userId);
    if (!working) return;
    if (draft.message) composerMemory.drafts.delete(`session:${working.id}`);
    // The person may have moved on, or started typing in another conversation.
    setView((current) => (current?.kind === "new" && current.draft?.seed === seed
      ? { kind: "chat", sessionId: working.id, ...(draft.message ? { draft: { message: draft.message, seed } } : {}) }
      : current));
  }, [userId, composerMemory]);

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
    /** The project picked for a new conversation, kept while the mode is hidden. */
    newProjectId,
    setNewProjectId,
    composerMemory,
    started,
    openDraft,
  };
}

export type MyCodeSessionsState = ReturnType<typeof useMyCodeSessions>;
