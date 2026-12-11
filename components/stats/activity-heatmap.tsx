"use client";

import { useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import type { StatsHeatmap, HeatmapDay } from "@/lib/types";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useWeekStart } from "@/lib/use-week-start";
import { weekdayRank } from "@/lib/week-start";

// Intensity scale (5 levels) GitHub style, “done” shade (emerald — the
// color of the Completed status everywhere in the app). Complete literal classes:
// Tailwind does not generate dynamically constructed names.
//
// Level 0 (day with nothing) can NOT be `bg-muted`: in dark theme,
// --muted (L 0.200) is darker than --card (L 0.214), so empty boxes
// disappear in the map and the grid loses its shape. A shade derived from
// text, it contrasts in the two themes.
const LEVEL_CLASSES = [
  "bg-foreground/[0.07] dark:bg-foreground/[0.13]",
  "bg-emerald-200 dark:bg-emerald-900",
  "bg-emerald-400 dark:bg-emerald-700",
  "bg-emerald-500 dark:bg-emerald-500",
  "bg-emerald-700 dark:bg-emerald-300",
] as const;

// The registration day is a LANDMARK, not an intensity: its guardrail
// orange even if tickets were completed that day (this is the only
// fixed point of the grid, we don't want it to drown in the green scale).
const JOINED_CLASS = "bg-orange-500 dark:bg-orange-400";

// Grid geometry: a 12px box + 4px gutter = one step
// 16px, shared by the boxes, month labels and days column —
// this is what ensures that “March” falls well above its week.
const CELL = "size-3 rounded-[3px]";

/** One week column: the 12px box plus the 4px gutter. */
const WEEK_STEP = 16;
/** Right padding left for a month label wider than its 12px column. */
const LABEL_OVERFLOW = 12;
/** Below this many columns a month label would collide with the next one. */
const MONTH_LABEL_SPAN = 3;

/** Rows with a day label: every other row, whatever day the week starts on. */
const LABELLED_ROWS = new Set([1, 3, 5]);

function levelOf(count: number, max: number): number {
  if (count <= 0) return 0;
  if (max <= 0) return 1;
  const r = count / max;
  if (r > 0.75) return 4;
  if (r > 0.5) return 3;
  if (r > 0.25) return 2;
  return 1;
}

const parseYmd = (d: string) => new Date(`${d}T00:00:00Z`);

/**
 * Leading days to drop so the series starts on the account's first day of the
 * week (MIN-881). The server window always starts on a Sunday; dropping at most
 * six of the oldest days keeps the grid aligned without another request.
 */
export function heatmapLeadingDays(days: HeatmapDay[], weekStart: number): number {
  const first = days[0];
  if (!first) return 0;
  return weekdayRank(weekStart, parseYmd(first.date).getUTCDay());
}

/** Cuts the dense series (already aligned on the first day) into weeks of 7 days (columns). */
function toWeeks(days: HeatmapDay[]): HeatmapDay[][] {
  const weeks: HeatmapDay[][] = [];
  for (let i = 0; i < days.length; i += 7) weeks.push(days.slice(i, i + 7));
  return weeks;
}

/** A detail line: pastille of the same family as the boxes, value en
 * before, unit indented — we read the number before reading what it counts. */
function DetailRow({ swatch, value, unit }: { swatch: string; value: number; unit: string }) {
  return (
    <div className="flex items-center gap-1.5">
      <span className={`size-2 shrink-0 rounded-[2px] ${swatch}`} />
      <span className="font-semibold tabular-nums">{value}</span>
      <span className="text-muted-foreground">{unit}</span>
    </div>
  );
}

/** Content of the tooltip for a day: the date at the top, then the details of what
 * was completed — tasks only appear if there are any. The day
 * of registration also has its dedicated line, which explains its orange box. */
function DayDetail({ day, joined }: { day: HeatmapDay; joined: boolean }) {
  const t = useTranslations("Stats");
  const format = useFormatter();

  return (
    <div className="flex flex-col gap-1.5 text-left">
      {/* `first-letter` and not `capitalize`: in French, days and months are lowercase
 — “Thursday August 28”, not “Thursday August 28”. Only the initial
 of the line is capitalized (without effect in English, already capitalized). */}
      <div className="font-medium first-letter:uppercase">
        {format.dateTime(parseYmd(day.date), {
          weekday: "long",
          day: "numeric",
          month: "long",
          timeZone: "UTC",
        })}
      </div>
      <div className="flex flex-col gap-1">
        {joined ? (
          <div className="flex items-center gap-1.5">
            <span className={`size-2 shrink-0 rounded-[2px] ${JOINED_CLASS}`} />
            <span>{t("dayJoined")}</span>
          </div>
        ) : null}
        {day.issues > 0 ? (
          <DetailRow
            swatch="bg-emerald-400"
            value={day.issues}
            unit={t("dayIssuesUnit", { count: day.issues })}
          />
        ) : null}
        {day.tasks > 0 ? (
          <DetailRow
            swatch="bg-foreground/45"
            value={day.tasks}
            unit={t("dayTasksUnit", { count: day.tasks })}
          />
        ) : null}
        {/* “Nothing finished” only makes sense if the box has nothing else to say — the day of registration already has its mark. */}
        {day.count === 0 && !joined ? (
          <div className="text-muted-foreground">{t("dayNone")}</div>
        ) : null}
      </div>
    </div>
  );
}

/**
 * Contribution grid of up to 53 weeks (MIN-85), cropped to the most recent
 * weeks that fit its width (MIN-737).
 *
 * Columns = weeks, rows = days from the account's first day of the week. Compared to the
 * previous version: a gutter of day labels on the left, and a real
 * structured tooltip instead of the native `title` attribute (slow to open,
 * not styleable, and which flattened everything into a sentence).
 *
 * Only ONE tooltip for the 371 boxes, and not one per box: an invisible anchor
 * moves to the hovered box (via event delegation), this
 * which avoids mounting 371 Radix roots. Each box keeps its `aria-label` —
 * the tooltip is a visual comfort, not the only one carrying the information.
 */
export function ActivityHeatmap({
  heatmap,
  joinedDate,
}: {
  heatmap: StatsHeatmap;
  /** Registration day (YYYY-MM-DD, in `heatmap.tz`), or null if it is
 * unknown or before the window — the corresponding box is marked. */
  joinedDate?: string | null;
}) {
  const t = useTranslations("Stats");
  const format = useFormatter();

  const [hovered, setHovered] = useState<{
    day: HeatmapDay;
    left: number;
    top: number;
  } | null>(null);

  const weekStart = useWeekStart();
  const leadingDays = heatmapLeadingDays(heatmap.days, weekStart);
  const allWeeks = useMemo(
    () => toWeeks(heatmap.days.slice(leadingDays)),
    [heatmap.days, leadingDays],
  );

  // The grid never scrolls (MIN-737): it keeps the most recent whole weeks
  // that fit the width, so the current period is always on screen and the
  // oldest weeks are the ones dropped. Until the width is known the grid is
  // right-aligned in a clipped box, which shows the same end of the year.
  const gridRef = useRef<HTMLDivElement>(null);
  const [fitWeeks, setFitWeeks] = useState<number | null>(null);
  useLayoutEffect(() => {
    const node = gridRef.current;
    if (!node) return;
    const measure = () => {
      // n columns take n * 16px - 4px; the box's 12px right padding keeps
      // room for a month label that starts on the last column.
      const width = node.clientWidth - LABEL_OVERFLOW;
      setFitWeeks(Math.max(1, Math.floor((width + 4) / WEEK_STEP)));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  const hiddenWeeks = fitWeeks === null ? 0 : Math.max(0, allWeeks.length - fitWeeks);
  const weeks = useMemo(() => allWeeks.slice(hiddenWeeks), [allWeeks, hiddenWeeks]);
  // Index of the first visible day in `heatmap.days`, for the tooltip lookup.
  const firstDayIndex = leadingDays + hiddenWeeks * 7;

  // A month label above the column where a new month begins.
  const monthLabels = useMemo(
    () =>
      weeks.map((week, i) => {
        const first = week[0];
        if (!first) return "";
        const d = parseYmd(first.date);
        const prev = i > 0 ? parseYmd(weeks[i - 1][0].date) : null;
        if (i === 0 || (prev && d.getUTCMonth() !== prev.getUTCMonth())) {
          // The first column names its month only when the next month starts
          // far enough away; otherwise the two labels would overlap.
          if (i === 0) {
            const next = weeks.findIndex(
              (other, j) => j > 0 && other[0] && parseYmd(other[0].date).getUTCMonth() !== d.getUTCMonth(),
            );
            if (next !== -1 && next < MONTH_LABEL_SPAN) return "";
          }
          return format.dateTime(d, { month: "short", timeZone: "UTC" });
        }
        return "";
      }),
    [weeks, format],
  );

  // Localized day names, read on the first real week: it starts on the
  // account's first day, so each row is one fixed day of the week.
  const weekdayLabels = useMemo(() => {
    const first = weeks[0];
    if (!first) return [] as string[];
    return Array.from({ length: 7 }, (_, row) => {
      if (!LABELLED_ROWS.has(row) || !first[row]) return "";
      return format.dateTime(parseYmd(first[row].date), {
        weekday: "short",
        timeZone: "UTC",
      });
    });
  }, [weeks, format]);

  // `offsetLeft/offsetTop` are relative to the (positioned) grid, so
  // the anchor is placed without costly measures.
  const onPointerMove = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      const cell = (event.target as HTMLElement).closest<HTMLElement>(
        "[data-day-index]",
      );
      if (!cell) return;
      const day = heatmap.days[Number(cell.dataset.dayIndex) + firstDayIndex];
      if (!day) return;
      setHovered((prev) =>
        prev?.day.date === day.date
          ? prev
          : { day, left: cell.offsetLeft, top: cell.offsetTop },
      );
    },
    [heatmap.days, firstDayIndex],
  );

  return (
    <div className="flex flex-col gap-1.5">
      <div className="pb-1">
        <div className="flex gap-2">
          {/* Gutter of days. The top offset (mt-4 = 16px) reproduces the
 month line (10px of text) + the 6px gutter which separates it
 from the grid, so that the lines match each other exactly. */}
          <div
            aria-hidden
            className="mt-4 grid grid-rows-7 gap-1 text-[0.625rem] leading-none text-muted-foreground"
          >
            {weekdayLabels.map((label, row) => (
              <div
                key={row}
                className="flex h-3 items-center justify-end whitespace-nowrap"
              >
                {label}
              </div>
            ))}
          </div>

          {/* The measured box: clipped and right-aligned, so even before the
              first measure the latest weeks are the visible ones. */}
          <div
            ref={gridRef}
            className="flex min-w-0 flex-1 flex-col items-end gap-1.5 overflow-hidden pr-3"
          >
            {/* Month labels — one 12px track per week, right overflow */}
            <div className="grid grid-flow-col auto-cols-[12px] gap-1 text-[0.625rem] leading-none text-muted-foreground">
              {monthLabels.map((label, i) => (
                <div key={i} className="overflow-visible whitespace-nowrap">
                  {label}
                </div>
              ))}
            </div>

            {/* Grid: columns are weeks, rows are days from the first day of the week. */}
            <div
              className="relative grid grid-flow-col grid-rows-7 gap-1"
              onPointerMove={onPointerMove}
              onPointerLeave={() => setHovered(null)}
            >
              {weeks.flat().map((day, i) => {
                const joined = day.date === joinedDate;
                // “3 tickets, 2 tasks, March 12”: the textual equivalent of
                // the tooltip detail, for screen readers.
                const parts: string[] = [];
                if (joined) parts.push(t("dayJoined"));
                if (day.issues > 0) parts.push(t("dayIssues", { count: day.issues }));
                if (day.tasks > 0) parts.push(t("dayTasks", { count: day.tasks }));
                if (parts.length === 0) parts.push(t("dayNone"));
                const label = [
                  ...parts,
                  format.dateTime(parseYmd(day.date), {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                    timeZone: "UTC",
                  }),
                ].join(", ");
                return (
                  <div
                    key={day.date}
                    data-day-index={i}
                    aria-label={label}
                    className={`${CELL} ${
                      joined
                        ? JOINED_CLASS
                        : LEVEL_CLASSES[levelOf(day.count, heatmap.max)]
                    }`}
                  />
                );
              })}

              {/* Invisible anchoring of the tooltip, moved to the hovered box.
 `key` on the content: remounting forces Radix to recalculate its
 position when sliding from one box to another. */}
              <Tooltip open={hovered !== null}>
                <TooltipTrigger asChild>
                  <span
                    aria-hidden
                    className="pointer-events-none absolute size-3"
                    style={{ left: hovered?.left ?? 0, top: hovered?.top ?? 0 }}
                  />
                </TooltipTrigger>
                {hovered ? (
                  <TooltipContent
                    key={hovered.day.date}
                    className="max-w-none text-left"
                  >
                    <DayDetail
                      day={hovered.day}
                      joined={hovered.day.date === joinedDate}
                    />
                  </TooltipContent>
                ) : null}
              </Tooltip>
            </div>
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="flex items-center justify-end gap-1.5 text-[0.625rem] text-muted-foreground">
        <span>{t("less")}</span>
        {LEVEL_CLASSES.map((cls, i) => (
          <span key={i} className={`${CELL} ${cls}`} />
        ))}
        <span>{t("more")}</span>
      </div>
    </div>
  );
}
