"use client";

import { fetchClientRead } from "./client-read";
import type { CodeEvent } from "./code-agent/events";
import {
  CODE_EVENT_READ_LIMIT,
  type CodeSession, type CodeSessionDetail, type CreateCodeSessionInput, type UpdateCodeSessionInput,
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

/** A session and its persisted events after `afterSeq`. */
export async function fetchCodeSession(id: string, afterSeq?: number): Promise<CodeSessionDetail> {
  const query = afterSeq === undefined ? "" : `?afterSeq=${afterSeq}`;
  return parseJson<CodeSessionDetail>(await fetchClientRead(`${sessionPath(id)}${query}`));
}

/**
 * A session and every persisted event after `afterSeq`, reading page after
 * page: one read returns at most `CODE_EVENT_READ_LIMIT` events.
 */
export async function fetchCodeSessionSince(id: string, afterSeq: number): Promise<CodeSessionDetail> {
  const first = await fetchCodeSession(id, afterSeq);
  const events = [...first.events];
  let page = first.events;
  while (page.length >= CODE_EVENT_READ_LIMIT) {
    page = (await fetchCodeSession(id, page[page.length - 1].seq)).events;
    events.push(...page);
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
