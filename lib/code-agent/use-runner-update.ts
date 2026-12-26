"use client";

import { useCallback, useSyncExternalStore } from "react";
import { useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";

import { fetchCodeCommandApi, updateCodeRunnerApi } from "@/lib/code-sessions-api";
import { CODE_COMMANDS_KEY } from "@/lib/query-keys";
import type { CodeCommandState } from "./remote";
import { latestRunnerVersion } from "./runner-version";

/** Time between two reads of an update on its way: the runner first waits for its conversations to end. */
const UPDATE_POLL_MS = 5_000;

/** Kept in memory only (lib/query-provider.tsx): an update restored as done would hide the next one. */
export const runnerUpdateKey = (deviceId: string) => [...CODE_COMMANDS_KEY, "runner-update", deviceId] as const;

const onItsWay = (command: CodeCommandState | undefined) =>
  command?.status === "pending" || command?.status === "taken";

/** Asks a runner to update, and lets every view of that runner follow it. */
export async function requestRunnerUpdate(client: QueryClient, deviceId: string): Promise<void> {
  client.setQueryData(runnerUpdateKey(deviceId), await updateCodeRunnerApi(deviceId));
}

/** The update last asked of a runner from this page, followed until it ends; null when none was. */
export function useRunnerUpdate(deviceId: string): CodeCommandState | null {
  const client = useQueryClient();
  const key = runnerUpdateKey(deviceId);
  const { data } = useQuery<CodeCommandState>({
    queryKey: key,
    queryFn: () => {
      const command = client.getQueryData<CodeCommandState>(key);
      if (!command) throw new Error("No update was asked of this runner");
      return fetchCodeCommandApi(command.id);
    },
    enabled: (query) => onItsWay(query.state.data),
    refetchInterval: (query) => (onItsWay(query.state.data) ? UPDATE_POLL_MS : false),
  });
  return data ?? null;
}

/** For each machine whose update was put off on this device, the version it was put off for. */
const STORAGE_KEY = "minddy:code-machine-update-dismissed";
const listeners = new Set<() => void>();

function readDismissed(): Record<string, unknown> {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "{}");
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed as Record<string, unknown> : {};
  } catch {
    // Storage refused, or a damaged value: nothing was put off.
    return {};
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

/** Whether this machine's update was put off here, until minddy's next version. */
export function useMachineUpdateDismissal(deviceId: string): { dismissed: boolean; dismiss: () => void } {
  const latest = latestRunnerVersion();
  const dismissed = useSyncExternalStore(subscribe, () => readDismissed()[deviceId] === latest, () => false);
  const dismiss = useCallback(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...readDismissed(), [deviceId]: latest }));
    } catch {
      // Storage refused: the banner stays.
    }
    for (const listener of listeners) listener();
  }, [deviceId, latest]);
  return { dismissed, dismiss };
}
