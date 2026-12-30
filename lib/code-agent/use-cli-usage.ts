"use client";

import { useEffect, useMemo, useSyncExternalStore } from "react";
import { useQueries, useQueryClient } from "@tanstack/react-query";

import { codeAccountsOf } from "./accounts";
import { CODE_AGENT_CLIS, type CodeAgentCli } from "./capabilities";
import type { CodeCliUsage } from "./usage";
import { useCodeClis } from "./use-code-desktop";

/**
 * The plans of the coding agents connected on this computer, shown with
 * minddy's own usage. A device preference, since the CLIs are this
 * computer's: shown or not, and the plans the person hid.
 */
export interface CodeUsagePreferences {
  shown: boolean;
  /** Keys of `CodePlan`. */
  hidden: string[];
}

/** The plan of one account of a CLI: each account has limits of its own (MIN-1280). */
export interface CodePlan {
  /** The CLI for its own account, `<cli>:<account id>` for one added to it. */
  key: string;
  cli: CodeAgentCli;
  accountId: string | null;
  /** Null for the CLI's own account. */
  name: string | null;
}

export type CodePlanUsage = CodePlan & { usage: CodeCliUsage };

const PLAN_KEY = new RegExp(`^(?:${CODE_AGENT_CLIS.join("|")})(?::[0-9a-f]{12})?$`);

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
        ? value.hidden.filter((key): key is string => typeof key === "string" && PLAN_KEY.test(key))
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

const usageKey = (plan: CodePlan) => ["code-cli-usage", plan.key] as const;

/**
 * The accounts signed in on this computer whose plan reports a usage, with it.
 * Every view keeps them current, and they share their reads. Empty on the web.
 */
export function useCodeCliUsage({ includeHidden = false }: {
  /** Also reads the plans the person hid, which only the settings list. */
  includeHidden?: boolean;
} = {}): {
  /** Those that can report a plan: with `includeHidden`, the hidden ones too. */
  available: CodePlanUsage[];
  /** The plans to show: none when the person turned the section off. */
  usages: CodePlanUsage[];
  loading: boolean;
} {
  const { bridge, statuses } = useCodeClis();
  const preferences = useCodeUsagePreferences();
  const queryClient = useQueryClient();
  const readable = bridge?.usage ? bridge : null;
  const connected = useMemo(
    () => (statuses ?? []).filter((status) => status.installed).flatMap((status) => codeAccountsOf(status)
      .filter((account) => account.signedIn !== false)
      .map(({ id, name }): CodePlan => ({ key: id ? `${status.cli}:${id}` : status.cli, cli: status.cli, accountId: id, name }))
      .filter((plan) => includeHidden || !preferences.hidden.includes(plan.key))),
    [statuses, includeHidden, preferences.hidden],
  );
  const results = useQueries({
    queries: connected.map((plan) => ({
      queryKey: usageKey(plan),
      queryFn: async () => {
        const usage = await readable!.usage!(plan.cli, plan.accountId);
        const last = queryClient.getQueryState<CodeCliUsage | null>(usageKey(plan));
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

  const reported = results.flatMap((result, index) => (result.data && connected[index] ? [{ ...connected[index], usage: result.data }] : []));
  return {
    available: reported,
    usages: preferences.shown ? reported.filter((plan) => !preferences.hidden.includes(plan.key)) : [],
    // `isPending`, not `isLoading`: the latter is false while a persisted cache rehydrates.
    loading: preferences.shown && readable !== null && results.some((result) => result.isPending),
  };
}
