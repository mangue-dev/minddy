import { HugeiconsIcon } from "@hugeicons/react";
import { AppIcon } from "@/components/icon";
import { TriangleIcon } from "@hugeicons/core-free-icons";
import { cn } from "@/lib/utils";
import { useId } from "react";
import {
  EFFORT_MAP,
  type IssueStatus,
  type IssuePriority,
  type IssueEffort,
} from "@/lib/issue-constants";
import {
  OBJECTIVE_STATUS_MAP,
  type ObjectiveStatus,
} from "@/lib/objective-constants";
import { HIERARCHY_META, RELATION_META } from "@/lib/relation-constants";
import { isHierarchyRelation, type HierarchyRelation } from "@/lib/issue-hierarchy";
import type { IssueRelationType } from "@/lib/types";

/* ── Status ─────────────────────────────────────────────────────────────
   Linear-style ring: dashed (backlog), empty (todo), a half pie for
   in_progress and a 0.7 pie for in_review, so the steps differ by
   shape and not only by color. done / canceled / duplicate are filled discs with
   the glyph (check / cross / equals) knocked out as a real hole via an SVG mask,
   so the background shows through. Colors are the `--status-*` and
   `--priority-*` tokens of app/tokens.css: the Figma hues in dark mode,
   darkened in light mode to hold 3:1 on white.

   The three variants drawn in `currentColor` (backlog, todo, in_progress) carry
   their color class with `!`: a hovered menu row repaints its icons' `color`
   (`focus:**:text-accent-foreground` on DropdownMenuItem,
   `data-selected:*:[svg]:text-foreground` on CommandItem, the latter outranking
   a plain utility on the svg), and the status tint is meaning, not decoration —
   it must read the same hovered or not. Same intent as PriorityIndicator's
   fill-* below, and as RELATION_META's colors in lib/relation-constants.ts.
   The other variants are painted with fill-* / stroke-* classes, which a
   row's `color` cannot reach. */

/** Pie slice from 12 o'clock, clockwise, covering `fraction` of the circle. */
function piePath(cx: number, cy: number, r: number, fraction: number): string {
  const angle = fraction * 2 * Math.PI;
  const ex = cx + r * Math.sin(angle);
  const ey = cy - r * Math.cos(angle);
  const large = fraction > 0.5 ? 1 : 0;
  return `M${cx} ${cy} L${cx} ${cy - r} A${r} ${r} 0 ${large} 1 ${ex.toFixed(2)} ${ey.toFixed(2)} Z`;
}

function Pie({
  stroke,
  fill,
  fraction,
  className,
}: {
  /** Literal `stroke-*` / `fill-*` classes, so Tailwind generates them. */
  stroke: string;
  fill: string;
  fraction: number;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 16 16" fill="none" className={cn("size-[19px] shrink-0", className)}>
      <circle cx="8" cy="8" r="6" className={stroke} strokeWidth="1.5" />
      <path d={piePath(8, 8, 3.5, fraction)} className={fill} />
    </svg>
  );
}

export function StatusIndicator({
  status,
  className,
}: {
  status: IssueStatus;
  className?: string;
}) {
  const base = cn("size-[19px] shrink-0", className);
  // A DIFFERENT mask id per instance. An SVG mask is referenced by id across
  // the whole document: with a shared id, the first copy in the DOM wins — and
  // when it sits inside a HIDDEN container (closed dropdown, inactive tab,
  // display:none panel), the browser resolves every reference against a mask
  // that never renders and the knocked-out glyph disappears: a plain "done"
  // disc without its checkmark, most visible in light mode. useId keeps each
  // icon's mask its own, wherever the first copy happens to live.
  const maskId = useId();
  switch (status) {
    case "triage":
      return (
        <svg viewBox="0 0 16 16" fill="none" className={base}>
          <circle cx="8" cy="8" r="6" className="stroke-status-triage" strokeWidth="1.5" strokeDasharray="2 2" />
          <circle cx="8" cy="8" r="2.5" className="fill-status-triage" />
        </svg>
      );
    case "backlog":
      return (
        <svg viewBox="0 0 16 16" fill="none" className={cn(base, "text-muted-foreground!")}>
          <circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="1.5" strokeDasharray="2 2" />
        </svg>
      );
    case "todo":
      return (
        <svg viewBox="0 0 16 16" fill="none" className={cn(base, "text-muted-foreground!")}>
          <circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      );
    case "in_progress":
      return (
        <Pie
          stroke="stroke-status-in-progress"
          fill="fill-status-in-progress"
          fraction={0.5}
          className={className}
        />
      );
    case "in_review":
      // 0.7, the slice minddy has drawn since 0.20: a step past the half of
      // "in progress", so the outline alone still tells the two apart
      // (WCAG 1.4.1). A full disc read as "done" without the check.
      return (
        <Pie
          stroke="stroke-status-in-review"
          fill="fill-status-in-review"
          fraction={0.7}
          className={className}
        />
      );
    case "done":
      return (
        <svg viewBox="0 0 16 16" fill="none" className={base}>
          <mask id={maskId}>
            <circle cx="8" cy="8" r="6.5" fill="#fff" />
            <path d="M5 8.2 7 10.2 11 6" stroke="#000" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </mask>
          <circle cx="8" cy="8" r="6.5" className="fill-status-done" mask={`url(#${maskId})`} />
        </svg>
      );
    case "canceled":
      return (
        <svg viewBox="0 0 16 16" fill="none" className={base}>
          <mask id={maskId}>
            <circle cx="8" cy="8" r="6.5" fill="#fff" />
            <path d="M5.8 5.8 10.2 10.2M10.2 5.8 5.8 10.2" stroke="#000" strokeWidth="1.5" strokeLinecap="round" />
          </mask>
          <circle cx="8" cy="8" r="6.5" className="fill-status-canceled" mask={`url(#${maskId})`} />
        </svg>
      );
    case "duplicate":
      return (
        <svg viewBox="0 0 16 16" fill="none" className={base}>
          <mask id={maskId}>
            <circle cx="8" cy="8" r="6.5" fill="#fff" />
            <path d="M5.5 6.6h5M5.5 9.4h5" stroke="#000" strokeWidth="1.5" strokeLinecap="round" />
          </mask>
          <circle cx="8" cy="8" r="6.5" className="fill-status-duplicate" mask={`url(#${maskId})`} />
        </svg>
      );
  }
}

/** Reuse the ticket status glyphs for the corresponding objective states. */
export function ObjectiveStatusIndicator({
  status,
  className,
}: {
  status: ObjectiveStatus;
  className?: string;
}) {
  return (
    <StatusIndicator
      status={OBJECTIVE_STATUS_MAP[status].issueStatus}
      className={className}
    />
  );
}

/* ── Priority ────────────────────────────────────────────────────────────
   Three pill-shaped bars of rising height, bottom-aligned like a phone's signal meter
   (MIN-1033): low fills the first, medium two, high all three, none leaves
   them grey. Urgent is a red rounded square with a "!". The 14×14 glyph is
   inset in a padded viewBox: a solid block reads heavier than the status
   ring's outline, so it needs to be optically smaller at the same box size. */

const PRIORITY_VIEWBOX = "-1.25 -1.25 16.5 16.5";

/** Bar heights, left to right; the tallest spans the full 14-unit glyph. */
const PRIORITY_BAR_HEIGHTS = [5, 9.5, 14] as const;
const PRIORITY_BAR_WIDTH = 3.5;
const PRIORITY_BAR_GAP = 1.75;

const PRIORITY_BARS: Record<
  Exclude<IssuePriority, "urgent">,
  { filled: number; fill: string }
> = {
  none: { filled: 0, fill: "" },
  low: { filled: 1, fill: "fill-priority-low" },
  medium: { filled: 2, fill: "fill-priority-medium" },
  high: { filled: 3, fill: "fill-priority-high" },
};

export function PriorityIndicator({
  priority,
  className,
}: {
  priority: IssuePriority;
  className?: string;
}) {
  if (priority === "urgent") {
    return (
      <svg viewBox={PRIORITY_VIEWBOX} className={cn("size-[17px] shrink-0", className)}>
        <rect width="14" height="14" rx="3.5" className="fill-priority-urgent" />
        <rect x="6.25" y="3" width="1.5" height="5" rx="0.75" fill="#fff" />
        <circle cx="7" cy="10.2" r="0.9" fill="#fff" />
      </svg>
    );
  }
  const { filled, fill } = PRIORITY_BARS[priority];
  return (
    <svg viewBox={PRIORITY_VIEWBOX} className={cn("size-[17px] shrink-0", className)}>
      {PRIORITY_BAR_HEIGHTS.map((height, i) => {
        const on = i < filled;
        return (
          <rect
            key={i}
            x={i * (PRIORITY_BAR_WIDTH + PRIORITY_BAR_GAP)}
            y={14 - height}
            width={PRIORITY_BAR_WIDTH}
            height={height}
            // Fully rounded ends: each bar is a pill, not a rounded rectangle.
            rx={PRIORITY_BAR_WIDTH / 2}
            // fill-* (not currentColor) so hovered dropdown rows — which repaint
            // svg `color` via CommandItem's data-selected rule — can't tint them.
            className={on ? fill : "fill-foreground/20"}
          />
        );
      })}
    </svg>
  );
}

/* ── Relation ────────────────────────────────────────────────────────────
   A lucide glyph tinted per relation type (MIN-25): blocked_by red, blocks
   amber, related muted. Used by the card / side-panel relation chips, and
   by the relation menus, whose parent / sub-issue entries (MIN-804) stay muted. */

export function RelationIcon({
  relation,
  className,
}: {
  relation: IssueRelationType | HierarchyRelation;
  className?: string;
}) {
  const { icon: Icon, color } = isHierarchyRelation(relation)
    ? HIERARCHY_META[relation]
    : RELATION_META[relation];
  return <AppIcon icon={Icon} className={cn("size-3.5 shrink-0", color, className)} />;
}

/* ── Effort ──────────────────────────────────────────────────────────────
   A triangle plus the size letter (XS / S / M / L / XL / XXL). */

export function EffortIndicator({
  effort,
  className,
}: {
  effort: IssueEffort;
  className?: string;
}) {
  return (
    <span
      className={cn("inline-flex items-center gap-1 text-muted-foreground", className)}
    >
      <HugeiconsIcon icon={TriangleIcon} className="size-[18px] shrink-0" />
      <span className="text-sm font-medium leading-none">
        {EFFORT_MAP[effort].label}
      </span>
    </span>
  );
}
