import type { CodeAgentCli } from "./capabilities";

/**
 * How much of its subscription a CLI on this computer has used, as the CLI
 * itself reports it: Claude Code's `get_usage` control request, Codex's
 * `account/rateLimits/read`. Percentages only; a plan's price or credits in
 * money never leave the CLI.
 */

/** The span a limit counts over. */
export type CodeUsagePeriod = "session" | "week" | "month" | "other";

export interface CodeUsageWindow {
  period: CodeUsagePeriod;
  /** The model a limit applies to, when it applies to one model only. */
  model: string | null;
  /** Used, from 0 to 100. */
  percent: number;
  /** When the window starts again, in epoch milliseconds. */
  resetsAt: number | null;
}

export interface CodeCliUsage {
  cli: CodeAgentCli;
  windows: CodeUsageWindow[];
}

type Json = Record<string, unknown>;

function record(value: unknown): Json | null {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Json : null;
}

function percentOf(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : null;
}

function timeOf(value: unknown): number | null {
  if (typeof value === "string") {
    const time = Date.parse(value);
    return Number.isNaN(time) ? null : time;
  }
  // Codex counts in seconds.
  if (typeof value === "number" && Number.isFinite(value)) return value < 1e12 ? value * 1000 : value;
  return null;
}

const CLAUDE_PERIODS: Record<string, CodeUsagePeriod> = { session: "session", weekly: "week" };

/**
 * Claude Code's `get_usage` answer. Its `limits` list names each window the
 * plan has (the five-hour session, the week, the week of one model); a CLI
 * that predates the list gives `rate_limits.five_hour` and `seven_day`.
 * An account without a subscription (an API key) has none: null.
 */
export function claudeUsageOf(response: unknown): CodeCliUsage | null {
  const usage = record(response);
  if (!usage || usage.rate_limits_available === false) return null;
  const windows: CodeUsageWindow[] = [];
  if (Array.isArray(usage.limits)) {
    for (const item of usage.limits) {
      const limit = record(item);
      const percent = percentOf(limit?.percent_precise) ?? percentOf(limit?.percent);
      if (!limit || percent === null) continue;
      const scope = record(record(limit.scope)?.model);
      windows.push({
        period: CLAUDE_PERIODS[String(limit.group)] ?? "other",
        model: typeof scope?.display_name === "string" ? scope.display_name : null,
        percent,
        resetsAt: timeOf(limit.resets_at),
      });
    }
  } else {
    const limits = record(usage.rate_limits);
    for (const [key, period] of [["five_hour", "session"], ["seven_day", "week"]] as const) {
      const limit = record(limits?.[key]);
      const percent = percentOf(limit?.utilization_precise) ?? percentOf(limit?.utilization);
      if (limit && percent !== null) windows.push({ period, model: null, percent, resetsAt: timeOf(limit.resets_at) });
    }
  }
  return windows.length > 0 ? { cli: "claude", windows } : null;
}

function codexPeriod(minutes: unknown): CodeUsagePeriod {
  if (typeof minutes !== "number") return "other";
  if (minutes <= 24 * 60) return "session";
  if (minutes <= 8 * 24 * 60) return "week";
  if (minutes <= 31 * 24 * 60) return "month";
  return "other";
}

/**
 * Codex's `account/rateLimits/read` answer, or the `rateLimits` of its
 * `account/rateLimits/updated` notification: a primary and a secondary
 * window, each with its length in minutes.
 */
export function codexUsageOf(response: unknown): CodeCliUsage | null {
  const root = record(response);
  const limits = record(root?.rateLimits) ?? root;
  const windows: CodeUsageWindow[] = [];
  for (const key of ["primary", "secondary"]) {
    const limit = record(limits?.[key]);
    const percent = percentOf(limit?.usedPercent);
    if (!limit || percent === null) continue;
    windows.push({ period: codexPeriod(limit.windowDurationMins), model: null, percent, resetsAt: timeOf(limit.resetsAt) });
  }
  return windows.length > 0 ? { cli: "codex", windows } : null;
}
