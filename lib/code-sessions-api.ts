"use client";

import { fetchClientRead } from "./client-read";
import type { CodeEvent } from "./code-agent/events";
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
