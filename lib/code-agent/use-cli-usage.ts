"use client";

import { useEffect, useMemo, useSyncExternalStore } from "react";
import { useQueries, useQueryClient } from "@tanstack/react-query";

import { CODE_AGENT_CLIS, type CodeAgentCli } from "./capabilities";
import type { CodeCliUsage } from "./usage";
import { useCodeClis } from "./use-code-desktop";

/**
 * The plans of the coding agents connected on this computer, shown with
 * minddy's own usage. A device preference, since the CLIs are this
 * computer's: shown or not, and the agents the person hid.
 */
export interface CodeUsagePreferences {
  shown: boolean;
  hidden: CodeAgentCli[];
}

const KEY = "minddy-code-cli-usage";
const DEFAULTS: CodeUsagePreferences = { shown: true, hidden: [] };
/** While a usage view is open, the plans are read again this often; a finished turn reads them at once. */
const REFRESH_MS = 60_000;

const watchers = new Set<() => void>();
let cached: { raw: string | null; value: CodeUsagePreferences } | null = null;

function readRaw(): string | null {
  try {
    return window.localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

function parse(raw: string | null): CodeUsagePreferences {
  if (!raw) return DEFAULTS;
  try {
    const value = JSON.parse(raw) as Partial<CodeUsagePreferences>;
    return {
      shown: value.shown !== false,
      hidden: Array.isArray(value.hidden)
        ? CODE_AGENT_CLIS.filter((cli) => value.hidden!.includes(cli))
        : [],
    };
  } catch {
    return DEFAULTS;
  }
}

function readPreferences(): CodeUsagePreferences {
  const raw = readRaw();
  if (cached?.raw !== raw) cached = { raw, value: parse(raw) };
  return cached.value;
}

function subscribe(watcher: () => void): () => void {
  watchers.add(watcher);
  const onStorage = (event: StorageEvent) => {
    if (event.key === KEY) watcher();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    watchers.delete(watcher);
    window.removeEventListener("storage", onStorage);
  };
}

export function writeCodeUsagePreferences(next: CodeUsagePreferences): void {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Storage is blocked: the choice lasts until the page reloads.
    cached = { raw: readRaw(), value: next };
  }
  for (const watcher of watchers) watcher();
}

export function useCodeUsagePreferences(): CodeUsagePreferences {
  return useSyncExternalStore(subscribe, readPreferences, () => DEFAULTS);
}

const usageKey = (cli: CodeAgentCli) => ["code-cli-usage", cli] as const;

/**
 * The CLIs signed in on this computer whose plan reports a usage, with it.
 * `live` reads them again while the view is open; every view reads them
 * again when a code session's turn ends. Empty on the web.
 */
export function useCodeCliUsage({ live }: { live: boolean }): {
  /** The CLIs that can report a plan, hidden or not, for the settings. */
  available: CodeAgentCli[];
  /** The plans to show: none when the person turned the section off. */
  usages: CodeCliUsage[];
  loading: boolean;
} {
  const { bridge, statuses } = useCodeClis();
  const preferences = useCodeUsagePreferences();
  const queryClient = useQueryClient();
  const readable = bridge?.usage ? bridge : null;
  const connected = useMemo(
    () => (statuses ?? []).filter((status) => status.installed && status.signedIn !== false).map((status) => status.cli),
    [statuses],
  );
  const results = useQueries({
    queries: connected.map((cli) => ({
      queryKey: usageKey(cli),
      queryFn: () => readable!.usage!(cli),
      enabled: readable !== null && preferences.shown,
      staleTime: 20_000,
      refetchInterval: live ? REFRESH_MS : (false as const),
      refetchOnWindowFocus: true,
    })),
  });

  // A turn that ends has used some of a plan: read them again.
  useEffect(() => {
    if (!readable || !preferences.shown) return;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const off = readable.onEvent((message) => {
      if (!message.events.some((event) => event.type === "turn_finished")) return;
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => void queryClient.invalidateQueries({ queryKey: ["code-cli-usage"] }), 1_500);
    });
    return () => {
      off();
      if (timer) clearTimeout(timer);
    };
  }, [readable, preferences.shown, queryClient]);

  const reported = results.flatMap((result) => (result.data ? [result.data] : []));
  return {
    available: reported.map((usage) => usage.cli),
    usages: preferences.shown ? reported.filter((usage) => !preferences.hidden.includes(usage.cli)) : [],
    // `isPending`, not `isLoading`: the latter is false while a persisted cache rehydrates.
    loading: preferences.shown && readable !== null && results.some((result) => result.isPending),
  };
}
