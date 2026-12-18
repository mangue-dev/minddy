"use client";

import { fetchClientRead } from "./client-read";
import type { CodeEvent } from "./code-agent/events";
import type {
  CodeCommand, CodeCommandInput, CodeCommandResult, CodeCommandState, CodeDevice, CodeHeartbeat,
} from "./code-agent/remote";
import type { RunningCodeAgent } from "./code-agent/running-agents";
import type { CodeWorktreeWork, CodeWorktreeWorkQuery } from "./code-agent/worktree-cleanup";
import type {
  CodeSession, CodeSessionDetail, CodeSessionPage, CreateCodeSessionInput, UpdateCodeSessionInput,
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
    throw new Error((data as { error?: string } | null)?.error || text.trim() || "Request failed");
  }
  return data as T;
}

function send(path: string, method: "POST" | "PATCH" | "DELETE", body?: unknown): Promise<Response> {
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

/** The caller's own pull request and free sessions, across projects. */
export async function fetchMyCodeSessions(): Promise<CodeSession[]> {
  return (await parseJson<{ sessions: CodeSession[] }>(
    await fetchClientRead("/api/code-sessions?mine=1"))).sessions;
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

export async function deleteCodeSessionApi(id: string): Promise<void> {
  await parseJson(await send(sessionPath(id), "DELETE"));
}

/** Persists finished events; returns how many the server did not already have. */
export async function appendCodeEventsApi(id: string, events: CodeEvent[]): Promise<number> {
  return (await parseJson<{ added: number }>(
    await send(`${sessionPath(id)}/events`, "POST", { events }))).added;
}

/** Where the work of the worktrees on this computer stands, by worktree id. */
export async function fetchCodeWorktreeWork(
  worktrees: readonly CodeWorktreeWorkQuery[],
): Promise<Record<string, CodeWorktreeWork>> {
  if (worktrees.length === 0) return {};
  return (await parseJson<{ work: Record<string, CodeWorktreeWork> }>(
    await send("/api/code-sessions/worktrees", "POST", { worktrees }))).work;
}

/** The caller's desktop installations online now (MIN-1200). */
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

/** This installation is closing; sent even while the page unloads. */
export function forgetCodeDeviceApi(deviceId: string): void {
  void fetch(devicePath(deviceId), { method: "DELETE", keepalive: true }).catch(() => {});
}

/** Takes the commands other devices sent to the sessions this installation runs. */
export async function claimCodeCommandsApi(deviceId: string): Promise<CodeCommand[]> {
  return (await parseJson<{ commands: CodeCommand[] }>(await send(`${devicePath(deviceId)}/commands`, "POST"))).commands;
}

/** Thrown when the computer that runs the session is offline. */
export class CodeDeviceOfflineError extends Error {
  constructor() {
    super("device_offline");
  }
}

/** Sends a command to a session that runs on another computer of the caller. */
export async function sendCodeCommandApi(sessionId: string, command: CodeCommandInput): Promise<CodeCommandState> {
  const response = await send(`${sessionPath(sessionId)}/commands`, "POST", command);
  if (response.status === 409) throw new CodeDeviceOfflineError();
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
 */
export async function waitForCodeCommandApi(commandId: string,
  { pollMs = COMMAND_POLL_MS, waitMs = COMMAND_WAIT_MS }: { pollMs?: number; waitMs?: number } = {}): Promise<CodeCommandState> {
  const deadline = Date.now() + waitMs;
  for (;;) {
    await new Promise((resolve) => setTimeout(resolve, pollMs));
    let state: CodeCommandState | null = null;
    try {
      state = await fetchCodeCommandApi(commandId);
    } catch {
      // A read that failed is tried again on the next round.
    }
    if (state && (state.status === "done" || state.status === "failed")) return state;
    if (Date.now() >= deadline) return state ?? { id: commandId, status: "failed", reason: "failed" };
  }
}
