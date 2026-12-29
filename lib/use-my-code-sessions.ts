"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { useAuthOptional } from "./auth-context";
import { useSeenCodeSessions, workingSessionsPoll } from "./code-agent/code-activity";
import { createCodeComposerMemory } from "./code-agent/composer-memory";
import type { CodeDraft } from "./code-agent/code-draft";
import { type CodePendingMessage, seedCodeSession } from "./code-agent/pending-message";
import { workingCodeSession } from "./code-agent/quick-start";
import type { CodeSession, CodeTurnKind } from "./code-agent/sessions";
import { useCodeProjectChoices } from "./code-agent/use-code-projects";
import { fetchIssueCodeSessions, fetchMyCodeSessions } from "./code-sessions-api";
import { useProjects } from "./projects-context";
import type { WorkflowUse } from "./workflow-prompt";
import { MY_CODE_SESSIONS_KEY, issueCodeSessionsQueryKey } from "./query-keys";

/** What the assistant's Code mode shows. */
export type MyCodeView =
  /**
   * The composer of a new conversation; `draft` is one Build prepared on a
   * record, with its message for the person to send. `seed` tells two
   * preparations of the same record apart, so each writes its message.
   */
  | { kind: "new"; draft?: {
      draft: CodeDraft; seed: number;
      /**
       * Send the draft's message now: no agent of the person's works on its issue or pull request.
       * "checking" while that is read: the message is about to leave, so the composer does not show it.
       */
      autoSend?: boolean | "checking";
    } }
  /**
   * A conversation, by id, or by the short code of a link; `pending` is the
   * message it was just started with, `draft` the one Build wrote in its
   * composer, `focus` that it was opened to write in it.
   */
  | { kind: "chat"; sessionId: string; pending?: CodePendingMessage; focus?: boolean;
    draft?: { message: string; seed: number; turnKind: CodeTurnKind | null };
    /** The panel of its side chats is open (MIN-1279), on one of them or on their list. */
    sideChats?: { sessionId: string | null } }
  /** The collection of workflows, on the Agents page alone (MIN-1284). */
  | { kind: "workflows" };

/**
 * The assistant's Code mode (MIN-1132) and the Agents page (MIN-1234): the
 * viewer's own conversations across projects, each surface with its own view.
 * A link also opens another member's conversation here, without listing it;
 * `initialSessionId` is the one the surface opens on, `initialView` what it
 * opens on without one.
 *
 * The mode shows for anyone signed in, with or without a project they can
 * write to (MIN-1308), and whether or not a computer can run the agent now
 * (MIN-1214): its composer then says that none is connected or online, and
 * offers to add one. The list itself lives in the header's conversations popover.
 */
export function useMyCodeSessions({ open, initialSessionId = null, initialView = null, resumeWorking = false }: {
  open: boolean;
  initialSessionId?: string | null;
  initialView?: MyCodeView | null;
  /** With nothing chosen yet on this page, opens on the person's latest conversation at work. */
  resumeWorking?: boolean;
}) {
  const user = useAuthOptional()?.user ?? null;
  const userId = user?.id ?? null;
  const client = useQueryClient();
  const { projects: allProjects, loading: projectsLoading } = useProjects();
  const [chosen, setView] = useState<MyCodeView | null>(
    () => (initialSessionId ? { kind: "chat", sessionId: initialSessionId } : initialView),
  );
  // What the mode keeps while Chat shows (MIN-1132): the project picked for a
  // new conversation (null for none, undefined until one is picked), and each
  // composer's draft and start in flight.
  const [newProjectId, setNewProjectId] = useState<string | null | undefined>(undefined);
  const [composerMemory] = useState(createCodeComposerMemory);

  const query = useQuery({
    queryKey: MY_CODE_SESSIONS_KEY,
    queryFn: fetchMyCodeSessions,
    enabled: open && userId !== null,
    refetchInterval: (query) => workingSessionsPoll(query.state.data),
  });
  const sessions = useSeenCodeSessions(query.data);
  const { writable: writableProjects, offered: projects } = useCodeProjectChoices();
  // The composer itself says when no computer can run the agent (MIN-1214).
  // While the projects load, it would open without one and switch after.
  const canStart = userId !== null && (!projectsLoading || projects.length > 0);

  const listed = canStart || (sessions?.length ?? 0) > 0;

  // Decided once, on the first list read: a conversation that starts working
  // later never takes the place of the composer. A page reloaded after a
  // launch opens on what was launched.
  const [resumed, setResumed] = useState<string | null | undefined>(undefined);
  if (resumeWorking && resumed === undefined && sessions) {
    setResumed((composerMemory.drafts.get("new:free") ? null : workingCodeSession(sessions, userId)?.id) ?? null);
  }

  const view: MyCodeView = chosen ?? (resumed ? { kind: "chat", sessionId: resumed } : { kind: "new" });

  /**
   * A conversation the composer started: the chat opens on it with its first
   * message, unless the person went to another one meanwhile, or to another
   * composer: a second launch made while the first starts is the one to show.
   * `seed` tells which composer sent it, none for the free one. Its repository
   * may have taken minutes to clone (MIN-1344).
   */
  const started = useCallback((session: CodeSession, pending: CodePendingMessage, seed?: number) => {
    seedCodeSession(client, session);
    setView((current) => {
      const composer = current ?? { kind: "new" as const };
      if (composer.kind !== "new" || composer.draft?.seed !== seed) return current;
      return { kind: "chat", sessionId: session.id, pending };
    });
    void client.invalidateQueries({ queryKey: MY_CODE_SESSIONS_KEY });
    // Started on an issue, from its Code tab or Build: the tab lists it.
    if (session.issueId) void client.invalidateQueries({ queryKey: issueCodeSessionsQueryKey(session.issueId) });
  }, [client]);

  // What the surface shows now, for a start that ends after its composer left; null once the surface is gone.
  const shown = useRef<MyCodeView | null>(null);
  useEffect(() => {
    shown.current = chosen;
    return () => {
      shown.current = null;
    };
  }, [chosen]);
  /**
   * The conversation that could not start is gone (MIN-1344). Opened from the
   * list meanwhile, it gives way to `composer`, the view it was sent from,
   * which holds its message and says why. False when it is not on screen.
   */
  const startFailed = useCallback((sessionId: string, composer: MyCodeView): boolean => {
    if (shown.current?.kind !== "chat" || shown.current.sessionId !== sessionId) return false;
    setView(composer.kind === "new" && composer.draft
      // Never sent a second time on its own.
      ? { kind: "new", draft: { ...composer.draft, autoSend: false } } : { kind: "new" });
    return true;
  }, []);

  const openSideChats = useCallback((mainId: string, sideChatId: string | null = null) => {
    setView((current) => ({
      ...(current?.kind === "chat" && current.sessionId === mainId ? current : { kind: "chat", sessionId: mainId }),
      sideChats: { sessionId: sideChatId },
    }));
  }, []);
  const closeSideChats = useCallback(() => {
    setView((current) => (current?.kind === "chat" ? { ...current, sideChats: undefined } : current));
  }, []);

  /**
   * Prepares a conversation on a record (MIN-1206): the composer opens with
   * its message, which the person reviews and sends. One of theirs already
   * at work on that record opens instead, with the message in its
   * composer, since two agents would do the same work.
   */
  const seeds = useRef(0);
  const openDraft = useCallback(async (draft: CodeDraft) => {
    const seed = ++seeds.current;
    // Asked again from the record: its message, not what was left in the composer.
    composerMemory.drafts.delete(`new:${draft.key}`);
    composerMemory.ignoredContext.delete(`new:${draft.key}`);
    // Whether it works in the project's folder comes with the draft.
    composerMemory.withoutFolder.delete(`new:${draft.key}`);
    composerMemory.workflows.delete(`new:${draft.key}`);
    if (draft.origin === "free") setNewProjectId(draft.projectId);
    const sends = draft.autoSend === true && draft.message.trim() !== "";
    setView({ kind: "new", draft: { draft, seed, ...(sends ? { autoSend: "checking" } : {}) } });
    // Sent only once no agent of the person's is known to work on the
    // same record: until that is read, the composer waits, empty.
    const sendNow = () => {
      if (!sends) return;
      setView((current) => (current?.kind === "new" && current.draft?.seed === seed
        ? { kind: "new", draft: { ...current.draft, autoSend: true } }
        : current));
    };
    if (draft.origin === "free") {
      sendNow();
      return;
    }
    // An issue's conversations count together, those on its pull requests included.
    const shared = await (draft.issueId
      ? fetchIssueCodeSessions(draft.issueId)
      : fetchMyCodeSessions().then((mine) => mine.filter((session) => session.pullRequests.some(({ id }) => id === draft.pullRequestId)))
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
        ...(draft.message ? { draft: { message: draft.message, seed, turnKind: draft.turnKind } } : { focus: true }) }
      : current));
  }, [userId, composerMemory]);

  /** A new conversation with a workflow attached, its text left as the person was writing it (MIN-1284). */
  const startWorkflow = useCallback((use: WorkflowUse, projectId: string | null) => {
    composerMemory.workflows.set("new:free", use);
    setNewProjectId(projectId);
    setView({ kind: "new" });
  }, [composerMemory]);

  /**
   * The project a new conversation starts in, among those written to: the one
   * picked, none included, else the one on screen, else the latest conversation's.
   */
  const projectForNew = (onScreen: string | null) => (newProjectId === null ? null : [newProjectId, onScreen]
    .flatMap((id) => writableProjects.find((candidate) => candidate.id === id) ?? [])[0])
    ?? (newProjectId === null || sessions?.[0]?.projectId === null ? null
      : projects.find((candidate) => candidate.id === sessions?.[0]?.projectId) ?? projects[0] ?? null);

  return {
    sessions,
    failed: query.isError,
    /** The projects a conversation can start in, as a picker offers them: without the hidden ones. */
    projects,
    /** All of them: a conversation prepared on a hidden project still opens in it. */
    writableProjects,
    allProjects,
    /** A new conversation can be written, in a project or without one. */
    canStart,
    /** There is a list to go to. */
    listed,
    visible: listed || chosen?.kind === "chat",
    view,
    setView,
    /** The project picked for a new conversation, null for none, kept while the mode is hidden. */
    newProjectId,
    setNewProjectId,
    projectForNew,
    composerMemory,
    started,
    startFailed,
    openDraft,
    startWorkflow,
    openSideChats,
    closeSideChats,
  };
}

export type MyCodeSessionsState = ReturnType<typeof useMyCodeSessions>;
