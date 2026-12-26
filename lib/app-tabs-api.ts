"use client";

import { createUuid } from "@/lib/create-uuid";
import type { AppTab, AppTabPatch } from "./app-tabs";
import { withClientRequestDeadline } from "./client-request-deadline";
import { fetchClientRead, prepareClientSession } from "./client-read";

export class AppTabRequestError extends Error {
  constructor(public code: string, public tab?: AppTab, public status?: number) { super(code); }
}

/** A connection that died while the machine slept must not hold the write queue. */
export const APP_TAB_WRITE_TIMEOUT_MS = 15_000;
/** Pauses between attempts: long enough for a waking network or a server restart. */
export const APP_TAB_RETRY_DELAYS_MS = [500, 1_500, 4_000, 8_000] as const;

/** Network, timeout and server failures. A refusal answers the write: it is final. */
function isTemporaryWriteFailure(error: unknown): boolean {
  if (!(error instanceof AppTabRequestError)) return true;
  return error.status !== undefined && (error.status >= 500 || error.status === 408 || error.status === 429);
}

/** Resolves after `ms`, or as soon as the network returns; rejects on abort. */
function pause(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const settle = (finish: () => void) => () => {
      clearTimeout(timer);
      globalThis.removeEventListener?.("online", online);
      signal.removeEventListener("abort", aborted);
      finish();
    };
    const online = settle(resolve);
    const aborted = settle(() => reject(signal.reason));
    const timer = setTimeout(online, ms);
    globalThis.addEventListener?.("online", online);
    signal.addEventListener("abort", aborted, { once: true });
    if (signal.aborted) aborted();
  });
}

/**
 * Repeats a tab write through temporary failures. `retried` tells the
 * operation that an earlier attempt may have reached the server without its
 * answer coming back.
 */
export async function retryAppTabWrite<T>(operation: (retried: boolean) => Promise<T>, signal: AbortSignal): Promise<T> {
  let renewed = false;
  for (let failures = 0, retried = false; ; retried = true) {
    try { return await operation(retried); }
    catch (error) {
      if (signal.aborted) throw error;
      if (error instanceof AppTabRequestError && error.status === 401 && !renewed) {
        // The access token may have expired while the window was away.
        renewed = true;
        try { await prepareClientSession(); } catch { throw error; }
        continue;
      }
      if (!isTemporaryWriteFailure(error) || failures >= APP_TAB_RETRY_DELAYS_MS.length) throw error;
      await pause(APP_TAB_RETRY_DELAYS_MS[failures++], signal);
    }
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const url = `/api/me/app-tabs${path}`;
  const headers = { "Content-Type": "application/json" };
  const read = async (response: Response): Promise<T> => {
    // A proxy answers a restarting server with an HTML or empty body.
    const data = await response.json().catch(() => null);
    if (!response.ok || data === null) {
      throw new AppTabRequestError(data?.code ?? "database", data?.tab, response.ok ? 502 : response.status);
    }
    return data as T;
  };
  if (!init?.method) return read(await fetchClientRead(url, { ...init, headers }));
  return withClientRequestDeadline(async (signal) => read(await fetch(url, { ...init, headers, signal })),
    APP_TAB_WRITE_TIMEOUT_MS, init.signal);
}
export const fetchAppTabs = (signal?: AbortSignal) => request<AppTab[]>("", { signal });
export async function createAppTab(ensure: boolean, id = createUuid(), signal?: AbortSignal): Promise<AppTab> {
  return (await request<{ tab: AppTab }>("", { method: "POST", body: JSON.stringify({ ensure, id }), signal })).tab;
}
export async function patchAppTab(tab: AppTab, patch: AppTabPatch, signal?: AbortSignal, retried = false): Promise<AppTab> {
  try {
    return (await request<{ tab: AppTab }>(`/${tab.id}`, { method: "PATCH", body: JSON.stringify({ revision: tab.revision, patch }), signal })).tab;
  } catch (error) {
    // The conflict is this very write, applied by an attempt whose answer was lost.
    if (retried && error instanceof AppTabRequestError && error.code === "conflict" && error.tab) {
      const stored = error.tab;
      if ((Object.keys(patch) as (keyof AppTabPatch)[]).every((key) => stored[key] === patch[key])) return stored;
    }
    throw error;
  }
}
export async function deleteAppTab(tab: AppTab, signal?: AbortSignal): Promise<void> {
  await request(`/${tab.id}`, { method: "DELETE", body: JSON.stringify({ revision: tab.revision }), signal });
}
export async function moveAppTab(tab: AppTab, beforeId: string | null, signal?: AbortSignal, retried = false): Promise<AppTab[]> {
  const move = async (revision: number) => (await request<{ tabs: AppTab[] }>(`/${tab.id}/move`, {
    method: "POST", body: JSON.stringify({ revision, beforeId }), signal,
  })).tabs;
  try { return await move(tab.revision); }
  catch (error) {
    // A lost answer already moved the tab: asking for the same place again changes nothing.
    if (retried && error instanceof AppTabRequestError && error.code === "conflict" && error.tab) return move(error.tab.revision);
    throw error;
  }
}
