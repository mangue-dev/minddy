/**
 * ResultsList - Virtualized list of palette items.
 *
 * Features:
 * - Virtualization with react-window for performance on large lists
 * - Items grouped by category (flattened for virtualization)
 * - Smooth scroll-into-view of the highlighted row
 * - Loading and empty states
 */

"use client";

import { useMemo, useEffect, useCallback, type ReactElement } from "react";
import { List, useListRef, type RowComponentProps } from "react-window";
import { usePaletteConfig } from "../config";
import { ResultItem } from "./ResultItem";
import styles from "../styles/ResultsList.module.css";
import type { PaletteItem } from "../types";

/** Line widths of the loading rows, varied so they do not read as a block. */
const LOADING_ROW_WIDTHS = ["58%", "42%", "66%", "36%"];

// =============================================================================
// TYPES
// =============================================================================

/** Group of items under a category header, or without one (null). */
export interface ItemGroup {
  category: string | null;
  items: PaletteItem[];
}

export interface ResultsListProps {
  /** Grouped items to display. */
  groups: ItemGroup[];
  /** Currently highlighted index. */
  activeIndex: number;
  /** Called when an item is selected. */
  onSelect: (item: PaletteItem) => void;
  /** Called when actions should be opened for an item. */
  onOpenActions: (item: PaletteItem) => void;
  /** Check if an item has actions available. */
  hasActions: (item: PaletteItem) => boolean;
  /** Type shown at the right of a row. */
  typeLabelOf?: (item: PaletteItem) => string | undefined;
  /** Called when the mouse hovers a row (host-side destination prefetch). */
  onHoverPrefetch?: (item: PaletteItem) => void;
  /** Whether the list is loading. */
  isLoading?: boolean;
  /** Empty state component. */
  emptyState?: React.ReactNode;
  /** Height of the list container. */
  height?: number;
  /** Whether we're on mobile. */
  isMobile?: boolean;
  /**
   * Paint the keyboard's active row. Off in the mobile layout, which has no
   * keyboard to move it: a lit row read as an option already chosen (MIN-896).
   */
  highlightActive?: boolean;
  /** Touch handlers for mobile gestures. */
  getTouchHandlers?: (item: PaletteItem) => {
    onTouchStart?: (e: React.TouchEvent) => void;
    onTouchMove?: (e: React.TouchEvent) => void;
    onTouchEnd?: (e: React.TouchEvent) => void;
  };
}

// =============================================================================
// CONSTANTS
// =============================================================================

const ITEM_HEIGHT = 44;
const HEADER_HEIGHT = 28;
/**
 * On a phone the palette is a bottom sheet and its rows have the sheets' own
 * measures: `--mobile-sheet-row` (48px), and a section name with 12px above
 * and 4px below its 18px line (app/globals.css). The list is virtualised, so
 * the heights live here too.
 */
const MOBILE_ITEM_HEIGHT = 48;
const MOBILE_HEADER_HEIGHT = 34;

type RowHeights = { item: number; header: number };
const DESKTOP_ROWS: RowHeights = { item: ITEM_HEIGHT, header: HEADER_HEIGHT };
const MOBILE_ROWS: RowHeights = { item: MOBILE_ITEM_HEIGHT, header: MOBILE_HEADER_HEIGHT };
const MIN_LIST_HEIGHT = 100;
const MAX_LIST_HEIGHT = 400;
/* Equals the total horizontal inset of a row (8px list container margin +
   5px item margin), so at the scroll extremes the highlight keeps the same
   clearance vertically as horizontally — its radius-md arc then nests into
   the palette container's inner corner arc (13 + 14 = 27px) instead of
   getting clipped by it. */
const SCROLL_PADDING = 13;
/* Bottom clearance is LARGER: the palette's bottom strip (pseudo-footer with
   the actions pill, 44px — see SearchView.module.css) overlays the list's
   last rows, and the highlighted option must never sink into it. The extra
   padding keeps the active row above the strip's fade at the scroll bottom. */
const STRIP_HEIGHT = 44;
const BOTTOM_SCROLL_PADDING = SCROLL_PADDING + STRIP_HEIGHT; // 57px

/**
 * Calculate the optimal list height based on content,
 * clamped to MAX_LIST_HEIGHT.
 */
export function calculateListHeight(groups: ItemGroup[]): number {
  let totalHeight = 0;

  for (const group of groups) {
    if (group.items.length === 0) continue;
    if (group.category !== null) totalHeight += HEADER_HEIGHT;
    totalHeight += group.items.length * ITEM_HEIGHT;
  }

  if (totalHeight > 0) {
    totalHeight += SCROLL_PADDING + BOTTOM_SCROLL_PADDING;
  }

  return Math.max(MIN_LIST_HEIGHT, Math.min(totalHeight, MAX_LIST_HEIGHT));
}

// =============================================================================
// HELPERS
// =============================================================================

/** Flattened row types. */
type FlatRow =
  | { type: "padding"; position: "top" | "bottom" }
  | { type: "header"; category: string; first?: boolean }
  | { type: "item"; item: PaletteItem; globalIndex: number };

/**
 * Flatten groups into renderable rows with padding in a single pass.
 */
function flattenGroupsWithPadding(groups: ItemGroup[]): FlatRow[] {
  if (groups.every((group) => group.items.length === 0)) return [];

  const rows: FlatRow[] = [{ type: "padding", position: "top" }];
  let globalIndex = 0;

  for (const group of groups) {
    if (group.items.length === 0) continue;

    // The FIRST eyebrow of the results keeps its default top padding; the
    // others get extra air above to separate the sections (CSS-side).
    if (group.category !== null) {
      rows.push({ type: "header", category: group.category, first: rows.length === 1 });
    }

    for (const item of group.items) {
      rows.push({ type: "item", item, globalIndex });
      globalIndex++;
    }
  }

  rows.push({ type: "padding", position: "bottom" });

  return rows;
}

function getRowHeightForRow(row: FlatRow, heights: RowHeights = DESKTOP_ROWS): number {
  switch (row.type) {
    case "header":
      return heights.header;
    case "padding":
      return row.position === "top" ? SCROLL_PADDING : BOTTOM_SCROLL_PADDING;
    case "item":
    default:
      return heights.item;
  }
}

/**
 * Calculate row offsets for all rows in a single pass (O(1) lookups later).
 */
function calculateRowOffsets(rows: FlatRow[], heights: RowHeights): number[] {
  const offsets = new Array<number>(rows.length);
  let currentOffset = 0;

  for (let i = 0; i < rows.length; i++) {
    offsets[i] = currentOffset;
    currentOffset += getRowHeightForRow(rows[i], heights);
  }

  return offsets;
}

/** Get total items count (excluding headers). */
function getTotalItems(groups: ItemGroup[]): number {
  return groups.reduce((sum, g) => sum + g.items.length, 0);
}

// =============================================================================
// ROW COMPONENT
// =============================================================================

interface RowData {
  rows: FlatRow[];
  activeIndex: number;
  onSelect: (item: PaletteItem) => void;
  onOpenActions: (item: PaletteItem) => void;
  hasActions: (item: PaletteItem) => boolean;
  typeLabelOf?: (item: PaletteItem) => string | undefined;
  onHoverPrefetch?: (item: PaletteItem) => void;
  isMobile: boolean;
  highlightActive: boolean;
  getTouchHandlers?: ResultsListProps["getTouchHandlers"];
}

function Row({
  index,
  style,
  rows,
  activeIndex,
  onSelect,
  onOpenActions,
  hasActions,
  typeLabelOf,
  onHoverPrefetch,
  isMobile,
  highlightActive,
  getTouchHandlers,
}: RowComponentProps<RowData>): ReactElement {
  const row = rows[index];

  if (row.type === "padding") {
    return <div style={style} aria-hidden="true" />;
  }

  if (row.type === "header") {
    return (
      <div
        style={style}
        className={`${styles.header} ${row.first ? "" : styles.headerNotFirst}`}
      >
        <span className={styles.headerText}>{row.category}</span>
      </div>
    );
  }

  const isActive = highlightActive && row.globalIndex === activeIndex;

  return (
    <div
      style={style}
      className={isActive ? styles.activeRow : ""}
      data-result-index={row.globalIndex}
    >
      <ResultItem
        item={row.item}
        isActive={isActive}
        onSelect={() => onSelect(row.item)}
        onOpenActions={() => onOpenActions(row.item)}
        hasActions={hasActions(row.item)}
        typeLabel={typeLabelOf?.(row.item)}
        onHoverPrefetch={onHoverPrefetch}
        isMobile={isMobile}
        touchHandlers={getTouchHandlers?.(row.item)}
      />
    </div>
  );
}

// =============================================================================
// SCROLL HELPER
// =============================================================================

interface ScrollTargetInput {
  itemTop: number;
  itemBottom: number;
  scrollTop: number;
  viewportHeight: number;
  /** Clearance at the TOP edge of the viewport. */
  scrollPaddingTop: number;
  /** Clearance at the BOTTOM edge (larger: it also covers the bottom strip). */
  scrollPaddingBottom: number;
  scrollHeight: number;
}

export function getScrollTarget({
  itemTop,
  itemBottom,
  scrollTop,
  viewportHeight,
  scrollPaddingTop,
  scrollPaddingBottom,
  scrollHeight,
}: ScrollTargetInput): number | null {
  const visibleTop = scrollTop + scrollPaddingTop;
  const visibleBottom = scrollTop + viewportHeight - scrollPaddingBottom;

  let targetScroll: number | null = null;

  if (itemTop < visibleTop) {
    targetScroll = itemTop - scrollPaddingTop;
  } else if (itemBottom > visibleBottom) {
    targetScroll = itemBottom - viewportHeight + scrollPaddingBottom;
  }

  if (targetScroll === null) {
    return null;
  }

  const maxScroll = Math.max(0, scrollHeight - viewportHeight);
  const clampedScroll = Math.max(0, Math.min(targetScroll, maxScroll));

  if (clampedScroll === scrollTop) {
    return null;
  }

  return clampedScroll;
}

// =============================================================================
// COMPONENT
// =============================================================================

export function ResultsList({
  groups,
  activeIndex,
  onSelect,
  onOpenActions,
  hasActions,
  typeLabelOf,
  onHoverPrefetch,
  isLoading = false,
  emptyState,
  height,
  isMobile = false,
  highlightActive = true,
  getTouchHandlers,
}: ResultsListProps) {
  const { t } = usePaletteConfig();
  const listRef = useListRef(null);

  const rows = useMemo(() => flattenGroupsWithPadding(groups), [groups]);
  const totalItems = useMemo(() => getTotalItems(groups), [groups]);

  // Pre-calculated offsets for O(1) lookup during scroll operations
  const heights = isMobile ? MOBILE_ROWS : DESKTOP_ROWS;
  const rowOffsets = useMemo(() => calculateRowOffsets(rows, heights), [rows, heights]);

  const listHeight = height ?? calculateListHeight(groups);

  const getRowHeight = useCallback(
    (index: number) => {
      const row = rows[index];
      return row ? getRowHeightForRow(row, heights) : heights.item;
    },
    [rows, heights]
  );

  // Scroll active item into view with padding
  useEffect(() => {
    if (activeIndex < 0) return;

    const rowIndex = rows.findIndex(
      (row) => row.type === "item" && row.globalIndex === activeIndex
    );
    if (rowIndex < 0) return;

    const scrollContainer = listRef.current?.element;
    if (!scrollContainer) return;

    const itemOffset = rowOffsets[rowIndex] ?? 0;
    const itemHeight = getRowHeight(rowIndex);
    // The first option of a group brings its category header along, as the
    // editor's "/" and "@" menus do: reaching the top row reveals its label.
    const headerAbove = rows[rowIndex - 1]?.type === "header";
    const revealTop = headerAbove ? rowOffsets[rowIndex - 1] ?? itemOffset : itemOffset;
    const containerHeight = scrollContainer.clientHeight;
    if (containerHeight <= 0) return;
    const currentScroll = scrollContainer.scrollTop;

    const targetScroll = getScrollTarget({
      itemTop: revealTop,
      itemBottom: itemOffset + itemHeight,
      scrollTop: currentScroll,
      viewportHeight: containerHeight,
      scrollPaddingTop: SCROLL_PADDING,
      scrollPaddingBottom: BOTTOM_SCROLL_PADDING,
      scrollHeight: scrollContainer.scrollHeight,
    });

    if (targetScroll !== null) {
      // INSTANT scroll, no "smooth": an animated scroll lets the highlight
      // visually run to the edge before the list catches up — each arrow key
      // then produces a jolt instead of the highlight staying anchored while
      // only the list moves. Rapid key presses also stack animations.
      scrollContainer.scrollTo({ top: targetScroll });
    }
  }, [activeIndex, rows, rowOffsets, listHeight, listRef, getRowHeight]);

  // Loading state: placeholder rows shaped like the results (MIN-868), with
  // the label kept for screen readers.
  if (isLoading) {
    return (
      <div className={styles.loading} role="status" aria-busy="true">
        <span className={styles.srOnly}>{t("results.loading")}</span>
        {LOADING_ROW_WIDTHS.map((width) => (
          <div key={width} className={styles.loadingRow} aria-hidden>
            <span className={styles.loadingIcon} />
            <span className={styles.loadingLine} style={{ width }} />
          </div>
        ))}
      </div>
    );
  }

  // Empty state
  if (totalItems === 0) {
    if (emptyState) {
      return <>{emptyState}</>;
    }

    return (
      <div className={styles.empty}>
        <span className={styles.emptyTitle}>{t("results.empty.title")}</span>
        <span className={styles.emptyHint}>{t("results.empty.hint")}</span>
      </div>
    );
  }

  return (
    <div className={styles.container} role="listbox" style={{ height: listHeight }}>
      <List
        listRef={listRef}
        rowComponent={Row}
        rowCount={rows.length}
        rowHeight={getRowHeight}
        rowProps={{
          rows,
          activeIndex,
          onSelect,
          onOpenActions,
          hasActions,
          typeLabelOf,
          onHoverPrefetch,
          isMobile,
          highlightActive,
          getTouchHandlers,
        }}
        className={styles.list}
        style={{ height: listHeight }}
      />
    </div>
  );
}

export default ResultsList;
