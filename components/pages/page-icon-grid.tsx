"use client";

// The Icon tab of the page icon picker (MIN-1153): the catalog by category,
// with a search over each icon's name and its category's name. It loads with
// the drawings, in a chunk of its own (page-icon-picker.tsx).

import { useId, useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import { Search01Icon } from "@hugeicons/core-free-icons";
import { AppIcon } from "@/components/icon";
import { PAGE_ICON_DATA } from "@/components/page-icon-data";
import { PAGE_ICON_CATEGORIES, type PageIconCategory, type PageIconName } from "@/lib/page-icon-catalog";
import type { MessageKey } from "@/lib/i18n-keys";
import { cn } from "@/lib/utils";

const CATEGORY_LABEL: Record<PageIconCategory, MessageKey<"Pages">> = {
  documents: "iconCategoryDocuments",
  work: "iconCategoryWork",
  tech: "iconCategoryTech",
  communication: "iconCategoryCommunication",
  places: "iconCategoryPlaces",
  nature: "iconCategoryNature",
  hobbies: "iconCategoryHobbies",
  symbols: "iconCategorySymbols",
};

/** "ChartBarIncreasing" → "Chart bar increasing": the name a reader hears. */
export function pageIconLabel(name: string): string {
  const words = name.replace(/\d+$/, "").replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

const fold = (text: string) => text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

/** Whether every word of the query starts a word of the haystack. */
export function matchesIconQuery(query: string, haystack: string): boolean {
  const words = fold(haystack).split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  return fold(query).split(/\s+/).filter(Boolean)
    .every((part) => words.some((word) => word.startsWith(part)));
}

/**
 * The option a key moves to, read from the layout as drawn: the nearest
 * option in that direction, preferring the same row or column. Null when
 * there is none, so the key keeps its native scrolling.
 */
function optionToward(current: HTMLElement, options: HTMLElement[], key: string): HTMLElement | null {
  const from = current.getBoundingClientRect();
  const horizontal = key === "ArrowLeft" || key === "ArrowRight";
  const forward = key === "ArrowRight" || key === "ArrowDown";
  let best: { option: HTMLElement; aligned: boolean; score: number } | null = null;
  for (const option of options) {
    // `checkVisibility` is newer than the browsers supported (Safari 17.4).
    const visible = typeof option.checkVisibility === "function" ? option.checkVisibility() : true;
    if (option === current || !visible) continue;
    const to = option.getBoundingClientRect();
    const gap = horizontal
      ? forward ? to.left - from.right : from.left - to.right
      : forward ? to.top - from.bottom : from.top - to.bottom;
    if (gap < -1) continue;
    const aligned = horizontal
      ? to.top < from.bottom && to.bottom > from.top
      : to.left < from.right && to.right > from.left;
    const offset = horizontal
      ? Math.abs((to.top + to.bottom) / 2 - (from.top + from.bottom) / 2)
      : Math.abs((to.left + to.right) / 2 - (from.left + from.right) / 2);
    const score = aligned ? gap + offset / 1000 : gap + 2 * offset;
    if (!best || (aligned && !best.aligned) || (aligned === best.aligned && score < best.score)) {
      best = { option, aligned, score };
    }
  }
  return best?.option ?? null;
}

export default function PageIconGrid({
  value,
  onSelect,
}: {
  value: PageIconName | null;
  onSelect: (name: PageIconName) => void;
}) {
  const t = useTranslations("Pages");
  const id = useId();
  const [query, setQuery] = useState("");
  const list = useRef<HTMLDivElement>(null);
  const groups = useMemo(() => PAGE_ICON_CATEGORIES.map((category) => {
    const label = t(CATEGORY_LABEL[category.id]);
    return {
      id: category.id,
      label,
      names: (category.names as readonly PageIconName[]).filter((name) =>
        !query.trim() || matchesIconQuery(query, `${pageIconLabel(name)} ${label}`)),
    };
  }).filter((group) => group.names.length > 0), [query, t]);
  const shown = groups.flatMap((group) => group.names);
  // One tab stop in the grid: the current icon when it shows, else the first.
  const focusable = value && shown.includes(value) ? value : shown[0];
  const options = () => [...(list.current?.querySelectorAll<HTMLElement>("[role=option]") ?? [])];

  return (
    <div className="flex h-[340px] w-full flex-col">
      <div data-sheet-search className="flex items-center gap-2 border-b border-border p-2">
        <HugeiconsIcon icon={Search01Icon} className="hidden shrink-0 app-mobile:block" />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown") {
              event.preventDefault();
              options()[0]?.focus();
            }
          }}
          placeholder={t("searchIcons")}
          aria-label={t("searchIcons")}
          aria-controls={`${id}-list`}
          className="h-8 min-w-0 flex-1 rounded-md bg-control px-2 text-sm outline-none focus-visible:bg-control-hover app-mobile:px-0"
        />
      </div>
      <div
        ref={list}
        id={`${id}-list`}
        role="listbox"
        aria-label={t("iconTabIcon")}
        className="scrollbar-quiet relative flex-1 overflow-y-auto pb-1"
        onKeyDown={(event) => {
          if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) return;
          if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.defaultPrevented) return;
          const current = event.target as HTMLElement;
          if (current.getAttribute("role") !== "option") return;
          const next = optionToward(current, options(), event.key);
          if (!next) return;
          event.preventDefault();
          next.focus();
          next.scrollIntoView({ block: "nearest", inline: "nearest" });
        }}
      >
        {groups.length === 0 ? (
          <p className="flex h-full items-center justify-center text-sm text-muted-foreground">{t("noIcons")}</p>
        ) : groups.map((group) => (
          <div key={group.id} role="group" aria-labelledby={`${id}-${group.id}`}>
            <div id={`${id}-${group.id}`} className="bg-popover px-3 pt-3 pb-1.5 text-xs font-medium text-muted-foreground">
              {group.label}
            </div>
            <div className="grid grid-cols-9 px-1">
              {group.names.map((name) => (
                <button
                  key={name}
                  type="button"
                  role="option"
                  aria-selected={name === value}
                  aria-label={pageIconLabel(name)}
                  tabIndex={name === focusable ? 0 : -1}
                  onClick={() => onSelect(name)}
                  className={cn(
                    "flex aspect-square items-center justify-center rounded-md text-foreground outline-none",
                    "hover:bg-accent focus-visible:bg-accent focus-visible:ring-2 focus-visible:ring-ring app-mobile:rounded-xl",
                    name === value && "bg-accent",
                  )}
                >
                  <AppIcon icon={PAGE_ICON_DATA[name]} className="size-5 app-mobile:size-6" aria-hidden />
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
