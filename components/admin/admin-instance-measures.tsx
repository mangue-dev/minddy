"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useFormatter, useTranslations } from "next-intl";
import { SettingsGroup } from "@/components/settings/settings-ui";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { ADMIN_SECTIONS, adminSectionAnchor } from "@/lib/admin-sections";
import {
  INSTANCE_MEASURE_RANGES,
  isInstanceMeasureRange,
  type InstanceMeasure,
  type InstanceMeasureRange,
  type InstanceMeasuresView,
} from "@/lib/instance-ops";
import { cn } from "@/lib/utils";

const MEASURES: InstanceMeasure[] = ["cpu", "memory", "disk"];

const AXIS_FORMAT = {
  day: { hour: "numeric" },
  week: { weekday: "short" },
  month: { day: "numeric", month: "short" },
} as const;
const POINT_FORMAT = { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" } as const;

/** The points the axis names: every four hours, each day, or every five days. */
function axisLabels(points: InstanceMeasuresView["points"], range: InstanceMeasureRange): Set<number> {
  const labels = new Set<number>();
  let days = 0;
  points.forEach(({ at }, index) => {
    const date = new Date(at);
    if (range === "day") {
      if (date.getMinutes() === 0 && date.getHours() % 4 === 0) labels.add(index);
      return;
    }
    const previous = points[index - 1];
    if (!previous || new Date(previous.at).getDate() === date.getDate()) return;
    if (range === "week" || days % 5 === 0) labels.add(index);
    days += 1;
  });
  // A label starts at its point: one at the very end would leave the card.
  return new Set([...labels].filter((index) => index < points.length * 0.94));
}

/** The line of a measure in a 100 × 100 box, broken where nothing was recorded. */
function linePath(values: Array<number | null>): string {
  return values
    .map((value, index) => {
      if (value === null) return "";
      const x = (((index + 0.5) / values.length) * 100).toFixed(2);
      const point = `${x} ${(100 - value * 100).toFixed(2)}`;
      // A point alone still draws a dot: a line of no length with round caps.
      return values[index - 1] == null ? `M${point}L${point}` : `L${point}`;
    })
    .join("");
}

/**
 * How much of the processor, the memory and the disk was used over time. One
 * chart per measure on the same time axis, so a rise in one can be compared
 * with the others; each runs from 0 to 100%. The hover target is the column
 * of a moment across the three charts.
 */
export function InstanceMeasuresGroup() {
  const t = useTranslations("Admin");
  const format = useFormatter();
  const [range, setRange] = useState<InstanceMeasureRange>("day");
  const [hovered, setHovered] = useState<number | null>(null);
  const { data } = useQuery({
    queryKey: ["admin-instance-measures", range],
    queryFn: async (): Promise<InstanceMeasuresView | null> => {
      const res = await fetch(`/api/admin/instance/measures?range=${range}`, { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return ((await res.json()) as { measures?: InstanceMeasuresView | null }).measures ?? null;
    },
    staleTime: 60_000,
    refetchInterval: 5 * 60_000,
    // The charts of the former range stay until the new ones arrive.
    placeholderData: (previous) => previous,
  });
  if (!data) return null;

  const percent = (value: number) => format.number(value, { style: "percent", maximumFractionDigits: 0 });
  const labels: Record<InstanceMeasure, string> = { cpu: t("health.cpu"), memory: t("health.memory"), disk: t("health.disk") };
  const { points, highest } = data;
  const labelled = axisLabels(points, range);

  return (
    <SettingsGroup
      id={adminSectionAnchor(ADMIN_SECTIONS.instanceMeasures)}
      title={t("health.measures.title")}
      variant="block"
      action={
        <Select
          value={range}
          onValueChange={(next) => {
            if (!isInstanceMeasureRange(next)) return;
            setHovered(null);
            setRange(next);
          }}
        >
          <SelectTrigger size="sm" className="w-auto rounded-full data-[size=sm]:rounded-full" aria-label={t("health.measures.range")}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent align="end">
            {INSTANCE_MEASURE_RANGES.map((value) => (
              <SelectItem key={value} value={value}>{t(`health.measures.${value}`)}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      }
    >
      {data.readings < 2 ? (
        <p className="py-6 text-center text-sm text-muted-foreground">{t("health.measures.empty")}</p>
      ) : (
        <div className="relative" onPointerLeave={() => setHovered(null)}>
          <div className="flex flex-col gap-5">
            {MEASURES.map((measure) => {
              const top = highest[measure];
              if (top === null) return null;
              const value = hovered === null ? null : points[hovered]?.[measure] ?? null;
              return (
                <figure key={measure}>
                  <figcaption className="mb-2 flex items-baseline justify-between gap-3 text-sm">
                    <span className="font-medium">{labels[measure]}</span>
                    <span className="text-xs text-muted-foreground tabular-nums">{t("health.measures.highest", { value: top })}</span>
                  </figcaption>
                  <div className="flex gap-2">
                    <div className="flex h-20 w-9 shrink-0 flex-col justify-between text-right text-[0.6875rem] leading-none text-muted-foreground tabular-nums" aria-hidden>
                      <span>{percent(1)}</span>
                      <span>{percent(0)}</span>
                    </div>
                    <div className="relative h-20 min-w-0 flex-1 border-b border-border">
                      <div className="absolute inset-x-0 top-0 border-t border-dashed border-border-subtle" aria-hidden />
                      <div className="absolute inset-x-0 top-1/2 border-t border-dashed border-border-subtle" aria-hidden />
                      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible text-primary" aria-hidden>
                        <path
                          d={linePath(points.map((point) => point[measure]))}
                          fill="none"
                          stroke="currentColor"
                          strokeWidth={1.75}
                          strokeLinejoin="round"
                          strokeLinecap="round"
                          vectorEffect="non-scaling-stroke"
                        />
                      </svg>
                      {hovered !== null && value !== null ? (
                        <span
                          className="absolute size-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary ring-2 ring-control"
                          style={{ left: `${((hovered + 0.5) / points.length) * 100}%`, top: `${100 - value * 100}%` }}
                          aria-hidden
                        />
                      ) : null}
                    </div>
                  </div>
                </figure>
              );
            })}
          </div>
          <div className="absolute inset-y-0 right-0 left-11 flex">
            {points.map((point, index) => (
              <Tooltip key={point.at}>
                <TooltipTrigger asChild>
                  <div
                    className={cn("h-full min-w-0 flex-1", hovered === index && "bg-foreground/5")}
                    onPointerEnter={() => setHovered(index)}
                  />
                </TooltipTrigger>
                <TooltipContent className="min-w-36">
                  <span className="font-medium">{format.dateTime(new Date(point.at), POINT_FORMAT)}</span>
                  {MEASURES.filter((measure) => highest[measure] !== null).map((measure) => {
                    const value = point[measure];
                    return (
                      <span key={measure} className="mt-1 flex justify-between gap-4 text-muted-foreground">
                        <span>{labels[measure]}</span>
                        <span className="tabular-nums">{value === null ? "—" : percent(value)}</span>
                      </span>
                    );
                  })}
                </TooltipContent>
              </Tooltip>
            ))}
          </div>
        </div>
      )}
      {data.readings < 2 ? null : (
        <div className="mt-1.5 ml-11 flex text-[0.6875rem] text-muted-foreground tabular-nums" aria-hidden>
          {points.map((point, index) => (
            <span key={point.at} className="min-w-0 flex-1 overflow-visible whitespace-nowrap">
              {labelled.has(index) ? format.dateTime(new Date(point.at), AXIS_FORMAT[range]) : ""}
            </span>
          ))}
        </div>
      )}
    </SettingsGroup>
  );
}
