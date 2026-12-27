"use client";

// The rows of a sectioned list ("/" blocks, "@" mentions, their mobile
// sheets). The "@" list holds every issue, page and pull request of every
// project: past SECTIONED_ROWS_THRESHOLD, only the rows around what is on
// screen are mounted (MIN-1371). The scroller keeps the full height, so its
// scrollbar, the wheel and the keyboard walk behave as if every row were there.

import { useCallback, useEffect, useMemo, useRef, type ReactNode } from "react";
import { useVirtualizer, type VirtualItem } from "@tanstack/react-virtual";
import { scrollerOf } from "@/components/ui/menu-scroll-fade";
import type { SuggestionSection } from "@/lib/suggestion-menu";

/** Up to this many rows, a list mounts them all: they cost less than windowing. */
export const SECTIONED_ROWS_THRESHOLD = 60;

/** Rows kept mounted past each edge of the viewport. */
const OVERSCAN = 6;
/** Where the keyboard stops a row it brings into view: `scroll-py-10`. */
const SCROLL_PADDING = 40;
/** The viewport of the first render, before the scroller can be measured. */
const INITIAL_RECT = { width: 288, height: 320 };

type Entry<T> =
  | { kind: "header"; key: string; section: SuggestionSection<T>; label: string; first: boolean }
  | { kind: "row"; key: string; section: SuggestionSection<T>; item: T; index: number };

interface SectionedRowsProps<T> {
  sections: SuggestionSection<T>[];
  /** The header of a section, null for none. Keep it stable from one render to
      the next: a long list rebuilds its entries with it. */
  sectionLabel: (id: string, count: number) => string | null;
  renderHeader: (label: string, first: boolean) => ReactNode;
  /** One row; `index` is its place in the flat list the keyboard walks. */
  renderItem: (item: T, index: number) => ReactNode;
  /** The highlighted row. One that is not mounted is scrolled to; the menu
      itself brings a mounted one into view. */
  activeIndex?: number;
  /** The usual heights. Mounted entries are measured, so a larger text size
      only corrects them. */
  rowHeight: number;
  headerHeight: number;
}

const labelOf = <T,>(section: SuggestionSection<T>, sectionLabel: SectionedRowsProps<T>["sectionLabel"]) =>
  section.id === null ? null : sectionLabel(section.id, section.items.length);

export function SectionedRows<T>(props: SectionedRowsProps<T>) {
  const { sections, sectionLabel, renderHeader, renderItem } = props;
  const count = sections.reduce((total, section) => total + section.items.length, 0);
  if (count > SECTIONED_ROWS_THRESHOLD) return <WindowedRows {...props} />;
  return sections.map((section) => {
    const label = labelOf(section, sectionLabel);
    return (
      <div key={section.id ?? "none"} role="group" aria-label={label ?? undefined}>
        {label && renderHeader(label, section.start === 0)}
        {section.items.map((item, offset) => renderItem(item, section.start + offset))}
      </div>
    );
  });
}

function WindowedRows<T>({
  sections,
  sectionLabel,
  renderHeader,
  renderItem,
  activeIndex = -1,
  rowHeight,
  headerHeight,
}: SectionedRowsProps<T>) {
  const root = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLElement | null>(null);
  const entries = useMemo(() => {
    const list: Entry<T>[] = [];
    for (const section of sections) {
      const label = labelOf(section, sectionLabel);
      if (label) list.push({ kind: "header", key: `header:${section.id}`, section, label, first: section.start === 0 });
      section.items.forEach((item, offset) => {
        const index = section.start + offset;
        list.push({ kind: "row", key: `row:${index}`, section, item, index });
      });
    }
    return list;
  }, [sections, sectionLabel]);
  const getItemKey = useCallback((index: number) => entries[index].key, [entries]);

  const virtualizer = useVirtualizer<HTMLElement, HTMLDivElement>({
    count: entries.length,
    getScrollElement: () => (scroller.current ??= scrollerOf(root.current)),
    getItemKey,
    estimateSize: (index) => (entries[index].kind === "header" ? headerHeight : rowHeight),
    overscan: OVERSCAN,
    initialRect: INITIAL_RECT,
    scrollPaddingStart: SCROLL_PADDING,
    scrollPaddingEnd: SCROLL_PADDING,
  });

  // The keyboard can jump anywhere: to the last row from the first one, or a
  // section at a time.
  const latest = useRef({ entries, virtualizer });
  latest.current = { entries, virtualizer };
  useEffect(() => {
    const { entries: list, virtualizer: rows } = latest.current;
    if (activeIndex <= 0) return;
    const at = list.findIndex((entry) => entry.kind === "row" && entry.index === activeIndex);
    if (at < 0 || root.current?.querySelector(`[data-index="${at}"]`)) return;
    rows.scrollToIndex(at);
  }, [activeIndex]);

  // The mounted entries, back in their sections: each keeps its named group.
  const groups: Array<{ section: SuggestionSection<T>; items: VirtualItem[] }> = [];
  for (const item of virtualizer.getVirtualItems()) {
    const { section } = entries[item.index];
    const last = groups.at(-1);
    if (last?.section === section) last.items.push(item);
    else groups.push({ section, items: [item] });
  }

  return (
    <div ref={root} role="presentation" data-windowed-rows className="relative" style={{ height: virtualizer.getTotalSize() }}>
      {groups.map(({ section, items }) => (
        <div
          key={section.id ?? "none"}
          role="group"
          aria-label={labelOf(section, sectionLabel) ?? undefined}
        >
          {items.map((item) => {
            const entry = entries[item.index];
            return (
              <div
                key={entry.key}
                ref={virtualizer.measureElement}
                data-index={item.index}
                role="presentation"
                className="absolute inset-x-0 top-0"
                style={{ transform: `translateY(${item.start}px)` }}
              >
                {entry.kind === "header" ? renderHeader(entry.label, entry.first) : renderItem(entry.item, entry.index)}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}
