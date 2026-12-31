"use client";

import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";

import { useAuthOptional } from "@/lib/auth-context";
import { watchCodeUsageApi } from "@/lib/code-sessions-api";
import { CODE_MACHINE_USAGE_KEY } from "@/lib/query-keys";
import type { CodeAgentCli } from "./capabilities";
import { codePlanKey, isSameCodePlan, type CodeCliUsage, type CodeUsageMachine } from "./usage";
import { useCodeUsagePreferences } from "./use-cli-usage";
import { useCodeBridge } from "./use-code-desktop";

/** A view that shows the plans asks the computers for them this often, like the desktop app reads its own. */
const WATCH_MS = 60_000;
/** Without a view open, often enough for the popover to open on figures of a few minutes. */
const BACKGROUND_MS = 5 * 60_000;

/** A plan reported by the account's computers: once for a subscription signed in on several. */
export interface CodeMachinePlan {
  /** One per computer that has it, as the preferences hide them: `<machine id>/<plan key>`. */
  keys: string[];
  cli: CodeAgentCli;
  /** Null for the CLI's own account. */
  name: string | null;
  machines: Array<Pick<CodeUsageMachine, "id" | "name" | "platform">>;
  usage: CodeCliUsage;
}

/** Each plan once, with its latest reading and the computers that have it. */
export function codeMachinePlans(machines: readonly CodeUsageMachine[]): CodeMachinePlan[] {
  const plans: Array<CodeMachinePlan & { readAt: string }> = [];
  for (const machine of machines) {
    const { id, name, platform, readAt } = machine;
    if (!readAt) continue;
    for (const { cli, accountId, accountName, usage } of machine.plans) {
      const key = `${id}/${codePlanKey(cli, accountId)}`;
      // Two accounts of one computer are two plans, whatever their figures.
      const same = plans.find((plan) => !plan.machines.some((other) => other.id === id) && isSameCodePlan(plan.usage, usage));
      if (!same) {
        plans.push({ keys: [key], cli, name: accountName, machines: [{ id, name, platform }], usage, readAt });
        continue;
      }
      same.keys.push(key);
      same.machines.push({ id, name, platform });
      same.name ??= accountName;
      if (readAt > same.readAt) Object.assign(same, { usage, readAt });
    }
  }
  return plans.map(({ readAt: _readAt, ...plan }) => plan);
}

/**
 * The plans of the coding agents on the account's online computers (MIN-1431),
 * for a device that runs none: the web and the phone. Each read asks those
 * computers for new figures, and a broadcast brings them. The desktop app
 * reads its own computer's instead (`useCodeCliUsage`).
 */
export function useCodeMachineUsage({ watching = false, includeHidden = false }: {
  /** A view shows the figures now. */
  watching?: boolean;
  /** Also returns the plans the person hid, which only the settings list, and reads when the display is off. */
  includeHidden?: boolean;
} = {}): {
  /** One of the account's computers is online with a coding agent. */
  online: boolean;
  available: CodeMachinePlan[];
  usages: CodeMachinePlan[];
} {
  const userId = useAuthOptional()?.user?.id ?? null;
  const elsewhere = useCodeBridge() === null;
  const preferences = useCodeUsagePreferences();
  const query = useQuery({
    queryKey: CODE_MACHINE_USAGE_KEY,
    queryFn: watchCodeUsageApi,
    enabled: elsewhere && userId !== null && (preferences.shown || includeHidden),
    staleTime: watching ? WATCH_MS : BACKGROUND_MS,
    // No computer online: the next focus looks again.
    refetchInterval: ({ state }) => watching ? WATCH_MS : state.data?.length ? BACKGROUND_MS : false,
    refetchOnWindowFocus: true,
    retry: false,
  });
  const machines = elsewhere ? query.data : undefined;
  const available = useMemo(() => codeMachinePlans(machines ?? []), [machines]);
  return {
    online: (machines?.length ?? 0) > 0,
    available,
    usages: preferences.shown ? available.filter((plan) => !plan.keys.some((key) => preferences.hidden.includes(key))) : [],
  };
}
