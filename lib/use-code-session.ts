"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";

import { useAuthOptional } from "./auth-context";
import type { CodeAgentCapabilities } from "./code-agent/capabilities";
import type { CodeAnswer, CodeStartFailure } from "./code-agent/desktop";
import { CodeEventPersister } from "./code-agent/event-persister";
import type { CodeEvent } from "./code-agent/events";
import type { CodeSession, CodeSessionStatus, UpdateCodeSessionInput } from "./code-agent/sessions";
import {
  codeActivity, codeSessionPatch, codeSessionStatusOf, lastCodeSeq, mergeCodeEvents, type CodeActivity,
} from "./code-agent/session-state";
import { useCodeBridge } from "./code-agent/use-code-desktop";
import { codeWorkspaceRequest } from "./code-agent/workspace-request";
import {
  appendCodeEventsApi, codeSessionQueryKey, fetchCodeSessionSince, updateCodeSessionApi,
} from "./code-sessions-api";

/**
 * One code agent conversation in the chat (MIN-1132).
 *
 * Its owner, on the computer that runs it, drives the CLI through the
 * desktop bridge: events arrive over IPC as they happen, the desktop replays
 * what a reloaded page missed (attach from the last saved `seq`), and this
 * hook saves the finished ones in batches (at the end of a turn, and every
 * few seconds while it runs). It keeps the stored session current: status,
 * heartbeat, the CLI's own session id, branch and permission mode.
 *
 * Anyone else (another member, another computer, the web) follows read-only:
 * each broadcast of the session's row (`lib/realtime-keys.ts`) reads the
 * events saved after the last one held, a few seconds behind the owner.
 */

/** Heartbeat while a turn runs; boards treat a session silent for 5 minutes as stopped. */
export const CODE_HEARTBEAT_MS = 60_000;
/** How long a follower trusts a running status without news. */
const FOLLOW_FRESH_MS = 5 * 60_000;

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
  send(text: string): Promise<boolean>;
  interrupt(): Promise<void>;
  respond(requestId: string, answer: CodeAnswer): Promise<boolean>;
  changeModel(model: string | null, effort: string | null): Promise<void>;
}

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function isFresh(session: CodeSession, now: number): boolean {
  const last = Math.max(Date.parse(session.heartbeatAt ?? "") || 0, Date.parse(session.updatedAt) || 0);
  return now - last < FOLLOW_FRESH_MS;
}

const STOPS_SENDING = new Set<CodeEvent["type"]>(["turn_started", "turn_finished", "error", "question", "approval"]);
const SAVES_AT_ONCE = new Set<CodeEvent["type"]>(["turn_finished", "question", "approval", "session"]);

export function useCodeSession(sessionId: string): CodeSessionController {
  const userId = useAuthOptional()?.user?.id ?? null;
  const bridge = useCodeBridge();
  /** Undefined until the shell answers; null from a shell that cannot say. */
  const [deviceId, setDeviceId] = useState<string | null | undefined>(undefined);
  const [session, setSession] = useState<CodeSession | null>(null);
  const [events, setEvents] = useState<CodeEvent[]>([]);
  const [runAlive, setRunAlive] = useState(false);
  const [sending, setSending] = useState(false);
  const [capabilities, setCapabilities] = useState<CodeAgentCapabilities | null>(null);
  const [startProblem, setStartProblem] = useState<CodeStartProblem | null>(null);
  const [now, setNow] = useState(() => Date.now());

  const eventsRef = useRef<CodeEvent[]>([]);
  const knownSeq = useRef(-1);
  /** The highest `seq` read from the server, hence already saved. */
  const savedSeq = useRef(-1);
  const sessionRef = useRef<CodeSession | null>(null);
  const sentStatus = useRef<CodeSessionStatus | null>(null);
  const patchChain = useRef<Promise<unknown>>(Promise.resolve());
  const runAliveRef = useRef(false);

  // A new conversation starts from nothing.
  useEffect(() => {
    eventsRef.current = [];
    knownSeq.current = -1;
    savedSeq.current = -1;
    sentStatus.current = null;
    setEvents([]);
    setSession(null);
    setRunAlive(false);
    runAliveRef.current = false;
    setSending(false);
    setStartProblem(null);
  }, [sessionId]);

  useEffect(() => {
    if (!bridge) return;
    let current = true;
    void bridge.deviceId().then((id) => {
      if (current) setDeviceId(id);
    }, () => {
      if (current) setDeviceId(null);
    });
    return () => {
      current = false;
    };
  }, [bridge]);

  const query = useQuery({
    queryKey: codeSessionQueryKey(sessionId),
    queryFn: () => fetchCodeSessionSince(sessionId, knownSeq.current),
    staleTime: Number.POSITIVE_INFINITY,
    refetchOnWindowFocus: true,
  });

  const absorb = useCallback((incoming: readonly CodeEvent[]) => {
    const merged = mergeCodeEvents(eventsRef.current, incoming);
    if (merged === eventsRef.current) return false;
    eventsRef.current = merged;
    knownSeq.current = lastCodeSeq(merged);
    setEvents(merged);
    return true;
  }, []);

  useEffect(() => {
    if (!query.data) return;
    savedSeq.current = Math.max(savedSeq.current, lastCodeSeq(query.data.events));
    setSession(query.data.session);
    absorb(query.data.events);
  }, [query.data, absorb]);

  useEffect(() => {
    sessionRef.current = session;
  }, [session]);

  const readOnly: CodeReadOnlyReason | null = useMemo(() => {
    if (!session) return null;
    if (session.owner.id !== userId) return "other_member";
    if (!bridge || deviceId === null) return "not_desktop";
    if (deviceId && session.deviceId !== deviceId) return "other_device";
    return null;
  }, [session, userId, bridge, deviceId]);
  const live = Boolean(session && bridge && deviceId && readOnly === null);

  const patch = useCallback((change: UpdateCodeSessionInput) => {
    const next = patchChain.current.then(async () => {
      try {
        setSession(await updateCodeSessionApi(sessionId, change));
      } catch {
        // The next change or heartbeat sends the current state again.
        if (change.status) sentStatus.current = null;
      }
    });
    patchChain.current = next;
    return next;
  }, [sessionId]);

  /** Saves the status and session fields new events imply. */
  const reportState = useCallback((incoming: readonly CodeEvent[]) => {
    const status = codeSessionStatusOf(codeActivity(eventsRef.current));
    const effective: CodeSessionStatus = runAliveRef.current || status === "error" ? status : "idle";
    const change: UpdateCodeSessionInput = { ...codeSessionPatch(incoming) };
    if (effective !== sentStatus.current) {
      sentStatus.current = effective;
      change.status = effective;
      if (effective === "running" || effective === "waiting_input") change.heartbeat = true;
    }
    if (Object.keys(change).length > 0) void patch(change);
  }, [patch]);

  // The owner's computer: the CLI's events over IPC, saved as they come.
  useEffect(() => {
    if (!live || !bridge) return;
    const saver = new CodeEventPersister({
      persistedSeq: savedSeq.current,
      append: (batch) => appendCodeEventsApi(sessionId, batch),
    });
    sentStatus.current = sessionRef.current?.status ?? null;
    let attached = true;

    const receive = (incoming: CodeEvent[]) => {
      if (!absorb(incoming)) return;
      saver.add(incoming);
      if (incoming.some((event) => STOPS_SENDING.has(event.type) && !event.parent)) setSending(false);
      reportState(incoming);
      if (incoming.some((event) => SAVES_AT_ONCE.has(event.type) && !event.parent)) void saver.flush();
    };

    const unsubscribe = bridge.onEvent((message) => {
      if (message.sessionId !== sessionId) return;
      if (message.events.length) receive(message.events);
      if (message.ended) {
        runAliveRef.current = false;
        setRunAlive(false);
        setSending(false);
        reportState([]);
        void saver.flush();
      }
    });
    void bridge.attach(sessionId, knownSeq.current).then((result) => {
      if (!attached) return;
      runAliveRef.current = result?.running ?? false;
      setRunAlive(runAliveRef.current);
      if (result?.events.length) receive(result.events);
      else reportState([]);
    });

    const saveNow = () => {
      if (document.visibilityState === "hidden") void saver.flush();
    };
    const leave = () => void saver.flush();
    document.addEventListener("visibilitychange", saveNow);
    window.addEventListener("pagehide", leave);
    return () => {
      attached = false;
      unsubscribe();
      document.removeEventListener("visibilitychange", saveNow);
      window.removeEventListener("pagehide", leave);
      void saver.dispose();
    };
  }, [live, bridge, sessionId, absorb, reportState]);

  const activity = useMemo(() => codeActivity(events), [events]);
  const status = session ? codeSessionStatusOf(activity) : "idle";

  // The heartbeat tells boards the agent still works.
  useEffect(() => {
    if (!live || !runAlive || (status !== "running" && status !== "waiting_input")) return;
    const timer = setInterval(() => void patch({ heartbeat: true }), CODE_HEARTBEAT_MS);
    return () => clearInterval(timer);
  }, [live, runAlive, status, patch]);

  // A follower's view of a running session ages: re-check freshness each minute.
  useEffect(() => {
    if (live) return;
    const timer = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(timer);
  }, [live]);

  // The model list and labels, from the CLI on this computer when it has it.
  const cli = session?.cli ?? null;
  const projectId = session?.projectId ?? null;
  useEffect(() => {
    if (!bridge || !cli) return;
    let current = true;
    void bridge.capabilities(cli, projectId).then((declared) => {
      if (current && declared) setCapabilities(declared);
    }).catch(() => {});
    return () => {
      current = false;
    };
  }, [bridge, cli, projectId]);

  const followerLive = Boolean(session && (session.status === "running" || session.status === "waiting_input") &&
    isFresh(session, now));
  const agentLive = live ? runAlive : followerLive;
  const busy = live ? (activity.turnActive && runAlive) || sending : activity.turnActive && followerLive;

  const ensureRunning = useCallback(async (): Promise<boolean> => {
    if (!bridge || !session) return false;
    if (runAliveRef.current) return true;
    const result = await bridge.start({
      sessionId,
      projectId: session.projectId,
      cli: session.cli,
      model: session.model,
      effort: session.effort,
      resumeId: session.nativeSessionId,
      nextSeq: knownSeq.current + 1,
      // The desktop reopens the worktree the session started in.
      workspace: codeWorkspaceRequest(session),
    });
    if (!result.ok) {
      setStartProblem({ reason: result.reason, ...(result.message ? { message: result.message } : {}) });
      return false;
    }
    setStartProblem(null);
    setCapabilities(result.capabilities);
    runAliveRef.current = true;
    setRunAlive(true);
    return true;
  }, [bridge, session, sessionId]);

  const send = useCallback(async (text: string) => {
    if (!live || !bridge || !session || !text.trim()) return false;
    setSending(true);
    try {
      if (!(await ensureRunning())) {
        setSending(false);
        return false;
      }
      const accepted = await bridge.send({ sessionId, text, model: session.model, effort: session.effort });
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
  }, [live, bridge, session, sessionId, ensureRunning]);

  const interrupt = useCallback(async () => {
    if (!live || !bridge) return;
    await bridge.interrupt(sessionId);
  }, [live, bridge, sessionId]);

  const respond = useCallback(async (requestId: string, answer: CodeAnswer) => {
    if (!live || !bridge || !runAliveRef.current) return false;
    return bridge.respond({ sessionId, requestId, answer });
  }, [live, bridge, sessionId]);

  const changeModel = useCallback(async (model: string | null, effort: string | null) => {
    if (!live) return;
    setSession((previous) => (previous ? { ...previous, model, effort } : previous));
    setStartProblem((problem) => (problem?.reason === "invalid_model" ? null : problem));
    await patch({ model, effort });
  }, [live, patch]);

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
    send,
    interrupt,
    respond,
    changeModel,
  };
}
