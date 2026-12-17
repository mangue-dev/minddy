"use client";

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { queryOptions, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";

import { useAuthOptional } from "./auth-context";
import { codePermissionModeOf, type CodeAgentCapabilities } from "./code-agent/capabilities";
import { writeCodeModelPreference, writeCodePermissionPreference } from "./code-agent/cli-preference";
import type { CodeAnswer, CodeStartFailure } from "./code-agent/desktop";
import type { CodeEvent } from "./code-agent/events";
import { isCodeSessionFresh } from "./code-agent/running-agents";
import { codeSessionRecorders, type CodeSessionRecorder } from "./code-agent/session-recorder";
import type { CodeSession, CodeSessionDetail } from "./code-agent/sessions";
import {
  codeActivity, lastCodeSeq, mergeCodeEvents, type CodeActivity,
} from "./code-agent/session-state";
import { rememberCodeCapabilities, useCodeBridge, useCodeCapabilities } from "./code-agent/use-code-desktop";
import { codeWorkspaceRequest } from "./code-agent/workspace-request";
import {
  appendCodeEventsApi, codeSessionQueryKey, fetchCodeSessionSince, updateCodeSessionApi,
} from "./code-sessions-api";
import type { DesktopCodeBridge } from "./desktop/bridge";

/**
 * One code agent conversation in the chat (MIN-1132).
 *
 * Its owner, on the computer that runs it, drives the CLI through the
 * desktop bridge: events arrive over IPC as they happen, the desktop replays
 * what a reloaded page missed, and the session's recorder
 * (`code-agent/session-recorder.ts`) saves them, whether or not this chat
 * stays open.
 *
 * Anyone else (another member, another computer, the web) follows read-only:
 * each broadcast of the session's row (`lib/realtime-keys.ts`) reads the
 * events saved after the last one held, a few seconds behind the owner.
 */

/**
 * The saved conversation. A read asks only for the events after the last one
 * in the cache and adds them to it, so the cache always holds the whole
 * conversation.
 */
export function codeSessionQuery(client: QueryClient, sessionId: string) {
  return queryOptions({
    queryKey: codeSessionQueryKey(sessionId),
    queryFn: async (): Promise<CodeSessionDetail> => {
      const held = client.getQueryData<CodeSessionDetail>(codeSessionQueryKey(sessionId))?.events ?? [];
      const { session, events } = await fetchCodeSessionSince(sessionId, lastCodeSeq(held));
      return { session, events: mergeCodeEvents(held, events) };
    },
    staleTime: 0,
    // Comparing thousands of events on each read would cost more than it saves.
    structuralSharing: false,
  });
}

/** The recorders of the sessions this computer runs, over the session API. */
export function codeRecordersFor(bridge: DesktopCodeBridge) {
  return codeSessionRecorders({ bridge, append: appendCodeEventsApi, update: updateCodeSessionApi });
}

export type CodeReadOnlyReason = "other_member" | "other_device" | "not_desktop";

export interface CodeStartProblem {
  reason: CodeStartFailure;
  message?: string;
}

export interface CodeSessionController {
  session: CodeSession | null;
  events: CodeEvent[];
  loading: boolean;
  error: string | null;
  /** Why this viewer cannot drive the session; null for its owner on its computer. */
  readOnly: CodeReadOnlyReason | null;
  activity: CodeActivity;
  /** The CLI is working on a turn, or about to start the one just sent. */
  busy: boolean;
  /** The CLI's process is alive, here or (as far as a follower can tell) on the owner's computer. */
  agentLive: boolean;
  capabilities: CodeAgentCapabilities | null;
  startProblem: CodeStartProblem | null;
  /** The cause was fixed: the next message tries again. */
  clearStartProblem(): void;
  send(text: string): Promise<boolean>;
  interrupt(): Promise<void>;
  respond(requestId: string, answer: CodeAnswer): Promise<boolean>;
  changeModel(model: string | null, effort: string | null): Promise<void>;
  /** Saves a permission mode the CLI declared; the next turn runs in it. */
  changePermissionMode(mode: string): Promise<void>;
}

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

const STOPS_SENDING = new Set<CodeEvent["type"]>(["turn_started", "turn_finished", "error", "question", "approval"]);
const NO_EVENTS: CodeEvent[] = [];
const watchNothing = () => () => {};
/** This computer's id per shell bridge, once it answered: a chat opened again knows at once whether it drives. */
const knownDeviceIds = new WeakMap<object, string | null>();

export function useCodeSession(sessionId: string): CodeSessionController {
  const userId = useAuthOptional()?.user?.id ?? null;
  const bridge = useCodeBridge();
  const client = useQueryClient();
  /** Undefined until the shell answers; null from a shell that cannot say. */
  const [deviceId, setDeviceId] = useState<string | null | undefined>(() => (bridge ? knownDeviceIds.get(bridge) : undefined));
  const [held, setHeld] = useState<CodeSessionRecorder | null>(null);
  const [sending, setSending] = useState(false);
  const [startProblem, setStartProblem] = useState<CodeStartProblem | null>(null);
  const [now, setNow] = useState(() => Date.now());

  // A new conversation starts from nothing.
  useEffect(() => {
    setSending(false);
    setStartProblem(null);
  }, [sessionId]);

  useEffect(() => {
    if (!bridge) return;
    let current = true;
    void bridge.deviceId().then((id) => {
      knownDeviceIds.set(bridge, id);
      if (current) setDeviceId(id);
    }, () => {
      if (current) setDeviceId(null);
    });
    return () => {
      current = false;
    };
  }, [bridge]);

  const query = useQuery(codeSessionQuery(client, sessionId));
  const saved = query.data ?? null;

  // A recorder this page already runs (only this computer's sessions have
  // one) shows its state from the first render, not an older saved copy.
  const peeked = bridge ? codeRecordersFor(bridge).peek(sessionId) : null;
  const recorder = held?.state().session.id === sessionId ? held : peeked;
  const recorded = useSyncExternalStore(recorder?.watch ?? watchNothing, () => recorder?.state() ?? null, () => null);
  const session = recorded?.session ?? saved?.session ?? null;
  const events = recorded?.events ?? saved?.events ?? NO_EVENTS;
  const runAlive = recorded?.running ?? false;

  const ownerId = session?.owner.id ?? null;
  const sessionDevice = session?.deviceId ?? null;
  const readOnly: CodeReadOnlyReason | null = useMemo(() => {
    if (!ownerId) return null;
    if (ownerId !== userId) return "other_member";
    if (!bridge || deviceId === null) return "not_desktop";
    if (deviceId && sessionDevice !== deviceId) return "other_device";
    return null;
  }, [ownerId, sessionDevice, userId, bridge, deviceId]);
  const live = Boolean(ownerId && bridge && deviceId && readOnly === null);

  // The owner's computer: this chat holds the session's recorder while it is open.
  useEffect(() => {
    if (!live || !bridge) return;
    const detail = client.getQueryData<CodeSessionDetail>(codeSessionQueryKey(sessionId));
    if (!detail) return;
    const { recorder: opened, release } = codeRecordersFor(bridge).hold(detail);
    const stopListening = opened.onIncoming((incoming, ended) => {
      if (ended || incoming.some((event) => STOPS_SENDING.has(event.type) && !event.parent)) setSending(false);
    });
    setHeld(opened);
    return () => {
      stopListening();
      // The saved copy catches up, so the chat opened again starts from where this one was.
      const { session: last, events: recorded } = opened.state();
      client.setQueryData<CodeSessionDetail>(codeSessionQueryKey(sessionId), { session: last, events: recorded });
      release();
      setHeld(null);
    };
  }, [live, bridge, client, sessionId]);

  useEffect(() => {
    if (recorder && saved) recorder.absorb(saved);
  }, [recorder, saved]);

  const activity = useMemo(() => codeActivity(events), [events]);

  // A follower's view of a running session ages: re-check freshness each minute.
  useEffect(() => {
    if (live) return;
    const timer = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(timer);
  }, [live]);

  // The model list and labels, from the CLI on this computer when it has it.
  const capabilities = useCodeCapabilities(session?.cli ?? null, session?.projectId ?? null);

  const followerLive = Boolean(session && (session.status === "running" || session.status === "waiting_input") &&
    isCodeSessionFresh(session, now));
  const agentLive = live ? runAlive : followerLive;
  const busy = live ? (activity.turnActive && runAlive) || sending : activity.turnActive && followerLive;

  const ensureRunning = useCallback(async (target: CodeSessionRecorder): Promise<boolean> => {
    if (!bridge) return false;
    if (target.state().running) return true;
    // New events must not take a `seq` the server already holds.
    target.absorb(await client.fetchQuery(codeSessionQuery(client, sessionId)));
    // Nor continue a turn a past run of the app left open.
    await target.settle();
    const { session: stored } = target.state();
    const result = await bridge.start({
      sessionId,
      projectId: stored.projectId,
      cli: stored.cli,
      model: stored.model,
      effort: stored.effort,
      resumeId: stored.nativeSessionId,
      nextSeq: target.nextSeq,
      // The desktop reopens the worktree the session started in.
      workspace: codeWorkspaceRequest(stored),
    });
    if (!result.ok) {
      setStartProblem({ reason: result.reason, ...(result.message ? { message: result.message } : {}) });
      return false;
    }
    setStartProblem(null);
    rememberCodeCapabilities(stored.cli, stored.projectId, result.capabilities);
    target.started();
    return true;
  }, [bridge, client, sessionId]);

  const send = useCallback(async (text: string) => {
    if (!bridge || !recorder || !text.trim()) return false;
    setSending(true);
    try {
      if (!(await ensureRunning(recorder))) {
        setSending(false);
        return false;
      }
      const { model, effort, permissionMode } = recorder.state().session;
      const accepted = await bridge.send({ sessionId, text, model, effort, permissionMode });
      if (!accepted) {
        setSending(false);
        setStartProblem({ reason: "failed" });
      }
      return accepted;
    } catch (error) {
      setSending(false);
      setStartProblem({ reason: "failed", message: errorText(error) });
      return false;
    }
  }, [bridge, recorder, sessionId, ensureRunning]);

  const interrupt = useCallback(async () => {
    if (!recorder || !bridge) return;
    await bridge.interrupt(sessionId);
  }, [recorder, bridge, sessionId]);

  const respond = useCallback(async (requestId: string, answer: CodeAnswer) => {
    if (!bridge || !recorder?.state().running) return false;
    return bridge.respond({ sessionId, requestId, answer });
  }, [recorder, bridge, sessionId]);

  const changeModel = useCallback(async (model: string | null, effort: string | null) => {
    if (!recorder) return;
    recorder.preview({ model, effort });
    setStartProblem((problem) => (problem?.reason === "invalid_model" ? null : problem));
    // The next conversation with this CLI starts on it.
    writeCodeModelPreference(recorder.state().session.cli, { model, effort });
    await recorder.patch({ model, effort });
  }, [recorder]);

  const changePermissionMode = useCallback(async (mode: string) => {
    if (!recorder) return;
    recorder.preview({ permissionMode: mode });
    // The next conversation starts in it, with whichever CLI.
    const kind = codePermissionModeOf(capabilities, mode)?.kind;
    if (kind) writeCodePermissionPreference(kind);
    await recorder.patch({ permissionMode: mode });
  }, [recorder, capabilities]);

  const clearStartProblem = useCallback(() => setStartProblem(null), []);

  return {
    session,
    events,
    loading: query.isPending,
    error: query.error ? errorText(query.error) : null,
    readOnly,
    activity,
    busy,
    agentLive,
    capabilities,
    startProblem,
    clearStartProblem,
    send,
    interrupt,
    respond,
    changeModel,
    changePermissionMode,
  };
}
