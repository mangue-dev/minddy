"use client";

// A floating outline: the list of a long surface's sections, placed at its
// top right, out of the flow and out of the scroll. It is read at two
// distances: at rest, a pile of DASHES whose length says the level of each
// section and whose darker one says where the reader is; on hover or focus,
// a bordered panel that carries the titles themselves, one line each. At
// rest it takes no room and bears no names.
//
// It only draws: the surface that mounts it says which sections exist, which
// one is current and what choosing one does. The page table of contents
// (components/pages/page-toc.tsx) and the library's months both use it.

import { useState, type ComponentPropsWithoutRef } from "react";
import { cn } from "@/lib/utils";
import { AppTooltip } from "@/components/ui/app-tooltip";

export interface OutlineEntry {
  id: string;
  text: string;
  /** 1 to 3; deeper levels draw as the third. */
  level: number;
}

/** Length of the dash at rest, by level. */
const DASH_WIDTH: Record<number, string> = { 1: "w-4", 2: "w-3", 3: "w-2" };

/** Indentation of the unfolded title, by level. */
const INDENT: Record<number, string> = { 1: "pl-0", 2: "pl-3", 3: "pl-6" };

export function FloatingOutline({
  entries,
  activeId,
  onSelect,
  label,
  className,
  ...props
}: Omit<ComponentPropsWithoutRef<"div">, "onSelect"> & {
  entries: readonly OutlineEntry[];
  activeId: string | null;
  onSelect: (id: string) => void;
  /** The accessible name of the list. */
  label: string;
}) {
  // Which entries the row actually clips. A tooltip on an entry whose text
  // already fits would repeat what is on the screen, and — worse — stand
  // between the mouse and the rows below it. Only a clipped label earns one.
  const [clipped, setClipped] = useState<Record<string, boolean>>({});

  // Ref callback per entry label. Its identity changes at each render, so
  // React re-runs it whenever the outline renders and it only writes state
  // on a real flip.
  const trackClipped = (id: string) => (el: HTMLSpanElement | null) => {
    if (!el) return;
    const isClipped = el.scrollWidth > el.clientWidth;
    setClipped((current) =>
      current[id] === isClipped ? current : { ...current, [id]: isClipped }
    );
  };

  return (
    /* TWO LAYERS superimposed, and this is what allows you to animate without jumping.
 The folded lines and the unfolded panel do not have the same pitch, nor the same
 width, nor the same line height. As long as they were only ONE
 stack, switching from one to the other meant animating one geometry against
 another: the lines left along the way, and caught up again when closing. Stacked at the same top edge, each keeps its own layout on the
 page — nothing is recalculated, and all that remains is a crossfade,
 which cannot jump.

 The envelope is `pointer-events-none`: it measures the width of the
 panel, and without that it would intercept the clicks of the document on sixteen
 centimeters of space. Only the VISIBLE layers take the mouse again.
 Hovering still goes up to here — that's what unfolds. */
    <div
      {...props}
      className={cn(
        // ANCHORED AT THE TOP, and not centered: a centered table moves at
        // the eye when the window changes height, and on a long page it
        // ends in the middle of the text rather than at the top of what we read.
        "group/toc pointer-events-none absolute top-20 right-2 w-64",
        // Above the editor's chrome: the drag handle's wrapper, where the
        // comment button is placed, is itself `z-index: 10` and comes later
        // in the document, so at an equal index it painted over the table.
        "z-20",
        // Under `lg`, the text column and table would compete for the same
        // place: it disappears rather than going over the document.
        "hidden lg:block",
        className
      )}
    >
      {/* AT REST — the silhouette of the document. The strokes are the only thing on the screen, and the tight pitch (10 px) is what makes them read like a silhouette rather than a list. */}
      <div
        aria-hidden
        className={cn(
          "pointer-events-auto ml-auto flex w-10 flex-col items-end py-1.5 pr-1.5",
          // A page of a hundred titles should not cause the lines to run across
          // full height: the silhouette is cut, it does not scroll.
          "max-h-[70vh] overflow-hidden",
          "transition-opacity duration-200 ease-out",
          "group-hover/toc:pointer-events-none group-hover/toc:opacity-0",
          "group-focus-within/toc:pointer-events-none group-focus-within/toc:opacity-0"
        )}
      >
        {entries.map((entry) => (
          <span key={entry.id} className="flex h-2.5 items-center">
            <span
              className={cn(
                "h-0.5 rounded-full transition-colors",
                DASH_WIDTH[Math.min(entry.level, 3)],
                entry.id === activeId ? "bg-foreground/70" : "bg-foreground/25"
              )}
            />
          </span>
        ))}
      </div>

      {/* ON HOVER — the panel, placed on top, at the same high edge. It enters
 a hair to the left: the movement tells where it comes from, without
neither of the two layers having to reorganize itself. */}
      <nav
        aria-label={label}
        data-floating-surface
        data-floating-surface-layer="local"
        className={cn(
          "absolute top-0 right-0 w-64",
          // `gap-0.5`: the headings breathe apart, as a menu's rows do.
          "scrollbar-quiet flex max-h-[70vh] flex-col gap-0.5 overflow-y-auto",
          // The surface and padding of the app's dropdown menus
          // (components/ui/dropdown-menu.tsx): 12 px radius, 8 px padding,
          // and rows of the same height and inner radius.
          // The background comes from the shared `[data-floating-surface]`
          // rule in globals.css — the same translucent, blurred surface as
          // popovers, menus and selects. `layer="local"` opts out of the
          // global z-index elevation: the table lives inside the page
          // panel, it is not a short-lived portaled overlay.
          "rounded-xl bg-popover p-2 shadow-md ring-1 ring-border",
          "pointer-events-none translate-x-1 opacity-0",
          "transition-[opacity,transform] duration-200 ease-out",
          "group-hover/toc:pointer-events-auto group-hover/toc:translate-x-0 group-hover/toc:opacity-100",
          "group-focus-within/toc:pointer-events-auto group-focus-within/toc:translate-x-0 group-focus-within/toc:opacity-100"
        )}
      >
        {entries.map((entry) => {
          const current = entry.id === activeId;
          const level = Math.min(entry.level, 3);
          const button = (
            <button
              key={entry.id}
              type="button"
              onClick={(event) => {
                // Clicking leaves focus on the button, and
                // `group-focus-within` would then hold the panel open after
                // the mouse has left it. Blurring hands the panel back to
                // hover; keyboard navigation (Tab) still keeps it open,
                // which is what `focus-within` exists for.
                event.currentTarget.blur();
                onSelect(entry.id);
              }}
              className={cn(
                "flex min-h-8 w-full shrink-0 items-center rounded-sm px-2 py-1.5 outline-none",
                "transition-colors hover:bg-muted",
                "focus-visible:ring-2 focus-visible:ring-ring"
              )}
            >
              <span
                ref={trackClipped(entry.id)}
                className={cn(
                  "min-w-0 flex-1 truncate text-left text-[0.8125rem] font-medium",
                  // The withdrawal says the hierarchy here, where at rest it is the
                  // length of the line that says it.
                  INDENT[level],
                  current ? "text-foreground" : "text-muted-foreground"
                )}
              >
                {entry.text}
              </span>
            </button>
          );
          // Only a clipped label gets a tooltip, and on the LEFT: above, it
          // would stand between the mouse and the rows underneath and break
          // the very navigation the table exists for.
          return clipped[entry.id] ? (
            <AppTooltip key={entry.id} label={entry.text} side="left">
              {button}
            </AppTooltip>
          ) : (
            button
          );
        })}
      </nav>
    </div>
  );
}
