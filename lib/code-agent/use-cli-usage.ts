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
/**
 * The plans are read again this often while the window is visible, whether a
 * usage view is open or not: one that opens shows them at once and starts no
 * read of its own (MIN-1401). A finished turn reads them right away.
 */
const REFRESH_MS = 60_000;
/** A plan that can no longer be read stays shown this long: one failed read does not blank it. */
const KEEP_MS = 15 * 60_000;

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
 * Every view keeps them current, and they share their reads. Empty on the web.
 */
export function useCodeCliUsage({ includeHidden = false }: {
  /** Also reads the agents the person hid, which only the settings list. */
  includeHidden?: boolean;
} = {}): {
  /** The CLIs that can report a plan: with `includeHidden`, the hidden ones too. */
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
    () => (statuses ?? [])
      .filter((status) => status.installed && status.signedIn !== false
        && (includeHidden || !preferences.hidden.includes(status.cli)))
      .map((status) => status.cli),
    [statuses, includeHidden, preferences.hidden],
  );
  const results = useQueries({
    queries: connected.map((cli) => ({
      queryKey: usageKey(cli),
      queryFn: async () => {
        const usage = await readable!.usage!(cli);
        const last = queryClient.getQueryState<CodeCliUsage | null>(usageKey(cli));
        // The desktop answers null for a failed read as for an account without
        // a plan. An error keeps the last reading.
        if (!usage && last?.data && Date.now() - last.dataUpdatedAt < KEEP_MS) throw new Error("The plan could not be read.");
        return usage;
      },
      enabled: readable !== null && preferences.shown,
      staleTime: REFRESH_MS,
      refetchInterval: REFRESH_MS,
      refetchOnWindowFocus: true,
      retry: false,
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
