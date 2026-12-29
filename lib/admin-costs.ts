/**
 * The admin Costs tab's arithmetic (MIN-829): filters, the period and the one
 * before it, the charts' series and the top lists, all derived from the
 * ledger aggregates of `/api/admin/finance` (`AdminCostRow`). Pure functions,
 * tested; the screen only draws them.
 */
import { ADMIN_EXTRA_COST_GROUPS } from "@/lib/ai-features";
import { USAGE_SEGMENTS } from "@/lib/billing-plans";
import { csvCell } from "@/lib/export/issues-csv";
import type { AdminCostRow } from "@/lib/types";

/**
 * The feature families of the Costs tab: the billing segments, plus what no
 * account pays for (the public site) and the rest. A feature keeps its billing
 * family, so the same color names the same spending on both screens.
 */
export type AdminCostGroupId =
  | "numo"
  | "routines"
  | "automations"
  | "pr_security"
  | "dictation"
  | "feedback"
  | "site"
  | "other";

export const ADMIN_COST_GROUPS: AdminCostGroupId[] = [
  "numo",
  "routines",
  "automations",
  "pr_security",
  "dictation",
  "feedback",
  "site",
  "other",
];

export function costGroupOf(feature: string): AdminCostGroupId {
  const segment = USAGE_SEGMENTS.find((entry) => (entry.features as readonly string[]).includes(feature));
  return segment?.id ?? ADMIN_EXTRA_COST_GROUPS[feature] ?? "other";
}

export interface CostFilters {
  group: AdminCostGroupId | "all";
  model: string | "all";
  /** The provider that served the calls (MIN-852): `openrouter`, `openai`… */
  provider: string | "all";
}

export const NO_FILTERS: CostFilters = { group: "all", model: "all", provider: "all" };

export function filterCostRows(rows: AdminCostRow[], filters: CostFilters): AdminCostRow[] {
  return rows.filter(
    (row) =>
      (filters.group === "all" || costGroupOf(row.feature) === filters.group) &&
      (filters.model === "all" || row.model === filters.model) &&
      (filters.provider === "all" || row.provider === filters.provider),
  );
}

export function hasCostFilters(filters: CostFilters): boolean {
  return filters.group !== "all" || filters.model !== "all" || filters.provider !== "all";
}

export interface CostTotals {
  costUsd: number;
  calls: number;
  tokens: number;
  /** Cached prompt tokens over prompt tokens; `null` without prompt tokens. */
  cacheHitRate: number | null;
  /** Cost per million tokens; `null` without tokens. */
  costPerMillion: number | null;
  /** Calls left out of `costUsd`: no cost returned and no published price. */
  unknownCostCalls: number;
  /** Calls whose cost was computed from their tokens rather than returned by the provider. */
  computedCostCalls: number;
}

export function costTotals(rows: AdminCostRow[]): CostTotals {
  let costUsd = 0;
  let calls = 0;
  let prompt = 0;
  let completion = 0;
  let cached = 0;
  let unknownCostCalls = 0;
  let computedCostCalls = 0;
  for (const row of rows) {
    costUsd += row.costUsd;
    calls += row.calls;
    prompt += row.promptTokens;
    completion += row.completionTokens;
    cached += row.cachedTokens;
    unknownCostCalls += row.unknownCostCalls;
    computedCostCalls += row.computedCostCalls;
  }
  const tokens = prompt + completion;
  return {
    costUsd,
    calls,
    tokens,
    cacheHitRate: prompt > 0 ? cached / prompt : null,
    costPerMillion: tokens > 0 ? (costUsd / tokens) * 1_000_000 : null,
    unknownCostCalls,
    computedCostCalls,
  };
}

/** Relative change; `null` when the previous period had nothing to compare with. */
export function relativeChange(current: number | null, previous: number | null): number | null {
  if (current === null || previous === null || previous === 0) return null;
  return (current - previous) / previous;
}

function isoDay(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** Every day of the window, oldest first: a day without calls is a zero, not a hole. */
export function windowDays(startDay: string, length: number): string[] {
  const start = new Date(`${startDay}T00:00:00Z`);
  return Array.from({ length }, (_, index) => {
    const day = new Date(start);
    day.setUTCDate(start.getUTCDate() + index);
    return isoDay(day);
  });
}

/** The rows of the window, and those of the window just before it. */
export function splitPeriods(
  rows: AdminCostRow[],
  startDay: string,
): { current: AdminCostRow[]; previous: AdminCostRow[] } {
  const current: AdminCostRow[] = [];
  const previous: AdminCostRow[] = [];
  for (const row of rows) (row.day >= startDay ? current : previous).push(row);
  return { current, previous };
}

export interface RankedEntry {
  key: string;
  costUsd: number;
  calls: number;
  tokens: number;
}

/** Totals per key, most expensive first. */
export function rankBy(rows: AdminCostRow[], keyOf: (row: AdminCostRow) => string): RankedEntry[] {
  const map = new Map<string, RankedEntry>();
  for (const row of rows) {
    const key = keyOf(row);
    const entry = map.get(key) ?? { key, costUsd: 0, calls: 0, tokens: 0 };
    entry.costUsd += row.costUsd;
    entry.calls += row.calls;
    entry.tokens += row.promptTokens + row.completionTokens;
    map.set(key, entry);
  }
  return [...map.values()].sort((a, b) => b.costUsd - a.costUsd || b.calls - a.calls || a.key.localeCompare(b.key));
}

/** The series key that gathers everything beyond the top entries. */
export const OTHER_SERIES = "__other__";

export interface StackedSeries {
  /** Series keys in drawing order, the “other” series last. */
  keys: string[];
  /** One entry per day: the value of each series. */
  days: Array<{ day: string; values: Record<string, number> }>;
}

/**
 * A stacked daily series: the `limit` keys that weigh most on `metric` get
 * their own color, the rest is summed under `OTHER_SERIES`.
 */
export function stackedSeries(
  rows: AdminCostRow[],
  days: string[],
  keyOf: (row: AdminCostRow) => string,
  metric: (row: AdminCostRow) => number,
  limit: number,
): StackedSeries {
  const weights = new Map<string, number>();
  for (const row of rows) weights.set(keyOf(row), (weights.get(keyOf(row)) ?? 0) + metric(row));
  const ranked = [...weights.entries()].filter(([, weight]) => weight > 0).sort((a, b) => b[1] - a[1]);
  const top = ranked.slice(0, limit).map(([key]) => key);
  const keys = ranked.length > limit ? [...top, OTHER_SERIES] : top;
  const byDay = new Map(days.map((day) => [day, Object.fromEntries(keys.map((key) => [key, 0])) as Record<string, number>]));
  for (const row of rows) {
    const values = byDay.get(row.day);
    if (!values) continue;
    const key = top.includes(keyOf(row)) ? keyOf(row) : OTHER_SERIES;
    if (key in values) values[key] += metric(row);
  }
  return { keys, days: days.map((day) => ({ day, values: byDay.get(day)! })) };
}

/** One value per day, for a sparkline. */
export function dailyValues(rows: AdminCostRow[], days: string[], metric: (row: AdminCostRow) => number): number[] {
  const byDay = new Map(days.map((day) => [day, 0]));
  for (const row of rows) if (byDay.has(row.day)) byDay.set(row.day, byDay.get(row.day)! + metric(row));
  return days.map((day) => byDay.get(day)!);
}

// ── CSV export (MIN-1076) ───────────────────────────────────────────────────

/**
 * The columns of the Costs export. One table rather than three files: the
 * `section` column says which breakdown a row belongs to, so a spreadsheet
 * filter or pivot separates them. Feature, model and provider are the
 * ledger's stable ids, not translated labels, so two exports compare whatever
 * the language. `unknown_cost_requests` counts the requests left out of
 * `cost_usd` because their price is unknown (MIN-852).
 */
export const COSTS_CSV_HEADERS = [
  "section",
  "day",
  "feature",
  "family",
  "model",
  "provider",
  "requests",
  "input_tokens",
  "output_tokens",
  "cached_tokens",
  "cost_usd",
  "unknown_cost_requests",
] as const;

interface CsvTotals {
  calls: number;
  unknownCostCalls: number;
  promptTokens: number;
  completionTokens: number;
  cachedTokens: number;
  costUsd: number;
}

function sumRows(rows: AdminCostRow[], keyOf: (row: AdminCostRow) => string): Map<string, CsvTotals> {
  const map = new Map<string, CsvTotals>();
  for (const row of rows) {
    const key = keyOf(row);
    const entry = map.get(key) ?? { calls: 0, unknownCostCalls: 0, promptTokens: 0, completionTokens: 0, cachedTokens: 0, costUsd: 0 };
    entry.calls += row.calls;
    entry.unknownCostCalls += row.unknownCostCalls;
    entry.promptTokens += row.promptTokens;
    entry.completionTokens += row.completionTokens;
    entry.cachedTokens += row.cachedTokens;
    entry.costUsd += row.costUsd;
    map.set(key, entry);
  }
  return map;
}

/**
 * A dollar amount at the ledger's precision: calls worth a fraction of a cent
 * stay visible, and the sum of a column matches the screen's total. Rounding
 * to 8 decimals drops float noise (`0.30000000000000004`).
 */
function csvUsd(value: number): string {
  return String(Math.round(value * 1e8) / 1e8);
}

/**
 * The Costs tab as a CSV file: the spend per day over the window (a day
 * without calls is a zero row, as on the charts), then the breakdown by
 * feature, by model and by provider, most expensive first. `rows` are the rows of the
 * window as the screen shows them, period and filters already applied.
 * BOM and CRLF let Excel open it as is, like the issues export.
 */
export function buildCostsCsv(rows: AdminCostRow[], days: string[]): string {
  const lines = [COSTS_CSV_HEADERS.map(csvCell).join(",")];
  const push = (cells: Record<(typeof COSTS_CSV_HEADERS)[number], string>) =>
    lines.push(COSTS_CSV_HEADERS.map((header) => csvCell(cells[header])).join(","));
  const metrics = (totals: CsvTotals | undefined) => ({
    requests: String(totals?.calls ?? 0),
    input_tokens: String(totals?.promptTokens ?? 0),
    output_tokens: String(totals?.completionTokens ?? 0),
    cached_tokens: String(totals?.cachedTokens ?? 0),
    cost_usd: csvUsd(totals?.costUsd ?? 0),
    unknown_cost_requests: String(totals?.unknownCostCalls ?? 0),
  });
  const blank = { day: "", feature: "", family: "", model: "", provider: "" };

  const byDay = sumRows(rows, (row) => row.day);
  for (const day of days) {
    push({ ...blank, section: "day", day, ...metrics(byDay.get(day)) });
  }
  const byFeature = sumRows(rows, (row) => row.feature);
  for (const { key } of rankBy(rows, (row) => row.feature)) {
    push({ ...blank, section: "feature", feature: key, family: costGroupOf(key), ...metrics(byFeature.get(key)) });
  }
  const byModel = sumRows(rows, (row) => row.model);
  for (const { key } of rankBy(rows, (row) => row.model)) {
    push({ ...blank, section: "model", model: key, ...metrics(byModel.get(key)) });
  }
  const byProvider = sumRows(rows, (row) => row.provider);
  for (const { key } of rankBy(rows, (row) => row.provider)) {
    push({ ...blank, section: "provider", provider: key, ...metrics(byProvider.get(key)) });
  }
  return `﻿${lines.join("\r\n")}\r\n`;
}

/**
 * `minddy-costs-30d-2026-12-06.csv`: the window's length and its last day, so
 * two exports of the same day over different periods keep distinct names.
 */
export function costsCsvFileName(windowLength: number, lastDay: string): string {
  return `minddy-costs-${windowLength}d-${lastDay}.csv`;
}
