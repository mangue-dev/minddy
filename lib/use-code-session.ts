"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { queryOptions, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";

import { useAuthOptional } from "./auth-context";
import { writeCodeAccountPick } from "./code-agent/account-choice";
import { codeAccountsOf, declaredCodeAccounts, type CodeAccountChoice } from "./code-agent/accounts";
import { codePermissionModeOf, type CodeAgentCapabilities } from "./code-agent/capabilities";
import { writeCodeModelPreference, writeCodePermissionPreference } from "./code-agent/cli-preference";
import type { CodeAnswer } from "./code-agent/desktop";
import { sendToCodeSession } from "./code-agent/drive-session";
import type { CodeEvent } from "./code-agent/events";
import type { CodeCommandFailure, CodeCommandInput } from "./code-agent/remote";
import { isCodeSessionFresh } from "./code-agent/running-agents";
import { codeSessionRecorders, type CodeSessionRecorder } from "./code-agent/session-recorder";
import type { CodeSession, CodeSessionDetail, CodeTurnKind } from "./code-agent/sessions";
import { codeBackgroundCommands, hasBackgroundCommand, type CodeBackgroundCommand } from "./code-agent/background-commands";
import {
  codeActivity, lastCodeSeq, mergeCodeEvents, type CodeActivity,
} from "./code-agent/session-state";
import { workingSessionsPoll } from "./code-agent/code-activity";
import { useCodeBridge, useCodeCapabilities, useCodeClis } from "./code-agent/use-code-desktop";
import { useCodeLiveText } from "./code-agent/use-code-live-text";
import { useCodeMachineCapabilities, useCodeMachines } from "./code-agent/use-code-machines";
import {
  appendCodeEventsApi, CodeDeviceOfflineError, codeSessionQueryKey, fetchCodeSessionSince, isCodeSessionLost, publishCodeLiveApi,
  sendCodeCommandApi,
  updateCodeSessionApi, waitForCodeCommandApi,
} from "./code-sessions-api";
import { CODE_DEVICES_KEY } from "./query-keys";
import type { DesktopCodeBridge } from "./desktop/bridge";
import type { AttachmentInput } from "./types";

/**
 * One code agent conversation in the chat (MIN-1132).
 *
 * Its owner, on the computer that runs it, drives the CLI through the
 * desktop bridge: events arrive over IPC as they happen, the desktop replays
 * what a reloaded page missed, and the session's recorder
 * (`code-agent/session-recorder.ts`) saves them, whether or not this chat
 * stays open.
 *
 * Everyone else follows: each broadcast of the session's row
 * (`lib/realtime-keys.ts`) reads the events saved after the last one held, a
 * few seconds behind the owner's computer. The owner's other devices also
 * receive the text being written as it comes (`code-agent/live-text.ts`). The owner, on another device (the
 * web, the phone, another computer), also drives it while that computer is
 * online (MIN-1200): a message, a stop or an answer goes to it as a command
 * through the server, and a change of model or permission mode is saved on
 * the session, which that computer reads before the next turn. A permission
 * mode picked while a turn runs goes to it as a command too, when its CLI
 * takes one mid-turn (MIN-1317). Another member
 * only reads.
 */

/**
 * The saved conversation. A read asks only for the events after the last one
 * in the cache and adds them to it, so the cache always holds the whole
 * conversation. Everything that observes the conversation takes this query,
 * even without reading it: React Query reads again with the options set last,
 * and another `queryFn` re-read it whole on each broadcast (MIN-1316).
 */
export function codeSessionQuery(client: QueryClient, sessionId: string) {
  return queryOptions({
    queryKey: codeSessionQueryKey(sessionId),
    queryFn: async (): Promise<CodeSessionDetail> => {
      const held = () => client.getQueryData<CodeSessionDetail>(codeSessionQueryKey(sessionId))?.events ?? [];
      const { session, events } = await fetchCodeSessionSince(sessionId, lastCodeSeq(held()));
      // A chat that closed meanwhile left the events it recorded there.
      return { session, events: mergeCodeEvents(held(), events) };
    },
    staleTime: 0,
    // Comparing thousands of events on each read would cost more than it saves.
    structuralSharing: false,
  });
}

/** The recorders of the sessions this computer runs, over the session API. */
export function codeRecordersFor(bridge: DesktopCodeBridge) {
  return codeSessionRecorders({
    bridge,
    append: async (sessionId, events) => {
      try {
        return await appendCodeEventsApi(sessionId, events);
      } catch (error) {
        // Deleted, or out of the account's reach: nobody could follow its agent (MIN-1275).
        if (isCodeSessionLost(error)) void bridge.close(sessionId);
        throw error;
      }
    },
    update: updateCodeSessionApi, publishLive: publishCodeLiveApi,
  });
}

/**
 * Why a viewer cannot drive the session: it is another member's, or it runs on
 * another computer of the owner that is offline now.
 */
export type CodeReadOnlyReason = "other_member" | "device_offline";

export interface CodeStartProblem {
  reason: CodeCommandFailure;
  message?: string;
}

export interface CodeSessionController {
  session: CodeSession | null;
  events: CodeEvent[];
  loading: boolean;
  error: string | null;
  /** Why this viewer cannot drive the session; null for its owner on its computer, or elsewhere while it is online. */
  readOnly: CodeReadOnlyReason | null;
  /** The owner drives the session from another device, through the computer that runs it. */
  remote: boolean;
  /** Whether the computer that runs it is online is not known yet. */
  checking: boolean;
  activity: CodeActivity;
  /** The CLI is working on a turn, or about to start the one just sent. */
  busy: boolean;
  /** The computer that runs it clones the project's repository before it can take the message just sent (MIN-1344). */
  cloning: boolean;
  /** The CLI's process is alive, here or (as far as a follower can tell) on the owner's computer. */
  agentLive: boolean;
  capabilities: CodeAgentCapabilities | null;
  startProblem: CodeStartProblem | null;
  /** The cause was fixed: the next message tries again. */
  clearStartProblem(): void;
  /**
   * Sends a message, with the files already uploaded to the person's storage.
   * From another device, `afterTurn` makes it wait for the running turn to end.
   */
  send(text: string, attachments?: readonly AttachmentInput[], options?: { afterTurn?: boolean }): Promise<boolean>;
  /** Says what the message being sent asks of the agent (MIN-1216). */
  markTurn(turnKind: CodeTurnKind): void;
  interrupt(): Promise<void>;
  respond(requestId: string, answer: CodeAnswer): Promise<boolean>;
  changeModel(model: string | null, effort: string | null): Promise<void>;
  /** Saves fast mode for the session; the next turn runs in it where the model offers it. */
  changeFast(fast: boolean): Promise<void>;
  /** The CLI's accounts on the computer that runs the session (MIN-1280), for its owner. */
  accounts: readonly CodeAccountChoice[];
  /**
   * Runs the session with another account from the next turn. Null while a turn
   * or a background command runs, and for a CLI that cannot continue a
   * conversation with an account that did not start it.
   */
  changeAccount: ((accountId: string | null) => Promise<void>) | null;
  /**
   * Saves a permission mode the CLI declared. A CLI that runs switches to it
   * at once where it can (`livePermissionMode`, `liveFullAccess`), else with the next turn; one
   * it refuses is put back.
   */
  changePermissionMode(mode: string): Promise<void>;
  /** The commands the agent left in the background, by the call that started each. */
  backgroundCommands: ReadonlyMap<string, CodeBackgroundCommand>;
  /** Stops one of them; false when it could not. Null when this viewer, or the CLI, cannot. */
  stopCommand: ((toolId: string) => Promise<boolean>) | null;
  /** This computer runs the session, and so its commands. */
  runsHere: boolean;
  /** The name of the computer of the person that runs it, when it is another one. */
  deviceName: string | null;
  /** The app reads the page of each local server the agent starts (MIN-1375): one without a page yet will say. */
  serverPages: boolean;
  /** The permission mode shown holds for the running turn, not only from the next one. */
  livePermissionMode: boolean;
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
  /** The conversation whose computer clones the repository: the hook may show another one by the time it ends. */
  const [cloningFor, setCloningFor] = useState<string | null>(null);
  const [startProblem, setStartProblem] = useState<CodeStartProblem | null>(null);
  const [now, setNow] = useState(() => Date.now());
  /** From another device: the permission mode on its way to the computer, shown until it holds or fails. */
  const [pickedMode, setPickedMode] = useState<string | null>(null);
  /** The last permission mode pick, which the next one waits for: the last one picked is the one saved. */
  const picking = useRef<Promise<void>>(Promise.resolve());

  // A new conversation starts from nothing.
  useEffect(() => {
    setSending(false);
    setStartProblem(null);
    setPickedMode(null);
    picking.current = Promise.resolve();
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

  const query = useQuery({
    ...codeSessionQuery(client, sessionId),
    // A long action saves no event: without its heartbeat, a follower saw the agent as stopped.
    // So does a command left in the background, which runs on while the session is idle.
    refetchInterval: ({ state }) => {
      if (!state.data) return false;
      const { session, events } = state.data;
      return workingSessionsPoll([session]) || (hasBackgroundCommand(events) ? workingSessionsPoll([{ status: "running" }]) : false);
    },
  });
  const saved = query.data ?? null;

  // A recorder this page already runs (only this computer's sessions have
  // one) shows its state from the first render, not an older saved copy.
  const peeked = bridge ? codeRecordersFor(bridge).peek(sessionId) : null;
  const recorder = held?.state().session.id === sessionId ? held : peeked;
  const recorded = useSyncExternalStore(recorder?.watch ?? watchNothing, () => recorder?.state() ?? null, () => null);
  const stored = recorded?.session ?? saved?.session ?? null;
  const session = useMemo(() => (stored && pickedMode !== null ? { ...stored, permissionMode: pickedMode } : stored),
    [stored, pickedMode]);
  const storedEvents = recorded?.events ?? saved?.events ?? NO_EVENTS;
  const runAlive = recorded?.running ?? false;

  const ownerId = session?.owner.id ?? null;
  const sessionDevice = session?.deviceId ?? null;
  const own = ownerId !== null && ownerId === userId;
  // The desktop app that runs the session drives it itself; it may not have said its id yet.
  const holder = own && bridge !== null && deviceId !== null && (deviceId === undefined || deviceId === sessionDevice);

  // On the owner's other devices, the text being written shows as it comes (MIN-1213).
  const liveEvents = useCodeLiveText(session?.id ?? null, ownerId, own && !holder, storedEvents);
  const events = useMemo(
    () => (liveEvents.length > 0 ? mergeCodeEvents(storedEvents, liveEvents) : storedEvents),
    [storedEvents, liveEvents],
  );
  const machines = useCodeMachines({ enabled: own && !holder, precise: true });
  const holderDevice = own && !holder ? machines.online(sessionDevice) : null;
  const remote = holderDevice !== null;
  const checking = own && !holder && !machines.loaded;
  const readOnly: CodeReadOnlyReason | null = !ownerId || holder || remote ? null
    : own ? "device_offline" : "other_member";
  const live = Boolean(ownerId && bridge && deviceId && holder);

  // The owner's computer: this chat holds the session's recorder while it is open.
  useEffect(() => {
    if (!live || !bridge) return;
    const recorders = codeRecordersFor(bridge);
    // A recorder already running names the owner before the saved copy is read.
    const detail = client.getQueryData<CodeSessionDetail>(codeSessionQueryKey(sessionId)) ?? recorders.peek(sessionId)?.state();
    if (!detail) return;
    const { recorder: opened, release } = recorders.hold(detail);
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

  // The model list and labels, from the CLI on this computer when it has it,
  // else from what the computer that runs the session last declared, even offline.
  // An account exists on that computer alone, and so does an agent added to it.
  const ownCli = session && (live || session.cli !== "acp") ? session.cli : null;
  const ownCapabilities = useCodeCapabilities(ownCli, session?.projectId ?? null, live ? session?.accountId ?? null : null);
  const deviceCapabilities = useCodeMachineCapabilities(sessionDevice, session?.cli ?? null, session?.accountId ?? null, ownCapabilities === null);
  const capabilities = ownCapabilities ?? deviceCapabilities;
  // What the computer that runs the CLI can do, not this one.
  const holderCapabilities = holderDevice ? session && holderDevice.capabilities[session.cli]
    : live && bridge?.setPermissionMode !== undefined ? capabilities : null;
  /** A pick is worth telling the CLI while it works, even if it then says that it waits for the next turn. */
  const picksReachTurn = holderCapabilities?.livePermissionMode === true || holderCapabilities?.liveFullAccess === true;
  const livePermissionMode = holderCapabilities?.livePermissionMode === true || (picksReachTurn &&
    codePermissionModeOf(holderCapabilities, session?.permissionMode)?.kind === "full_access");

  const followerLive = Boolean(session && (session.status === "running" || session.status === "waiting_input") &&
    isCodeSessionFresh(session, now));
  const agentLive = live ? runAlive : followerLive;
  // They outlive the turn: a follower knows them from the heartbeat, whatever the session's status.
  const commandsLive = live ? runAlive : session !== null && isCodeSessionFresh(session, now);
  const backgroundCommands = useMemo(() => codeBackgroundCommands(events, commandsLive), [events, commandsLive]);
  const canStopCommand = holderDevice
    ? session !== null && holderDevice.capabilities[session.cli]?.stopCommand === true
    : live && capabilities?.stopCommand === true && bridge?.stopCommand !== undefined;
  // From another device the turn shows from the send until the CLI answers:
  // the command on its way, then the echoed message whose turn is not saved yet.
  const followerBusy = (activity.turnActive && followerLive) || (remote && sending) ||
    (activity.awaitingTurn && session !== null && isCodeSessionFresh(session, now));
  const busy = live ? (activity.turnActive && runAlive) || sending : followerBusy;

  const { statuses } = useCodeClis();
  const accounts = useMemo(() => {
    if (!session || (!live && !holderDevice)) return [];
    if (holderDevice) return declaredCodeAccounts(holderDevice.accounts, session.cli);
    return bridge?.accounts ? codeAccountsOf(statuses?.find((status) => status.cli === session.cli)) : [];
  }, [session, live, holderDevice, bridge, statuses]);
  const canChangeAccount = accounts.length > 0 && !busy && backgroundCommands.size === 0 && session !== null &&
    (session.nativeSessionId === null || (holderDevice ? holderDevice.capabilities[session.cli] : capabilities)?.switchAccount === true);

  const read = useCallback(() => client.fetchQuery(codeSessionQuery(client, sessionId)), [client, sessionId]);

  /** The account last picked from another device, being saved; false when it could not be. */
  const accountSave = useRef<Promise<boolean>>(Promise.resolve(true));

  /**
   * Sends a command to the computer that runs the session and waits until it
   * ran it. False, with the reason shown, when it could not.
   */
  const command = useCallback(async (input: CodeCommandInput): Promise<boolean> => {
    try {
      // The computer reads the account from the session: a message sent before it is saved would run with the old one.
      if (input.kind === "send" && !await accountSave.current) {
        accountSave.current = Promise.resolve(true);
        setStartProblem({ reason: "failed" });
        return false;
      }
      const sent = await sendCodeCommandApi(sessionId, input);
      const outcome = await waitForCodeCommandApi(sent.id, {
        onCloning: (cloning) => setCloningFor(cloning ? sessionId : null),
      });
      if (outcome.status !== "failed") return true;
      const reason = outcome.reason ?? "failed";
      // A refused permission mode is no failed start: the CLI says why in the conversation.
      // Nor is a command that could not be stopped: its row says so.
      if (input.kind !== "stop_command" && (input.kind !== "permission_mode" || reason !== "failed")) setStartProblem({ reason });
    } catch (error) {
      setStartProblem(error instanceof CodeDeviceOfflineError
        ? { reason: error.reason } : { reason: "failed", message: errorText(error) });
    }
    // The computer may be gone: the conversation says so at once.
    void client.invalidateQueries({ queryKey: CODE_DEVICES_KEY });
    return false;
  }, [client, sessionId]);

  const send = useCallback(async (text: string, files: readonly AttachmentInput[] = [],
    options: { afterTurn?: boolean } = {}) => {
    if (!text.trim()) return false;
    if (remote && session) {
      setSending(true);
      setStartProblem(null);
      const accepted = await command({
        kind: "send", text, model: session.model, effort: session.effort, fastMode: session.fastMode,
        permissionMode: session.permissionMode,
        ...(files.length ? {
          attachments: files.map(({ storage_path, file_name, mime_type, size_bytes }) => ({
            storage_path, file_name, mime_type, size_bytes,
          })),
        } : {}),
        ...(options.afterTurn ? { afterTurn: true } : {}),
      });
      // Its echo, saved by the other computer, takes over from here.
      setSending(false);
      setCloningFor(null);
      return accepted;
    }
    if (!bridge || !recorder) return false;
    setSending(true);
    try {
      const outcome = await sendToCodeSession(bridge, recorder, read, { text, attachments: files });
      if (!outcome.ok) {
        setSending(false);
        setStartProblem({ reason: outcome.reason, ...(outcome.message ? { message: outcome.message } : {}) });
        return false;
      }
      setStartProblem(null);
      return true;
    } catch (error) {
      setSending(false);
      setStartProblem({ reason: "failed", message: errorText(error) });
      return false;
    }
  }, [bridge, recorder, read, remote, session, command]);

  const interrupt = useCallback(async () => {
    if (remote) {
      await command({ kind: "interrupt" });
      return;
    }
    if (!recorder || !bridge) return;
    await bridge.interrupt(sessionId);
  }, [recorder, bridge, sessionId, remote, command]);

  const stopCommand = useCallback(async (toolId: string) => {
    if (remote) return command({ kind: "stop_command", toolId });
    return (await bridge?.stopCommand?.({ sessionId, toolId }).catch(() => false)) ?? false;
  }, [bridge, sessionId, remote, command]);

  const respond = useCallback(async (requestId: string, answer: CodeAnswer) => {
    if (remote) {
      setStartProblem(null);
      return command({ kind: "respond", requestId, answer });
    }
    if (!bridge || !recorder?.state().running) return false;
    return bridge.respond({ sessionId, requestId, answer });
  }, [recorder, bridge, sessionId, remote, command]);

  /** From another device: saved on the session, which every device shows and the next turn runs with. */
  const patchRemote = useCallback(async (change: Partial<Pick<CodeSession, "model" | "effort" | "fastMode" | "permissionMode" | "accountId">>
    & { turnKind?: CodeTurnKind }) => {
    const key = codeSessionQueryKey(sessionId);
    client.setQueryData<CodeSessionDetail>(key, (held) => (held ? { ...held, session: { ...held.session, ...change } } : held));
    try {
      const saved = await updateCodeSessionApi(sessionId, change);
      client.setQueryData<CodeSessionDetail>(key, (held) => (held ? { ...held, session: saved } : held));
      return true;
    } catch {
      void client.invalidateQueries({ queryKey: key });
      return false;
    }
  }, [client, sessionId]);

  const changeModel = useCallback(async (model: string | null, effort: string | null) => {
    if (remote && session) {
      setStartProblem((problem) => (problem?.reason === "invalid_model" ? null : problem));
      writeCodeModelPreference(session.cli, { model, effort, fast: session.fastMode });
      await patchRemote({ model, effort });
      return;
    }
    if (!recorder) return;
    recorder.preview({ model, effort });
    setStartProblem((problem) => (problem?.reason === "invalid_model" ? null : problem));
    // The next conversation with this CLI starts on it.
    writeCodeModelPreference(recorder.state().session.cli, { model, effort, fast: recorder.state().session.fastMode });
    await recorder.patch({ model, effort });
  }, [recorder, remote, session, patchRemote]);

  const changeFast = useCallback(async (fast: boolean) => {
    if (remote && session) {
      writeCodeModelPreference(session.cli, { model: session.model, effort: session.effort, fast });
      await patchRemote({ fastMode: fast });
      return;
    }
    if (!recorder) return;
    const current = recorder.state().session;
    recorder.preview({ fastMode: fast });
    // The next conversation with this CLI starts in it.
    writeCodeModelPreference(current.cli, { model: current.model, effort: current.effort, fast });
    await recorder.patch({ fastMode: fast });
  }, [recorder, remote, session, patchRemote]);

  const changeAccount = useCallback(async (accountId: string | null) => {
    const current = recorder?.state().session ?? session;
    if (!current || current.accountId === accountId) return;
    setStartProblem((problem) => (problem?.reason === "account_missing" ? null : problem));
    writeCodeAccountPick({ deviceId: current.deviceId, cli: current.cli, projectId: current.projectId }, accountId);
    if (remote || !recorder) {
      accountSave.current = patchRemote({ accountId });
      await accountSave.current;
      return;
    }
    recorder.preview({ accountId });
    await recorder.patch({ accountId });
  }, [recorder, remote, session, patchRemote]);

  const applyPermissionMode = useCallback(async (mode: string) => {
    // The next conversation starts in it, with whichever CLI.
    const kind = codePermissionModeOf(capabilities, mode)?.kind;
    if (remote) {
      if (busy && picksReachTurn) {
        if (!(await command({ kind: "permission_mode", mode }))) return;
        await patchRemote({ permissionMode: mode });
      } else {
        await patchRemote({ permissionMode: mode });
      }
      if (kind) writeCodePermissionPreference(kind);
      return;
    }
    if (!recorder) return;
    const previous = recorder.state().session.permissionMode;
    recorder.preview({ permissionMode: mode });
    const outcome = recorder.state().running
      ? await bridge?.setPermissionMode?.({ sessionId, mode }).catch(() => "refused" as const) : undefined;
    if (outcome === "refused") {
      // The CLI said why in the conversation.
      if (recorder.state().session.permissionMode === mode) recorder.preview({ permissionMode: previous });
      return;
    }
    if (kind) writeCodePermissionPreference(kind);
    await recorder.patch({ permissionMode: mode });
  }, [recorder, bridge, sessionId, capabilities, remote, busy, picksReachTurn, command, patchRemote]);

  const changePermissionMode = useCallback((mode: string) => {
    if (remote && busy && picksReachTurn) setPickedMode(mode);
    const picked = picking.current.then(() => applyPermissionMode(mode)).finally(() => {
      if (picking.current === settled) setPickedMode(null);
    });
    const settled = picked.catch(() => {});
    picking.current = settled;
    return picked;
  }, [remote, busy, picksReachTurn, applyPermissionMode]);

  /**
   * Says what the message being sent asks of the agent (MIN-1216), for the
   * board cards of its issue. Saved only when it changes; a session that
   * never said reads as work.
   */
  const markTurn = useCallback((turnKind: CodeTurnKind) => {
    const current = (recorder?.state().session ?? session)?.turnKind ?? "work";
    if (current === turnKind || readOnly) return;
    if (remote || !recorder) void patchRemote({ turnKind });
    else void recorder.patch({ turnKind });
  }, [recorder, session, readOnly, remote, patchRemote]);

  const clearStartProblem = useCallback(() => setStartProblem(null), []);

  return {
    session,
    events,
    loading: query.isPending,
    error: query.error ? errorText(query.error) : null,
    readOnly,
    remote,
    checking,
    activity,
    busy,
    cloning: cloningFor === sessionId,
    agentLive,
    capabilities,
    startProblem,
    clearStartProblem,
    send,
    markTurn,
    interrupt,
    respond,
    changeModel,
    changeFast,
    accounts,
    changeAccount: canChangeAccount ? changeAccount : null,
    changePermissionMode,
    livePermissionMode,
    backgroundCommands,
    stopCommand: canStopCommand ? stopCommand : null,
    runsHere: live,
    deviceName: holderDevice?.name ?? null,
    serverPages: live && bridge?.serverPages === true,
  };
}
