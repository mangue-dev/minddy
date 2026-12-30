"use client";

import { AppTooltip } from "@/components/ui/app-tooltip";
import { GROUP_SURFACE } from "@/components/ui/card";
import { PageHeading } from "@/components/page-heading";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowDown01Icon, ArrowLeft01Icon, ArrowRight01Icon, Download01Icon, FilterIcon, Globe02Icon, SparklesIcon, WorkHistoryIcon } from "@hugeicons/core-free-icons";
import { useCallback, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useFormatter, useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { FilterMenu, filterFacet, filterToggle } from "@/components/filter-menu";
import { AdminHeaderActions } from "@/components/admin/admin-header-slot";
import { RowsSkeleton } from "@/components/loading-skeletons";
import { cn } from "@/lib/utils";
import { oncePerPress } from "@/lib/overlay-dismiss";
import { AppIcon } from "@/components/icon";
import { ModelBadge } from "@/components/model-badge";
import { ModelLogo, ProviderLogo } from "@/components/model-logo";
import { EmptyState } from "@/components/empty-state";
import { SEGMENT_UI } from "@/components/billing/usage-segment-ui";
import { ChangeBadge, Sparkline, StackedBarChart, type SeriesStyle } from "@/components/admin/cost-charts";
import { ADMIN_COST_FEATURES } from "@/lib/ai-features";
import { AI_ROUTING_METHODS, AI_TASK_TIERS, type AiRoutingMethod, type AiTaskTier } from "@/lib/ai-router";
import type { AdminFinance } from "@/lib/types";
import type { MessageKey } from "@/lib/i18n-keys";
import { formatModelName } from "@/lib/model-display";
import { getAgentProvider } from "@/lib/agent-providers";
import {
  ADMIN_COST_GROUPS,
  buildCostsCsv,
  costGroupOf,
  costsCsvFileName,
  costTotals,
  dailyValues,
  filterCostRows,
  hasCostFilters,
  NO_FILTERS,
  OTHER_SERIES,
  rankBy,
  relativeChange,
  splitPeriods,
  stackedSeries,
  windowDays,
  type AdminCostGroupId,
  type CostFilters,
} from "@/lib/admin-costs";
import { ADMIN_SECTIONS, adminSectionAnchor } from "@/lib/admin-sections";
import { AdminUsagePlans } from "@/components/admin/admin-usage-plans";
import { useAdminCapabilities } from "@/lib/use-admin-capabilities";
import { useInstanceUsagePlans } from "@/lib/use-instance-usage-plans";
import type { CostsUsagePlanFilter } from "@/lib/instance-usage-plans";
import { MetaList } from "@/components/ui/meta-list";

/**
 * `/admin` → “Costs” tab (MIN-92, MIN-829). Modelled on the activity page of
 * OpenRouter: four headline figures, each with its trend and its change
 * against the previous period; who spends (features) and on what (models);
 * then the same spending per day, by model and by family. Everything follows
 * the period and the filters at the top. Revenue, MRR and margin left with the
 * commercial dashboard.
 *
 * Amounts are in dollars, the ledger's currency, like OpenRouter's.
 *
 * Access locked on the server side by `app/(app)/admin/layout.tsx` + the API.
 */

/**
 * The translator of the `Admin` namespace, as passed to the subcomponents of
 * this file. Without the namespace, `ReturnType<typeof useTranslations>` types
 * `t` against every key of the catalog and TypeScript gives up (TS2589).
 */
type AdminT = ReturnType<typeof useTranslations<"Admin">>;

const PERIODS = [7, 30, 90] as const;
const RUNS_PAGE_SIZE = 10;
const SERIES_LIMIT = 5;
/** The server caches the ledger for five minutes: polling faster reads nothing new. */
const BACKGROUND_REFRESH_MS = 5 * 60 * 1000;

/** Fixed tints, contrast ≥ 3:1 on light and dark backgrounds; “other” stays gray. */
const MODEL_COLORS = [
  "bg-pink-500",
  "bg-blue-500",
  "bg-emerald-500",
  "bg-amber-500",
  "bg-violet-500",
  "bg-orange-500",
  "bg-cyan-500",
  "bg-lime-500",
];
const OTHER_COLOR = "bg-slate-400";

/** The feature families, in the icons and colors billing already uses. */
const GROUP_UI: Record<AdminCostGroupId, { icon: AppIcon; text: string; bar: string; labelKey: MessageKey<"Admin"> }> = {
  numo: { icon: SEGMENT_UI.numo.icon, text: SEGMENT_UI.numo.text, bar: "bg-blue-500", labelKey: "costs.groups.numo" },
  routines: { icon: SEGMENT_UI.routines.icon, text: SEGMENT_UI.routines.text, bar: "bg-sky-500", labelKey: "costs.groups.routines" },
  automations: { icon: SEGMENT_UI.automations.icon, text: SEGMENT_UI.automations.text, bar: "bg-fuchsia-500", labelKey: "costs.groups.automations" },
  pr_security: { icon: SEGMENT_UI.pr_security.icon, text: SEGMENT_UI.pr_security.text, bar: "bg-usage-security", labelKey: "costs.groups.pr_security" },
  dictation: { icon: SEGMENT_UI.dictation.icon, text: SEGMENT_UI.dictation.text, bar: "bg-amber-500", labelKey: "costs.groups.dictation" },
  feedback: { icon: SEGMENT_UI.feedback.icon, text: SEGMENT_UI.feedback.text, bar: "bg-emerald-500", labelKey: "costs.groups.feedback" },
  site: { icon: Globe02Icon, text: "text-rose-600 dark:text-rose-400", bar: "bg-rose-500", labelKey: "costs.groups.site" },
  other: { icon: SparklesIcon, text: "text-slate-500 dark:text-slate-400", bar: OTHER_COLOR, labelKey: "costs.groups.other" },
};

interface RunRow {
  run_id: string;
  feature: string;
  cost: number;
  calls: number;
  tokens: number;
  first_at: string;
  model: string | null;
}
interface RoutingStats {
  /** `requests` counts runs (MIN-1131): absent before its migration. */
  by_tier: Array<{ tier: string; calls: number; requests?: number; cost: number | string }>;
  by_model: Array<{ tier: string; model: string; calls: number; cost: number | string }>;
  by_method: Array<{ routed_by: string; tier: string; calls: number; requests?: number }>;
  classifier: { calls: number; cost: number | string } | null;
}
interface Stats {
  recent_runs: RunRow[];
  /** The Auto router's view (MIN-1097); absent before its migration. */
  routing?: RoutingStats;
}
interface RunCall {
  id: string;
  seq: number;
  feature: string;
  model: string | null;
  prompt_tokens: number | null;
  completion_tokens: number | null;
  cost: number | null;
  /**
   * CALCULATED cost, not reported (MIN-216): an abandoned stream is billed
   * without the `usage` object ever arriving. Shown “≈”.
   */
  estimated?: boolean;
}

/** USD with enough digits for calls worth a fraction of a cent. */
function fmtCost(n: number | null | undefined): string {
  const v = n ?? 0;
  if (v === 0) return "$0";
  if (v < 0.0001) return "<$0.0001";
  if (v < 0.01) return `$${v.toFixed(4)}`;
  if (v < 100) return `$${v.toFixed(2)}`;
  return `$${Math.round(v).toLocaleString("en-US")}`;
}
function fmtInt(n: number | null | undefined): string {
  return (n ?? 0).toLocaleString();
}

export function AdminCostsDashboard() {
  const t = useTranslations("Admin");
  const tCommon = useTranslations("Common");
  const format = useFormatter();
  const [days, setDays] = useState<number>(30);
  const [filters, setFilters] = useState<CostFilters>(NO_FILTERS);
  // The usage plans of a self-hosted instance with an instance AI (MIN-864):
  // their section, and a filter the server applies (the rows carry no account).
  const capabilities = useAdminCapabilities();
  const usagePlansShown = capabilities.configured("instanceAi") === true && !capabilities.cloud;
  const usagePlans = useInstanceUsagePlans(usagePlansShown).data?.plans ?? [];
  const [usagePlan, setUsagePlan] = useState<CostsUsagePlanFilter>("all");

  const featureLabel = useCallback(
    (feature: string) =>
      ADMIN_COST_FEATURES.includes(feature)
        ? // `feature` comes from the API: key assembled at runtime, kept by
          // the `ADMIN_COST_FEATURES.includes` just above.
          t(`costs.features.${feature}` as MessageKey<"Admin">)
        : feature,
    [t],
  );
  const modelLabel = useCallback(
    (model: string) => (model ? formatModelName(model) || model : t("costs.noModel")),
    [t],
  );
  const providerLabel = useCallback((provider: string) => getAgentProvider(provider)?.label ?? provider, []);

  // Cached per window, so coming back to this tab paints at once. The quiet
  // re-read keeps the figures on screen when it fails, and only runs while the
  // page is visible (react-query pauses interval refetches in the background).
  const costsQuery = useQuery({
    queryKey: ["admin", "costs", days, usagePlan],
    queryFn: async () => {
      const plan = usagePlan === "all" ? "" : `&plan=${encodeURIComponent(usagePlan)}`;
      const [financeRes, statsRes] = await Promise.all([
        fetch(`/api/admin/finance?days=${days}${plan}`),
        fetch(`/api/admin/ai-usage?days=${days}`),
      ]);
      if (!financeRes.ok) throw new Error(`HTTP ${financeRes.status}`);
      if (!statsRes.ok) throw new Error(`HTTP ${statsRes.status}`);
      return {
        finance: (await financeRes.json()) as AdminFinance,
        stats: ((await statsRes.json()) as { stats: Stats }).stats,
      };
    },
    staleTime: 60 * 1000,
    refetchInterval: BACKGROUND_REFRESH_MS,
  });
  const finance = costsQuery.data?.finance ?? null;
  const stats = costsQuery.data?.stats ?? null;
  const loading = costsQuery.isPending;
  const error = costsQuery.data ? null : ((costsQuery.error as Error | null)?.message ?? null);

  const view = useMemo(() => {
    if (!finance) return null;
    const dayList = windowDays(finance.windowStartDay, finance.windowDays);
    const { current: allCurrent } = splitPeriods(finance.breakdown, finance.windowStartDay);
    const filtered = filterCostRows(finance.breakdown, filters);
    const { current, previous } = splitPeriods(filtered, finance.windowStartDay);
    // A model keeps its color everywhere on the page: its rank by spend.
    const modelRank = rankBy(current, (row) => row.model).map((entry) => entry.key);
    return {
      dayList,
      current,
      totals: costTotals(current),
      previousTotals: costTotals(previous),
      hasPrevious: previous.length > 0,
      models: rankBy(allCurrent, (row) => row.model).map((entry) => entry.key),
      // Several providers only on an instance that shares more than one key
      // (MIN-852): the provider menu and ranking stay hidden otherwise.
      providers: rankBy(allCurrent, (row) => row.provider).map((entry) => entry.key).filter(Boolean),
      modelRank,
      topFeatures: rankBy(current, (row) => row.feature),
      topModels: rankBy(current, (row) => row.model),
      topProviders: rankBy(current, (row) => row.provider),
      byModel: stackedSeries(current, dayList, (row) => row.model, (row) => row.costUsd, SERIES_LIMIT),
      byGroup: stackedSeries(current, dayList, (row) => costGroupOf(row.feature), (row) => row.costUsd, ADMIN_COST_GROUPS.length),
      requestsByModel: stackedSeries(current, dayList, (row) => row.model, (row) => row.calls, SERIES_LIMIT),
    };
  }, [finance, filters]);

  const modelStyle = useCallback(
    (key: string): SeriesStyle => {
      if (key === OTHER_SERIES) return { label: t("costs.otherSeries"), color: OTHER_COLOR };
      const rank = view?.modelRank.indexOf(key) ?? -1;
      return { label: modelLabel(key), color: rank >= 0 && rank < MODEL_COLORS.length ? MODEL_COLORS[rank] : OTHER_COLOR };
    },
    [modelLabel, t, view],
  );
  const groupStyle = useCallback(
    (key: string): SeriesStyle => {
      const ui = GROUP_UI[key as AdminCostGroupId] ?? GROUP_UI.other;
      return { label: t(ui.labelKey), color: ui.bar };
    },
    [t],
  );
  const dayLabel = useCallback(
    (iso: string) => format.dateTime(new Date(`${iso}T00:00:00Z`), { day: "numeric", month: "short", timeZone: "UTC" }),
    [format],
  );
  const compact = useCallback(
    (value: number) => format.number(value, { notation: "compact", maximumFractionDigits: 1 }),
    [format],
  );

  const filtered = hasCostFilters(filters) || usagePlan !== "all";
  const severalProviders = (view?.providers.length ?? 0) > 1;

  // Built from the rows on screen (MIN-1076): the file follows the period and
  // the filters exactly, and only an administrator ever received the data
  // (`/api/admin/finance` is gated like the rest of the console).
  const exportCsv = useCallback(() => {
    if (!view || !finance) return;
    const csv = buildCostsCsv(view.current, view.dayList);
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = costsCsvFileName(finance.windowDays, view.dayList.at(-1) ?? finance.windowStartDay);
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }, [finance, view]);
  const kpiDays = useMemo(() => view?.dayList.map(dayLabel) ?? [], [view, dayLabel]);

  return (
    /* The width and margins come from the shell (`admin-dashboard`). */
    <div className="flex flex-col gap-5">
      <PageHeading as="h2" title={t("costs.title")} description={t("costs.subtitle")} />
      {/* The filters and the period drive the whole tab: they sit in the
          pane's header, the filters behind one button as on the board. */}
      <AdminHeaderActions>
        <FilterMenu
          label={tCommon("filters")}
          trigger={
            <Button variant="ghost" size="icon-sm" aria-label={tCommon("filters")}>
              <HugeiconsIcon icon={FilterIcon} className={cn("size-4", filtered && "text-primary")} />
            </Button>
          }
          actions={[
            filterFacet({
              id: "feature",
              label: t("costs.facetFeature"),
              count: filters.group === "all" ? 0 : 1,
              children: ADMIN_COST_GROUPS.map((group) => filterToggle({
                id: group,
                label: t(GROUP_UI[group].labelKey),
                icon: <AppIcon icon={GROUP_UI[group].icon} className={cn("size-3.5", GROUP_UI[group].text)} strokeWidth={2} />,
                active: filters.group === group,
                onToggle: () => setFilters((prev) => ({ ...prev, group: prev.group === group ? "all" : group })),
              })),
            }),
            ...((view?.models.length ?? 0) > 0 ? [filterFacet({
              id: "model",
              label: t("costs.facetModel"),
              count: filters.model === "all" ? 0 : 1,
              children: (view?.models ?? []).map((model) => filterToggle({
                id: model || "none",
                label: modelLabel(model),
                icon: model ? <ModelLogo model={model} size={14} /> : undefined,
                active: filters.model === model,
                onToggle: () => setFilters((prev) => ({ ...prev, model: prev.model === model ? "all" : model })),
              })),
            })] : []),
            ...(severalProviders ? [filterFacet({
              id: "provider",
              label: t("costs.facetProvider"),
              count: filters.provider === "all" ? 0 : 1,
              children: (view?.providers ?? []).map((provider) => filterToggle({
                id: provider,
                label: providerLabel(provider),
                icon: <ProviderLogo provider={provider} size={14} />,
                active: filters.provider === provider,
                onToggle: () => setFilters((prev) => ({ ...prev, provider: prev.provider === provider ? "all" : provider })),
              })),
            })] : []),
            ...(usagePlans.length > 0 ? [filterFacet({
              id: "usage-plan",
              label: t("usagePlans.facet"),
              count: usagePlan === "all" ? 0 : 1,
              children: [
                ...usagePlans.map((plan) => filterToggle({
                  id: plan.id,
                  label: plan.name,
                  active: usagePlan === plan.id,
                  onToggle: () => setUsagePlan((prev) => (prev === plan.id ? "all" : plan.id)),
                })),
                filterToggle({
                  id: "none",
                  label: t("usagePlans.unlimited"),
                  active: usagePlan === "none",
                  onToggle: () => setUsagePlan((prev) => (prev === "none" ? "all" : "none")),
                }),
              ],
            })] : []),
            {
              id: "clear",
              label: t("costs.clearFilters"),
              separatorBefore: true,
              disabled: !filtered,
              onSelect: () => {
                setFilters(NO_FILTERS);
                setUsagePlan("all");
              },
            },
          ]}
        />
        <Button variant="ghost" size="icon-sm" aria-label={t("costs.exportCsv")} disabled={!view} onClick={exportCsv}>
          <HugeiconsIcon icon={Download01Icon} className="size-4" />
        </Button>
        <Select value={String(days)} onValueChange={(value) => setDays(Number(value))}>
          {/* A pill like every control of the content header, so its ends stay
              concentric with the pane's corner. */}
          <SelectTrigger size="sm" className="w-auto rounded-full data-[size=sm]:rounded-full" aria-label={t("costs.periodLabel")}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent align="end">
            {PERIODS.map((period) => (
              <SelectItem key={period} value={String(period)}>
                {t("costs.period", { days: period })}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </AdminHeaderActions>

      {error ? (
        <div className="rounded-lg border border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive">
          {t("costs.loadError")}
        </div>
      ) : loading || !finance || !stats || !view ? (
        <div className="space-y-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[0, 1, 2, 3].map((index) => <Skeleton key={index} className="h-28 rounded-xl" />)}
          </div>
          <Skeleton className="h-64 w-full rounded-xl" />
          <Skeleton className="h-56 w-full rounded-xl" />
        </div>
      ) : (
        <>
          <section
            id={adminSectionAnchor(ADMIN_SECTIONS.costsSummary)}
            aria-label={t("costs.summaryTitle")}
            className="flex scroll-mt-20 flex-col gap-2 rounded-xl"
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <KpiCard
                days={kpiDays}
                format={fmtCost}
                label={t("costs.kpiSpend")}
                value={fmtCost(view.totals.costUsd)}
                trend={dailyValues(view.current, view.dayList, (row) => row.costUsd)}
                tone="text-orange-500"
                change={view.hasPrevious ? relativeChange(view.totals.costUsd, view.previousTotals.costUsd) : null}
                t={t}
              />
              <KpiCard
                days={kpiDays}
                format={compact}
                label={t("costs.kpiRequests")}
                value={compact(view.totals.calls)}
                trend={dailyValues(view.current, view.dayList, (row) => row.calls)}
                tone="text-blue-500"
                change={view.hasPrevious ? relativeChange(view.totals.calls, view.previousTotals.calls) : null}
                t={t}
              />
              <KpiCard
                days={kpiDays}
                format={compact}
                label={t("costs.kpiTokens")}
                value={compact(view.totals.tokens)}
                trend={dailyValues(view.current, view.dayList, (row) => row.promptTokens + row.completionTokens)}
                tone="text-violet-500"
                change={view.hasPrevious ? relativeChange(view.totals.tokens, view.previousTotals.tokens) : null}
                t={t}
              />
              <KpiCard
                days={kpiDays}
                format={fmtCost}
                label={t("costs.kpiCostPerMillion")}
                value={view.totals.costPerMillion === null ? "—" : fmtCost(view.totals.costPerMillion)}
                trend={view.dayList.map((day) => {
                  const rows = view.current.filter((row) => row.day === day);
                  return costTotals(rows).costPerMillion;
                })}
                tone="text-emerald-500"
                change={view.hasPrevious ? relativeChange(view.totals.costPerMillion, view.previousTotals.costPerMillion) : null}
                t={t}
              />
            </div>
            {view.totals.unknownCostCalls > 0 ? (
              <p className="text-xs text-muted-foreground">
                {t("costs.unknownCostCalls", { count: view.totals.unknownCostCalls })}
              </p>
            ) : null}
            {view.totals.computedCostCalls > 0 ? (
              <p className="text-xs text-muted-foreground">
                {t("costs.computedCostCalls", { count: view.totals.computedCostCalls })}
              </p>
            ) : null}
          </section>

          <div className={cn("grid grid-cols-1 gap-4", severalProviders ? "lg:grid-cols-3" : "lg:grid-cols-2")}>
            <RankCard
              id={adminSectionAnchor(ADMIN_SECTIONS.costsByFeature)}
              title={t("costs.topFeaturesTitle")}
              empty={t("costs.empty")}
              entries={view.topFeatures.slice(0, 6).map((entry) => {
                const ui = GROUP_UI[costGroupOf(entry.key)];
                return {
                  key: entry.key,
                  leading: <AppIcon icon={ui.icon} className={cn("size-4 shrink-0", ui.text)} strokeWidth={2} />,
                  label: featureLabel(entry.key),
                  detail: t(ui.labelKey),
                  value: fmtCost(entry.costUsd),
                  share: view.totals.costUsd > 0 ? entry.costUsd / view.totals.costUsd : 0,
                  shareColor: ui.bar,
                };
              })}
            />
            <RankCard
              title={t("costs.topModelsTitle")}
              empty={t("costs.empty")}
              entries={view.topModels.slice(0, 6).map((entry) => ({
                key: entry.key || "none",
                leading: entry.key ? <ModelLogo model={entry.key} size={16} /> : <span className={cn("size-2.5 rounded-full", OTHER_COLOR)} />,
                label: modelLabel(entry.key),
                detail: t("costs.callCount", { count: entry.calls }),
                value: fmtCost(entry.costUsd),
                share: view.totals.costUsd > 0 ? entry.costUsd / view.totals.costUsd : 0,
                shareColor: modelStyle(entry.key).color,
              }))}
            />
            {severalProviders ? (
              <RankCard
                title={t("costs.topProvidersTitle")}
                empty={t("costs.empty")}
                entries={view.topProviders.slice(0, 6).map((entry, index) => ({
                  key: entry.key || "none",
                  leading: entry.key ? <ProviderLogo provider={entry.key} size={16} /> : <span className={cn("size-2.5 rounded-full", OTHER_COLOR)} />,
                  label: entry.key ? providerLabel(entry.key) : "—",
                  detail: t("costs.callCount", { count: entry.calls }),
                  value: fmtCost(entry.costUsd),
                  share: view.totals.costUsd > 0 ? entry.costUsd / view.totals.costUsd : 0,
                  shareColor: MODEL_COLORS[index] ?? OTHER_COLOR,
                }))}
              />
            ) : null}
          </div>

          <ChartCard id={adminSectionAnchor(ADMIN_SECTIONS.costsChart)} title={t("costs.spendByModelTitle")}>
            <StackedBarChart
              series={view.byModel}
              styles={modelStyle}
              format={fmtCost}
              dayLabel={dayLabel}
              totalLabel={t("costs.total")}
              emptyLabel={t("costs.noData")}
              height="h-56"
            />
          </ChartCard>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <ChartCard title={t("costs.spendByGroupTitle")}>
              <StackedBarChart
                series={view.byGroup}
                styles={groupStyle}
                format={fmtCost}
                dayLabel={dayLabel}
                totalLabel={t("costs.total")}
                emptyLabel={t("costs.noData")}
              />
            </ChartCard>
            <ChartCard title={t("costs.requestsByModelTitle")}>
              <StackedBarChart
                series={view.requestsByModel}
                styles={modelStyle}
                format={compact}
                dayLabel={dayLabel}
                totalLabel={t("costs.total")}
                emptyLabel={t("costs.noData")}
              />
            </ChartCard>
          </div>

          {stats.routing ? <RoutingCard routing={stats.routing} modelLabel={modelLabel} t={t} /> : null}

          <RecentRuns
            runs={stats.recent_runs}
            featureLabel={featureLabel}
            t={t}
          />
        </>
      )}
      {usagePlansShown ? <AdminUsagePlans /> : null}
    </div>
  );
}

// ── headline figures ─────────────────────────────────────────────────────

function KpiCard({
  label,
  value,
  trend,
  days,
  format,
  tone,
  change,
  t,
}: {
  label: string;
  value: string;
  trend: Array<number | null>;
  /** Display label of each day of `trend`, for its hover tooltips. */
  days: string[];
  format: (value: number) => string;
  tone: string;
  change: number | null;
  t: AdminT;
}) {
  return (
    // A size container: below 16rem the sparkline moves under the value
    // instead of squeezing the label into one word per line.
    <div {...GROUP_SURFACE} className="@container flex min-w-0 flex-col gap-2 rounded-xl bg-control p-4">
      <div className="flex flex-col gap-2 @[16rem]:flex-row @[16rem]:items-start @[16rem]:justify-between @[16rem]:gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <span className="text-sm text-muted-foreground">{label}</span>
          <span className="text-2xl font-semibold tabular-nums tracking-tight">{value}</span>
        </div>
        <Sparkline values={trend} days={days} format={format} className={cn("w-full @[16rem]:w-28 @[16rem]:shrink-0", tone)} />
      </div>
      <ChangeBadge change={change} label={change === null ? t("costs.noPrevious") : t("costs.vsPrevious")} />
    </div>
  );
}

// ── top lists and chart frames ───────────────────────────────────────────

function ChartCard({ id, title, children }: { id?: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} {...GROUP_SURFACE} className="flex scroll-mt-20 flex-col gap-4 rounded-xl bg-control p-4 sm:p-5">
      <h3 className="text-sm font-semibold">{title}</h3>
      {children}
    </section>
  );
}

function RankCard({
  id,
  title,
  subtitle,
  empty,
  entries,
}: {
  id?: string;
  title: string;
  subtitle?: string;
  empty: string;
  entries: Array<{
    key: string;
    leading: React.ReactNode;
    label: string;
    detail: string;
    value: string;
    share: number;
    shareColor: string;
  }>;
}) {
  const format = useFormatter();
  return (
    <section id={id} {...GROUP_SURFACE} className="flex scroll-mt-20 flex-col gap-3 rounded-xl bg-control p-4 sm:p-5">
      <div className="flex flex-col gap-0.5">
        <h3 className="text-sm font-semibold">{title}</h3>
        {subtitle ? <p className="text-xs text-muted-foreground">{subtitle}</p> : null}
      </div>
      {entries.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted-foreground">{empty}</p>
      ) : (
        <ol className="flex flex-col gap-3">
          {entries.map((entry, index) => (
            <li key={entry.key} className="flex items-center gap-3">
              <span className="w-4 shrink-0 text-right text-xs tabular-nums text-muted-foreground">{index + 1}</span>
              <span className="flex size-5 shrink-0 items-center justify-center">{entry.leading}</span>
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="truncate text-sm font-medium">{entry.label}</span>
                  <span className="shrink-0 text-sm tabular-nums">{entry.value}</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                    <div className={cn("h-full rounded-full", entry.shareColor)} style={{ width: `${Math.max(entry.share * 100, entry.share > 0 ? 2 : 0)}%` }} />
                  </div>
                  <span className="flex w-28 shrink-0 justify-end gap-2 text-[0.6875rem] text-muted-foreground">
                    <span className="shrink-0 tabular-nums">{format.number(entry.share, { style: "percent" })}</span>{" "}
                    <span className="truncate">{entry.detail}</span>
                  </span>
                </div>
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

// ── the Auto router ──────────────────────────────────────────────────────

/**
 * The tiers are ordered, so they share one hue whose steps go from the lightest
 * task to the hardest; dark mode runs the ramp the other way, away from the card.
 */
const TIER_COLOR: Record<AiTaskTier, string> = {
  light: "bg-blue-400 dark:bg-blue-700",
  standard: "bg-blue-600 dark:bg-blue-400",
  complex: "bg-blue-900 dark:bg-blue-200",
};

/**
 * Where the Auto router sent the text calls of the period (MIN-1097). Two bars
 * set each tier's share of the calls against its share of the spend, which is
 * what the routing is for; the columns below give the figures and the models
 * each tier ran, then how the tier was chosen. That last part counts requests,
 * not calls (MIN-1131): a Numo turn decides once for all its loop steps.
 * Unfiltered: it reads the whole period.
 */
function RoutingCard({
  routing,
  modelLabel,
  t,
}: {
  routing: RoutingStats;
  modelLabel: (model: string) => string;
  t: AdminT;
}) {
  const format = useFormatter();
  const percent = (value: number) => format.number(value, { style: "percent", maximumFractionDigits: 0 });
  const tiers = AI_TASK_TIERS.map((tier) => {
    const row = routing.by_tier.find((entry) => entry.tier === tier);
    return {
      tier,
      label: t(`costs.routing.tiers.${tier}`),
      calls: Number(row?.calls ?? 0),
      // Absent before MIN-1131's migration, which counts calls only.
      requests: row?.requests === undefined ? null : Number(row.requests),
      cost: Number(row?.cost ?? 0),
      models: routing.by_model.filter((entry) => entry.tier === tier).slice(0, 4),
    };
  });
  const totalCalls = tiers.reduce((sum, tier) => sum + tier.calls, 0);
  const totalCost = tiers.reduce((sum, tier) => sum + tier.cost, 0);
  const shareOf = (value: number, total: number) => (total > 0 ? value / total : 0);
  const splits = [
    {
      key: "calls",
      label: t("costs.routing.calls"),
      total: format.number(totalCalls),
      shares: tiers.map((tier) => shareOf(tier.calls, totalCalls)),
    },
    {
      key: "spend",
      label: t("costs.routing.spend"),
      total: fmtCost(totalCost),
      shares: tiers.map((tier) => shareOf(tier.cost, totalCost)),
    },
  ];

  const requestsOf = (row: { calls: number; requests?: number }) => Number(row.requests ?? row.calls);
  const methodRequests = (method: AiRoutingMethod) =>
    routing.by_method.filter((row) => row.routed_by === method).reduce((sum, row) => sum + requestsOf(row), 0);
  const totalRequests = AI_ROUTING_METHODS.reduce((sum, method) => sum + methodRequests(method), 0);
  const classified = methodRequests("model") + methodRequests("heuristic");
  const classifiedTier = (tier: AiTaskTier) =>
    routing.by_method
      .filter((row) => row.routed_by !== "task" && row.tier === tier)
      .reduce((sum, row) => sum + requestsOf(row), 0);

  return (
    <section
      id={adminSectionAnchor(ADMIN_SECTIONS.costsRouting)}
      {...GROUP_SURFACE}
      className="flex scroll-mt-20 flex-col gap-5 rounded-xl bg-control p-4 sm:p-5"
    >
      <div className="flex flex-col gap-0.5">
        <h3 className="text-sm font-semibold">{t("costs.routing.title")}</h3>
        <p className="text-xs text-muted-foreground">{t("costs.routing.subtitle")}</p>
      </div>
      {totalCalls === 0 ? (
        <p className="py-6 text-center text-sm text-muted-foreground">{t("costs.noData")}</p>
      ) : (
        <>
          {/* The columns below print every share, so the bars stay out of the accessibility tree. */}
          <div aria-hidden className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 text-sm">
            {splits.map((split) => (
              <div key={split.key} className="col-span-full grid grid-cols-subgrid items-center">
                <span className="text-muted-foreground">{split.label}</span>
                <div className="flex h-2.5 gap-0.5 overflow-hidden rounded-full">
                  {split.shares.every((share) => share === 0) ? <span className="flex-1 bg-muted" /> : null}
                  {tiers.map(({ tier, label }, index) => split.shares[index] > 0 ? (
                    <AppTooltip key={tier} label={`${label} ${percent(split.shares[index])}`}>
                      <span className={cn("min-w-1 basis-0", TIER_COLOR[tier])} style={{ flexGrow: split.shares[index] }} />
                    </AppTooltip>
                  ) : null)}
                </div>
                <span className="text-right tabular-nums">{split.total}</span>
              </div>
            ))}
          </div>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {tiers.map(({ tier, label, calls, requests, cost, models }) => (
              <div key={tier} className="flex min-w-0 flex-col gap-3">
                <h4 className="flex items-center gap-2 text-sm font-medium">
                  <span aria-hidden className={cn("size-2 shrink-0 rounded-full", TIER_COLOR[tier])} />
                  {label}
                </h4>
                <dl className="grid grid-cols-[minmax(0,1fr)_auto_2.5rem] gap-x-2 gap-y-1 text-sm tabular-nums">
                  <dt className="text-muted-foreground">{t("costs.routing.calls")}</dt>
                  <dd className="text-right">{format.number(calls)}</dd>
                  <dd className="text-right text-muted-foreground">{percent(shareOf(calls, totalCalls))}</dd>
                  <dt className="text-muted-foreground">{t("costs.routing.spend")}</dt>
                  <dd className="text-right">{fmtCost(cost)}</dd>
                  <dd className="text-right text-muted-foreground">{percent(shareOf(cost, totalCost))}</dd>
                  {requests !== null ? (
                    <>
                      <dt className="text-muted-foreground">{t("costs.routing.requests")}</dt>
                      <dd className="text-right">{format.number(requests)}</dd>
                    </>
                  ) : null}
                </dl>
                {models.length > 0 ? (
                  <ul className="flex flex-col gap-2.5 border-t border-border pt-3">
                    {models.map((entry) => {
                      const share = shareOf(Number(entry.calls), calls);
                      return (
                        <li key={entry.model || "none"} className="flex flex-col gap-1">
                          <div className="flex items-center gap-2 text-sm">
                            {entry.model ? <ModelLogo model={entry.model} size={14} /> : <span className={cn("size-2 rounded-full", OTHER_COLOR)} />}
                            <span className="min-w-0 flex-1 truncate">{modelLabel(entry.model)}</span>
                            <span className="shrink-0 tabular-nums text-muted-foreground">{percent(share)}</span>
                          </div>
                          <div aria-hidden className="h-1 overflow-hidden rounded-full bg-muted">
                            <div className={cn("h-full rounded-full", TIER_COLOR[tier])} style={{ width: `${Math.max(share * 100, 2)}%` }} />
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                ) : null}
              </div>
            ))}
          </div>
          <dl className="grid grid-cols-1 gap-x-6 gap-y-1 border-t border-border pt-4 text-sm sm:grid-cols-[auto_minmax(0,1fr)] sm:gap-y-2">
            <dt className="text-muted-foreground">{t("costs.routing.chosenBy")}</dt>
            <dd className="mb-2 tabular-nums sm:mb-0">
              <MetaList
                items={AI_ROUTING_METHODS.map((method) => t(`costs.routing.methods.${method}`, {
                  share: percent(shareOf(methodRequests(method), totalRequests)),
                }))}
              />
            </dd>
            {classified > 0 ? (
              <>
                <dt className="text-muted-foreground">{t("costs.routing.classified", { count: classified })}</dt>
                <dd className="mb-2 tabular-nums sm:mb-0">
                  <MetaList items={tiers.map(({ tier, label }) => `${label} ${percent(classifiedTier(tier) / classified)}`)} />
                </dd>
              </>
            ) : null}
            {routing.classifier && Number(routing.classifier.calls) > 0 ? (
              <>
                <dt className="text-muted-foreground">{t("costs.routing.classifierCost")}</dt>
                <dd className="tabular-nums">
                  <MetaList
                    items={[
                      t("costs.callCount", { count: Number(routing.classifier.calls) }),
                      fmtCost(Number(routing.classifier.cost)),
                    ]}
                  />
                </dd>
              </>
            ) : null}
          </dl>
        </>
      )}
    </section>
  );
}

// ── recent runs, in the grammar of the billing usage history ─────────────

/**
 * The runs of the period, like the Billing page's usage history: one row per
 * run with its family icon, its feature and when it ran, plus — admin only —
 * its model and its exact cost. A row opens on its calls.
 */
function RecentRuns({
  runs,
  featureLabel,
  t,
}: {
  runs: RunRow[];
  featureLabel: (f: string) => string;
  t: AdminT;
}) {
  const [open, setOpen] = useState(true);
  const [group, setGroup] = useState<AdminCostGroupId | "all">("all");
  const [page, setPage] = useState(0);
  const shown = useMemo(
    () => runs.filter((run) => group === "all" || costGroupOf(run.feature) === group),
    [group, runs],
  );
  const pages = Math.max(1, Math.ceil(shown.length / RUNS_PAGE_SIZE));
  const current = shown.slice(page * RUNS_PAGE_SIZE, (page + 1) * RUNS_PAGE_SIZE);

  return (
    <Collapsible
      id={adminSectionAnchor(ADMIN_SECTIONS.costsLogs)}
      open={open}
      onOpenChange={setOpen}
      {...GROUP_SURFACE}
      className="scroll-mt-20 rounded-xl bg-control"
    >
      <CollapsibleTrigger className="group flex w-full items-center justify-between gap-3 px-4 py-3 text-left">
        <div className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1">
          <HugeiconsIcon icon={WorkHistoryIcon} className="size-4 shrink-0 text-foreground/70" strokeWidth={2} />
          <span className="text-sm font-semibold">{t("costs.logsTitle")}</span>
          <span className="w-full text-xs text-muted-foreground sm:w-auto">{t("costs.recentRunsHint")}</span>
        </div>
        <HugeiconsIcon
          icon={ArrowDown01Icon}
          className={cn("size-4 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")}
        />
      </CollapsibleTrigger>
      <CollapsibleContent>
        <div className="border-t border-border">
          <div className="flex justify-end px-4 py-3">
            <Select
              value={group}
              onValueChange={(value) => {
                setGroup(value as AdminCostGroupId | "all");
                setPage(0);
              }}
            >
              <SelectTrigger size="sm" className="w-full sm:w-60" aria-label={t("costs.filterFamily")}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent align="end">
                <SelectItem value="all">{t("costs.filterFamily")}</SelectItem>
                {ADMIN_COST_GROUPS.map((id) => (
                  <SelectItem key={id} value={id}>
                    {t(GROUP_UI[id].labelKey)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {shown.length === 0 ? (
            <div className="border-t border-border p-4">
              <EmptyState icon={<HugeiconsIcon icon={WorkHistoryIcon} className="size-6" />} description={t("costs.empty")} />
            </div>
          ) : (
            <>
              <ul className="divide-y divide-border border-t border-border">
                {current.map((run) => (
                  <RunRowItem key={run.run_id} run={run} featureLabel={featureLabel} t={t} />
                ))}
              </ul>
              {pages > 1 ? (
                <div className="flex items-center justify-between border-t border-border px-4 py-2">
                  <span className="text-xs tabular-nums text-muted-foreground">
                    {t("costs.runsPageOf", { page: page + 1, pages })}
                  </span>
                  <div className="flex items-center gap-1">
                    <Button variant="ghost" size="icon-sm" aria-label={t("costs.runsPrev")} disabled={page === 0} onClick={() => setPage(Math.max(0, page - 1))}>
                      <HugeiconsIcon icon={ArrowLeft01Icon} className="size-4" />
                    </Button>
                    <Button variant="ghost" size="icon-sm" aria-label={t("costs.runsNext")} disabled={page >= pages - 1} onClick={() => setPage(Math.min(pages - 1, page + 1))}>
                      <HugeiconsIcon icon={ArrowRight01Icon} className="size-4" />
                    </Button>
                  </div>
                </div>
              ) : null}
            </>
          )}
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
}

function RunRowItem({
  run,
  featureLabel,
  t,
}: {
  run: RunRow;
  featureLabel: (f: string) => string;
  t: AdminT;
}) {
  const format = useFormatter();
  const [open, setOpen] = useState(false);
  // A failed read is its own state, not an empty list: reopening the run
  // tries again instead of showing “no calls” for good.
  const [calls, setCalls] = useState<
    | { kind: "idle" }
    | { kind: "loading" }
    | { kind: "loaded"; calls: RunCall[] }
    | { kind: "failed" }
  >({ kind: "idle" });
  const ui = GROUP_UI[costGroupOf(run.feature)];

  const toggle = useCallback(async () => {
    const next = !open;
    setOpen(next);
    if (next && (calls.kind === "idle" || calls.kind === "failed")) {
      setCalls({ kind: "loading" });
      try {
        const res = await fetch(`/api/admin/ai-usage?run=${run.run_id}`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = (await res.json()) as { calls?: RunCall[] };
        setCalls({ kind: "loaded", calls: data.calls ?? [] });
      } catch {
        setCalls({ kind: "failed" });
      }
    }
  }, [open, calls.kind, run.run_id]);

  return (
    <li>
      <button
        type="button"
        onClick={oncePerPress(() => void toggle())}
        aria-expanded={open}
        className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-start gap-x-3 gap-y-1 px-4 py-3 text-left hover:bg-muted/40 sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:items-center"
      >
        <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
          <AppIcon icon={ui.icon} className={cn("size-4 shrink-0", ui.text)} strokeWidth={2} />
          <span className="min-w-0 break-words text-sm text-foreground">{featureLabel(run.feature)}</span>
          {run.model ? <ModelBadge model={run.model} size={12} className="py-0" /> : null}
          {run.calls > 1 ? (
            <Badge variant="secondary" className="h-5 shrink-0 text-[0.625rem]">
              {t("costs.callCount", { count: run.calls })}
            </Badge>
          ) : null}
        </div>
        <span className="col-start-1 row-start-2 pl-6 text-xs tabular-nums text-muted-foreground sm:col-start-2 sm:row-start-1 sm:pl-0">
          {format.dateTime(new Date(run.first_at), { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
        </span>
        <span className="col-start-2 row-start-1 text-right text-sm font-medium tabular-nums sm:col-start-3">
          {fmtCost(run.cost)}
        </span>
      </button>
      {open ? (
        <div className="bg-muted/20 px-4 pb-3 pl-10">
          {calls.kind === "idle" || calls.kind === "loading" ? (
            <RowsSkeleton rows={3} label={t("costs.loadingCalls")} className="gap-2 py-3" />
          ) : calls.kind === "failed" ? (
            <p role="alert" className="py-3 text-xs text-destructive">{t("costs.callsLoadError")}</p>
          ) : calls.calls.length === 0 ? (
            <p className="py-3 text-xs text-muted-foreground">{t("costs.empty")}</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="text-left text-muted-foreground">
                    <th className="py-1 pr-3 font-medium">#</th>
                    <th className="py-1 pr-3 font-medium">{t("costs.colModel")}</th>
                    <th className="py-1 pr-3 text-right font-medium">{t("costs.colPrompt")}</th>
                    <th className="py-1 pr-3 text-right font-medium">{t("costs.colCompletion")}</th>
                    <th className="py-1 text-right font-medium">{t("costs.colCost")}</th>
                  </tr>
                </thead>
                <tbody>
                  {calls.calls.map((c) => (
                    <tr key={c.id} className="border-t border-border-subtle">
                      <td className="py-1 pr-3 tabular-nums text-muted-foreground">{c.seq + 1}</td>
                      <td className="py-1 pr-3">
                        {c.model ? <ModelBadge model={c.model} size={12} /> : <span className="text-muted-foreground">—</span>}
                      </td>
                      <td className="py-1 pr-3 text-right tabular-nums text-muted-foreground">{fmtInt(c.prompt_tokens)}</td>
                      <td className="py-1 pr-3 text-right tabular-nums text-muted-foreground">{fmtInt(c.completion_tokens)}</td>
                      <td className="py-1 text-right tabular-nums">
                        {c.cost == null ? (
                          // No cost returned and no published price (MIN-852):
                          // unknown, not free.
                          <AppTooltip label={t("costs.unknownCost")}>
                            <span
                              tabIndex={0}
                              aria-label={t("costs.unknownCost")}
                              className="cursor-help rounded-sm text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
                            >
                              —
                            </span>
                          </AppTooltip>
                        ) : (
                          <>
                            {c.estimated ? "≈ " : ""}
                            {fmtCost(c.cost)}
                          </>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : null}
    </li>
  );
}
