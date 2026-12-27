"use client";

// The frame of every typed-trigger menu: the "/" blocks and "@" mentions of
// the shared editor, the routine "$" skills and the Numo composer's "@". Its
// items sit in sections under a small muted header, and a "Close menu" row
// stays under the list, separated from it: the list scrolls above it, it
// never scrolls away.
//
// The frame draws; the menus own their items, their highlight and their
// keyboard (lib/suggestion-menu.ts holds the shared walk, where the close row
// is the index after the last item).

import { useEffect, type ReactNode, type Ref } from "react";
import { useMenuScrollFade, useMergedRef } from "@/components/ui/menu-scroll-fade";
import { useEscapeLayer } from "@/lib/escape-layers";
import { scrollableOutsideDialogs } from "@/lib/scroll-outside-dialogs";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { Kbd } from "@/components/ui/kbd";
import type { SuggestionSection } from "@/lib/suggestion-menu";
import { SectionedRows } from "@/components/editor/sectioned-rows";
import {
  MENU_ROW_ACTIVE_CLASS,
  MENU_ROW_CLASS,
  MENU_SCROLL_CLASS,
  MENU_SURFACE_CLASS,
} from "@/components/ui/menu-surface";

/** Marks the close row, for the scroll-into-view of the keyboard walk. */
export const SUGGESTION_CLOSE_ATTR = "data-suggestion-close";

/** A section's header: muted, small, and never a row the keyboard reaches. */
export function SuggestionSectionHeader({ label, first }: { label: string; first: boolean }) {
  return (
    <div
      role="presentation"
      data-suggestion-section
      className={cn("px-2 pb-1 text-xs font-medium text-muted-foreground", first ? "pt-0.5" : "pt-2.5")}
    >
      {label}
    </div>
  );
}

/**
 * "Close menu", with its Esc key cap. Picking it closes the menu and leaves
 * what was typed as plain text, like Escape. `mousedown` is prevented so the
 * editor keeps the focus (and the caret) through the click.
 */
export function SuggestionCloseRow({
  active,
  onPick,
  onHover,
  quiet = false,
}: {
  active: boolean;
  onPick: () => void;
  onHover: () => void;
  /** During a keyboard walk the pointer paints nothing (see the "/" menu). */
  quiet?: boolean;
}) {
  const t = useTranslations("Picker");
  return (
    <button
      type="button"
      {...{ [SUGGESTION_CLOSE_ATTR]: "" }}
      aria-selected={active}
      onMouseDown={(event) => event.preventDefault()}
      onMouseMove={(event) => {
        if (event.movementX !== 0 || event.movementY !== 0) onHover();
      }}
      onClick={onPick}
      className={cn(
        MENU_ROW_CLASS,
        "text-foreground",
        active && MENU_ROW_ACTIVE_CLASS,
        quiet && "pointer-events-none",
      )}
    >
      <span className="min-w-0 flex-1 truncate">{t("closeMenu")}</span>
      <Kbd size="sm">Esc</Kbd>
    </button>
  );
}

/** The usual heights of a row (MENU_ROW_CLASS) and of a section's header. */
const ROW_HEIGHT = 32;
const HEADER_HEIGHT = 30;

/** The menu: sectioned list on top, the close row under it. A long list (the
    "@" mentions) mounts only the rows on screen (SectionedRows). */
export function SuggestionMenu<T>({
  sections,
  sectionLabel,
  renderItem,
  activeIndex,
  closeActive,
  onClose,
  onCloseHover,
  quiet = false,
  listRef,
  className,
  listClassName,
  closeWhenEmpty = false,
  trailing,
}: {
  sections: SuggestionSection<T>[];
  /** The header of a section; null draws none (items without a section).
      `count` is the number of items under it. */
  sectionLabel: (id: string, count: number) => string | null;
  /** One row; `index` is its place in the flat list the keyboard walks. */
  renderItem: (item: T, index: number) => ReactNode;
  /** The highlighted row, for a list long enough to mount only part of its
      rows: the keyboard can reach one that is not there yet. */
  activeIndex?: number;
  closeActive: boolean;
  onClose: () => void;
  onCloseHover: () => void;
  quiet?: boolean;
  listRef?: Ref<HTMLDivElement>;
  className?: string;
  /** The list's own height limit: the close row is outside it. */
  listClassName?: string;
  /** A typed query that matches nothing ends the menu, as “Close menu”
      does: true once the query is not empty and no search by meaning is
      still in flight (its answer may yet bring rows). */
  closeWhenEmpty?: boolean;
  /** After the sections, inside the scrolling list (a search status). */
  trailing?: ReactNode;
}) {
  const hasItems = sections.some((section) => section.items.length > 0);
  const exhausted = closeWhenEmpty && !hasItems;
  useEffect(() => {
    if (exhausted) onClose();
  }, [exhausted, onClose]);
  // Escape in the menu closes the menu, not the dialog or panel around it.
  useEscapeLayer(true, onClose);
  // Rows hidden past an edge fade out there, under a chevron.
  const fade = useMenuScrollFade<HTMLDivElement>();
  const scrollRef = useMergedRef(listRef, fade.ref);
  return (
    <div
      // On the body, over the issue panel or a dialog.
      ref={scrollableOutsideDialogs}
      data-floating-surface
      // The padding moves onto the scroller, so rows scroll right to the
      // surface's edge and keep its padding once brought into view.
      className={cn("flex flex-col overflow-hidden", MENU_SURFACE_CLASS, "p-0", className)}
    >
      <div
        ref={scrollRef}
        role="listbox"
        onScroll={fade.onScroll}
        className={cn("scrollbar-quiet min-h-0 p-2", MENU_SCROLL_CLASS, listClassName)}
      >
        {fade.start}
        <SectionedRows
          sections={sections}
          sectionLabel={sectionLabel}
          renderHeader={(label, first) => <SuggestionSectionHeader label={label} first={first} />}
          renderItem={renderItem}
          activeIndex={activeIndex}
          rowHeight={ROW_HEIGHT}
          headerHeight={HEADER_HEIGHT}
        />
        {trailing}
        {fade.end}
      </div>
      <div className="shrink-0 border-t border-menu-separator p-2">
        <SuggestionCloseRow active={closeActive} onPick={onClose} onHover={onCloseHover} quiet={quiet} />
      </div>
    </div>
  );
}
