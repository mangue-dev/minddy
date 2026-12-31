"use client";

import { HttpResponseError } from "./backend-availability";
import { fetchClientRead } from "./client-read";
import type { CodeSessionDeletion } from "./code-agent/desktop";
import type { CodeEvent } from "./code-agent/events";
import type { CodeLiveItem, CodeLivePublishResult } from "./code-agent/live-text";
import {
  CODE_COMMAND_TTL_MS,
  type CodeCommandInput, type CodeCommandResult, type CodeCommandState, type CodeDevice, type CodeHeartbeat,
  type CodeMachineCommand, type CodeMachineRequest, type CodeMachineRequestAnswer, type CodeMachineRequestInput, type CodeMachineRequestState,
} from "./code-agent/remote";
import type { CodeMachinePatch } from "./code-agent/remote-schemas";
import type { RunnerPairingCode } from "./code-agent/runner-protocol";
import type { RunningCodeAgent } from "./code-agent/running-agents";
import type { CodeNoticeEvent } from "./code-agent/session-notifications";
import type { CodeMachineUsage, CodeUsageMachine } from "./code-agent/usage";
import type { CodeWorktreeWork, CodeWorktreeWorkQuery } from "./code-agent/worktree-cleanup";
import type {
  CodeSession, CodeSessionActivity, CodeSessionDetail, CodeSessionPage, CreateCodeSessionInput, UpdateCodeSessionInput,
} from "./code-agent/sessions";

/** Browser client of the code agent session routes (MIN-1132). */

async function parseJson<T>(response: Response): Promise<T> {
  const text = await response.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }
  if (!response.ok) {
    throw new HttpResponseError((data as { error?: string } | null)?.error || text.trim() || "Request failed", response.status);
  }
  return data as T;
}

/** The conversation was deleted, or this account no longer has access to it: its agent must stop. */
export function isCodeSessionLost(error: unknown): boolean {
  return error instanceof HttpResponseError && (error.status === 403 || error.status === 404);
}

function send(path: string, method: "POST" | "PUT" | "PATCH" | "DELETE", body?: unknown): Promise<Response> {
  return fetch(path, {
    method,
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

const sessionPath = (id: string) => `/api/code-sessions/${encodeURIComponent(id)}`;

/** An issue's sessions, with those of the pull requests linked to it. */
export async function fetchIssueCodeSessions(issueId: string): Promise<CodeSession[]> {
  const query = new URLSearchParams({ issueId });
  return (await parseJson<{ sessions: CodeSession[] }>(
    await fetchClientRead(`/api/code-sessions?${query}`))).sessions;
}

/** The sessions that worked on a pull request, among those the caller may read. */
export async function fetchPullRequestCodeSessions(pullRequestId: string): Promise<CodeSession[]> {
  const query = new URLSearchParams({ pullRequestId });
  return (await parseJson<{ sessions: CodeSession[] }>(
    await fetchClientRead(`/api/code-sessions?${query}`))).sessions;
}

/** The caller's own pull request and free sessions, across projects. */
export async function fetchMyCodeSessions(): Promise<CodeSession[]> {
  return (await parseJson<{ sessions: CodeSession[] }>(
    await fetchClientRead("/api/code-sessions?mine=1"))).sessions;
}

/** The caller's side chats of one of their conversations, the latest first. */
export async function fetchCodeSideChats(mainId: string): Promise<CodeSession[]> {
  const query = new URLSearchParams({ sideChatsOf: mainId });
  return (await parseJson<{ sessions: CodeSession[] }>(
    await fetchClientRead(`/api/code-sessions?${query}`))).sessions;
}

/** The caller's own conversations that work, wait or ended unseen, on any computer (MIN-1300). */
export async function fetchCodeActivity(): Promise<CodeSessionActivity[]> {
  return (await parseJson<{ sessions: CodeSessionActivity[] }>(
    await fetchClientRead("/api/code-sessions/activity"))).sessions;
}

/** One of the caller's conversations and what its agent last said to them: it ended, or it asks something. */
export async function fetchCodeNotice(id: string): Promise<{ session: CodeSession; notice: CodeNoticeEvent | null }> {
  return parseJson(await fetchClientRead(`${sessionPath(id)}/notice`));
}

/** The caller saw how the conversation's last turn ended. */
export async function markCodeSessionReadApi(id: string): Promise<void> {
  await parseJson(await send(`${sessionPath(id)}/read`, "POST"));
}

/** The caller's own sessions stored as working on this computer. */
export async function fetchWorkingCodeSessions(deviceId: string): Promise<CodeSession[]> {
  const query = new URLSearchParams({ workingOn: deviceId });
  return (await parseJson<{ sessions: CodeSession[] }>(
    await fetchClientRead(`/api/code-sessions?${query}`))).sessions;
}

/** The agents at work in these projects, for their boards. */
export async function fetchRunningCodeAgents(projectIds: readonly string[]): Promise<RunningCodeAgent[]> {
  const query = new URLSearchParams(projectIds.map((id) => ["projectId", id]));
  return (await parseJson<{ agents: RunningCodeAgent[] }>(
    await fetchClientRead(`/api/code-sessions/running?${query}`))).agents;
}

/** A session and one page of its persisted events after `afterSeq`. */
async function fetchCodeSessionPage(id: string, afterSeq: number): Promise<CodeSessionPage> {
  return parseJson<CodeSessionPage>(await fetchClientRead(`${sessionPath(id)}?afterSeq=${afterSeq}`));
}

/** A session and every persisted event after `afterSeq`, reading page after page. */
export async function fetchCodeSessionSince(id: string, afterSeq: number): Promise<CodeSessionDetail> {
  const first = await fetchCodeSessionPage(id, afterSeq);
  const events = [...first.events];
  for (let next = first.nextAfterSeq; next !== null;) {
    const page = await fetchCodeSessionPage(id, next);
    events.push(...page.events);
    next = page.nextAfterSeq;
  }
  return { session: first.session, events };
}

/** The cache of one open conversation, refreshed when its row broadcasts (`lib/realtime-keys.ts`). */
export const codeSessionQueryKey = (id: string) => ["code-session", id] as const;

export async function createCodeSessionApi(input: CreateCodeSessionInput): Promise<CodeSession> {
  return (await parseJson<{ session: CodeSession }>(await send("/api/code-sessions", "POST", input))).session;
}

export async function updateCodeSessionApi(id: string, patch: UpdateCodeSessionInput): Promise<CodeSession> {
  return (await parseJson<{ session: CodeSession }>(await send(sessionPath(id), "PATCH", patch))).session;
}

/** Turns on or off the automatic fix of a failing CI for one of the session's pull requests. */
export async function setCodeAutoFixApi(id: string, pullRequestId: string, enabled: boolean): Promise<CodeSession> {
  return (await parseJson<{ session: CodeSession }>(
    await send(`${sessionPath(id)}/auto-fix`, "PUT", { pullRequestId, enabled }))).session;
}

/** Puts one of the caller's conversations on an issue of its project, or takes it off one (MIN-1355). */
export async function setCodeSessionIssueApi(id: string, issueId: string, linked: boolean): Promise<CodeSession> {
  return (await parseJson<{ session: CodeSession }>(
    await send(`${sessionPath(id)}/issue`, "PUT", { issueId, linked }))).session;
}

export async function deleteCodeSessionApi(id: string): Promise<void> {
  await parseJson(await send(sessionPath(id), "DELETE"));
}

/** Persists finished events; returns how many the server did not already have. */
export async function appendCodeEventsApi(id: string, events: CodeEvent[]): Promise<number> {
  return (await parseJson<{ added: number }>(
    await send(`${sessionPath(id)}/events`, "POST", { events }))).added;
}

/**
 * Sends the text being written to this person's other devices (MIN-1213). An
 * instance without the route, or without a key to seal it, answers `off`.
 */
export async function publishCodeLiveApi(id: string, items: CodeLiveItem[]): Promise<CodeLivePublishResult> {
  const response = await send(`${sessionPath(id)}/live`, "POST", { items });
  if (response.status === 404 || response.status === 405) return "off";
  return (await parseJson<{ live?: boolean }>(response)).live === false ? "off" : "sent";
}

/** The key that opens a session's live text, for its owner; null where there is none. */
export async function fetchCodeLiveKeyApi(id: string, version?: number): Promise<{ version: number; key: string } | null> {
  const query = version === undefined ? "" : `?version=${version}`;
  const response = await fetch(`${sessionPath(id)}/live${query}`, { cache: "no-store" });
  if (response.status === 404) return null;
  return parseJson<{ version: number; key: string }>(response);
}

/** Where the work of the worktrees on this computer stands, by worktree id. */
export async function fetchCodeWorktreeWork(
  worktrees: readonly CodeWorktreeWorkQuery[],
): Promise<Record<string, CodeWorktreeWork>> {
  if (worktrees.length === 0) return {};
  return (await parseJson<{ work: Record<string, CodeWorktreeWork> }>(
    await send("/api/code-sessions/worktrees", "POST", { worktrees }))).work;
}

/** Every machine of the caller, online or not (MIN-1200, MIN-1212). */
export async function fetchCodeDevices(): Promise<CodeDevice[]> {
  return (await parseJson<{ devices: CodeDevice[] }>(await fetchClientRead("/api/code-devices"))).devices;
}

const devicePath = (id: string) => `/api/code-devices/${encodeURIComponent(id)}`;

/** This installation is online, with its ready CLIs and, when they changed, what they declare. */
export async function sendCodeHeartbeatApi(deviceId: string, heartbeat: CodeHeartbeat): Promise<void> {
  await parseJson(await fetch(devicePath(deviceId), {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(heartbeat),
  }));
}

/** What this computer's coding agents used of their plans, for the account's other devices (MIN-1431). */
export async function sendCodeUsageApi(deviceId: string, plans: CodeMachineUsage): Promise<void> {
  await parseJson(await send(`${devicePath(deviceId)}/usage`, "PUT", { plans }));
}

/** The plans of the account's online computers, which are asked to read them again. */
export async function watchCodeUsageApi(): Promise<CodeUsageMachine[]> {
  return (await parseJson<{ machines: CodeUsageMachine[] }>(await send("/api/code-devices/usage", "POST"))).machines;
}

/** This installation is closing; sent even while the page unloads. It stays listed, offline. */
export function leaveCodeDeviceApi(deviceId: string): void {
  void fetch(`${devicePath(deviceId)}/leave`, { method: "POST", keepalive: true }).catch(() => {});
}

export interface ClaimedCodeWork {
  commands: CodeMachineCommand[];
  requests: CodeMachineRequest[];
  deletions: CodeSessionDeletion[];
}

/**
 * Takes the commands other devices sent to this machine and, when its shell
 * can delete them, the CLI sessions of deleted conversations (MIN-1361).
 */
export async function claimCodeCommandsApi(deviceId: string, takesDeletions: boolean): Promise<ClaimedCodeWork> {
  const { commands, requests = [], deletions = [] } = await parseJson<Pick<ClaimedCodeWork, "commands"> & Partial<ClaimedCodeWork>>(
    await send(`${devicePath(deviceId)}/commands?requests=1${takesDeletions ? "&deletions=1" : ""}`, "POST"));
  return { commands, requests, deletions };
}

/** This computer deleted these conversations' CLI sessions. */
export async function confirmCodeDeletionsApi(deviceId: string, sessionIds: readonly string[]): Promise<void> {
  await parseJson(await send(`${devicePath(deviceId)}/deletions`, "POST", { sessionIds }));
}

/** This computer's answer to a request it took (MIN-1292). */
export async function answerCodeMachineRequestApi(deviceId: string, requestId: string, answer: CodeMachineRequestAnswer): Promise<void> {
  const path = `/api/code-machine-requests/${encodeURIComponent(requestId)}?device=${encodeURIComponent(deviceId)}`;
  await parseJson(await send(path, "PATCH", answer));
}

/** Renames one of the caller's machines or changes its icon (MIN-1212). */
export async function updateCodeDeviceApi(deviceId: string, patch: CodeMachinePatch): Promise<CodeDevice> {
  return (await parseJson<{ device: CodeDevice }>(await send(devicePath(deviceId), "PATCH", patch))).device;
}

/** Replaces the projects one of the caller's runners is shared with (MIN-1215); none stops sharing it. */
export async function shareCodeDeviceApi(deviceId: string, projectIds: readonly string[]): Promise<CodeDevice> {
  return (await parseJson<{ device: CodeDevice }>(await send(`${devicePath(deviceId)}/shares`, "PUT", { projectIds }))).device;
}

/** Removes one of the caller's machines; a runner's token stops working at once. */
export async function removeCodeDeviceApi(deviceId: string): Promise<void> {
  await parseJson(await send(devicePath(deviceId), "DELETE"));
}

/** Asks a runner to install its latest version. */
export async function updateCodeRunnerApi(deviceId: string): Promise<CodeCommandState> {
  const response = await send(`${devicePath(deviceId)}/update`, "POST");
  if (response.status === 409) throw new CodeDeviceOfflineError();
  return (await parseJson<{ command: CodeCommandState }>(response)).command;
}

/** A pairing code for a new machine, with the name and icon it will have. */
export async function createRunnerPairingApi(input: { name: string | null; icon: string | null }): Promise<RunnerPairingCode> {
  return (await parseJson<{ pairing: RunnerPairingCode }>(await send("/api/code-runners/pairings", "POST", input))).pairing;
}

/** Whether the machine a pairing code creates has paired yet. */
export async function fetchRunnerPairingApi(deviceId: string): Promise<{ status: "pending" | "paired" | "expired" }> {
  return parseJson(await fetchClientRead(`/api/code-runners/pairings/${encodeURIComponent(deviceId)}`));
}

/**
 * Thrown when the computer that runs the session is offline, or no longer
 * shared with the session's project (MIN-1215), or its minddy is too old to
 * run the session without a folder (MIN-1308).
 */
export class CodeDeviceOfflineError extends Error {
  constructor(readonly reason: "device_offline" | "not_shared" | "unsupported" = "device_offline") {
    super(reason);
  }
}

/** Sends a command to a session that runs on another computer of the caller. */
export async function sendCodeCommandApi(sessionId: string, command: CodeCommandInput): Promise<CodeCommandState> {
  const response = await send(`${sessionPath(sessionId)}/commands`, "POST", command);
  if (response.status === 409) {
    const reason = (await response.json().catch(() => null) as { error?: string } | null)?.error;
    throw new CodeDeviceOfflineError(reason === "not_shared" || reason === "unsupported" ? reason : "device_offline");
  }
  return (await parseJson<{ command: CodeCommandState }>(response)).command;
}

const commandPath = (id: string) => `/api/code-commands/${encodeURIComponent(id)}`;

export async function fetchCodeCommandApi(commandId: string): Promise<CodeCommandState> {
  return (await parseJson<{ command: CodeCommandState }>(await fetchClientRead(commandPath(commandId)))).command;
}

/** The report of a command this installation took. */
export async function finishCodeCommandApi(commandId: string, result: CodeCommandResult): Promise<void> {
  await parseJson(await send(commandPath(commandId), "PATCH", result));
}

/** Time between two reads of a command's progress. */
const COMMAND_POLL_MS = 1_000;
/** A command taken but not reported by then is treated as running: starting a CLI takes a while. */
const COMMAND_WAIT_MS = 90_000;

/**
 * Waits until the computer that runs the session took a command and ran it,
 * or until it failed. A command nobody takes fails as `device_offline` once
 * its time is up (`CODE_COMMAND_TTL_MS`). A command still running after
 * `COMMAND_WAIT_MS` is returned as taken: it will run.
 *
 * That time starts once the project's repository is cloned (MIN-1344): a
 * first clone can take longer, and can fail at its end. `onCloning` hears it
 * begin and end. The server fails a clone its runner stopped reporting.
 */
export async function waitForCodeCommandApi(commandId: string,
  { pollMs = COMMAND_POLL_MS, waitMs = COMMAND_WAIT_MS, onCloning }: {
    pollMs?: number; waitMs?: number; onCloning?: (cloning: boolean) => void;
  } = {}): Promise<CodeCommandState> {
  let deadline = Date.now() + waitMs;
  /** The last read that said it clones; null once it no longer does. */
  let cloning: CodeCommandState | null = null;
  /** Reads failed in a row. A device that slept through the clone gets to read again, whatever the clock says. */
  let missed = 0;
  for (;;) {
    await new Promise((resolve) => setTimeout(resolve, pollMs));
    let state: CodeCommandState | null = null;
    try {
      state = await fetchCodeCommandApi(commandId);
    } catch {
      // A read that failed is tried again on the next round.
    }
    if (state && (state.status === "done" || state.status === "failed")) return state;
    missed = state ? 0 : missed + 1;
    if (state && Boolean(state.cloning) !== (cloning !== null)) onCloning?.(state.cloning === true);
    if (state) cloning = state.cloning ? state : null;
    if (cloning) {
      if (missed * pollMs >= waitMs) return cloning;
      deadline = Date.now() + waitMs;
    } else if (Date.now() >= deadline) {
      return state ?? { id: commandId, status: "failed", reason: "failed" };
    }
  }
}

/** Time between two reads of a request to a runner: a listing comes back within a second or two. */
const REQUEST_POLL_MS = 500;

/**
 * Asks one of the caller's runners for a folder listing, or to link a folder
 * to a project (MIN-1212), and waits for its answer. A runner offline, or
 * one that does not answer before the request's time is up, fails as
 * `device_offline`; a desktop app as `unsupported`.
 */
export async function askCodeMachineApi(deviceId: string, input: CodeMachineRequestInput,
  { signal, pollMs = REQUEST_POLL_MS }: { signal?: AbortSignal; pollMs?: number } = {}): Promise<CodeMachineRequestAnswer> {
  const response = await send(`${devicePath(deviceId)}/requests`, "POST", input);
  if (response.status === 409) {
    const reason = (await response.json().catch(() => null) as { error?: string } | null)?.error;
    return { status: "failed", reason: reason === "unsupported" ? "unsupported" : "device_offline" };
  }
  const { request } = await parseJson<{ request: { id: string } }>(response);
  const path = `/api/code-machine-requests/${encodeURIComponent(request.id)}`;
  // The instance fails a request nobody answered in its time; past that, so does the page.
  const deadline = Date.now() + CODE_COMMAND_TTL_MS + 15_000;
  for (;;) {
    await new Promise((resolve) => setTimeout(resolve, pollMs));
    if (signal?.aborted) throw new DOMException("Aborted", "AbortError");
    let state: CodeMachineRequestState | null = null;
    try {
      state = (await parseJson<{ request: CodeMachineRequestState }>(await fetchClientRead(path))).request;
    } catch {
      // A read that failed is tried again on the next round; the request ends on its own.
    }
    if (state?.status === "done" || state?.status === "failed") return withoutId(state);
    if (Date.now() >= deadline) return { status: "failed", reason: "device_offline" };
  }
}

function withoutId(state: Extract<CodeMachineRequestState, { status: "done" | "failed" }>): CodeMachineRequestAnswer {
  if (state.status === "failed") return { status: "failed", reason: state.reason };
  return "listing" in state ? { status: "done", listing: state.listing } : { status: "done", folderName: state.folderName };
}
