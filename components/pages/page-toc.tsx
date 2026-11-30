"use client";

// The one-page floating TABLE OF CONTENTS. Its drawing is shared
// (components/floating-outline.tsx); this module reads the headings, follows
// the scroll and goes to the block.
//
// It is placed at the top right of the panel, out of the flow and out of the
// scroll, and it is read at two distances: at rest, a pile of TRAITS
// whose length indicates the level of the title and whose position indicates where we are
// is; on hover, a bordered panel which bears the titles themselves, one line
// each. This is Notion's gesture, and what makes it good is precisely what it
// does not do at rest: it takes no room, it bears no names, it does not ask to
// be read.
//
// Clicking goes there AND turns the block back on: after scrolling, nothing distinguishes the
// title that we asked for from our neighbors who arrived on the screen at the same time.
//
// She says nothing when there is nothing to say: under two titles, a page is
// browses by eye, and a one-line table of contents is an ornament.
//
// Where do the titles come from: from the STATE ProseMirror, not from the DOM. It's the same
// source as the saved document, so it cannot describe a page
// which no longer exists; and it follows the strike without us having to observe anything
// let it be. The DOM only serves one purpose here, to measure — where is this title at
// the screen, and where should you scroll to get it there.

import {
  memo,
  useCallback,
  useEffect,
  useRef,
  useState,
  type RefObject,
} from "react";
import { useTranslations } from "next-intl";
import type { Editor } from "@tiptap/core";
import { revealBlock } from "@/components/pages/block-actions";
import { FloatingOutline } from "@/components/floating-outline";
import { readHeadings, sameHeadings, type TocEntry } from "@/lib/pages-toc";

/** Below, the table does not appear: see the header. */
const MIN_HEADINGS = 2;

/** Margin above the target title, once the scrolling is finished. */
const SCROLL_MARGIN = 24;

function headingElement(editor: Editor, pos: number): HTMLElement | null {
  if (editor.isDestroyed || pos > editor.state.doc.content.size) return null;
  const dom = editor.view.nodeDOM(pos);
  return dom instanceof HTMLElement ? dom : null;
}

/**
 * Memoized: the page re-renders while its document is typed, and the table
 * reads the document itself. Its two props are the editor and a ref.
 */
export const PageToc = memo(function PageToc({
  editor,
  scrollRef,
}: {
  editor: Editor | null;
  /** The moving container — the one we measure, and the one we move. */
  scrollRef: RefObject<HTMLElement | null>;
}) {
  const t = useTranslations("Pages");
  const [entries, setEntries] = useState<TocEntry[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  // Every keystroke above a heading moves its position, but only measuring
  // and scrolling need it. Positions live here, refreshed on each update, so
  // typing re-renders the table only when the headings themselves change.
  const positions = useRef(new Map<string, number>());

  useEffect(() => {
    if (!editor) return;
    const read = () => {
      const next = readHeadings(editor.state.doc);
      positions.current = new Map(next.map((entry) => [entry.id, entry.pos]));
      setEntries((current) => (sameHeadings(current, next) ? current : next));
    };
    read();
    editor.on("update", read);
    return () => {
      editor.off("update", read);
    };
  }, [editor]);

  // Where we are: the last title passed above the fold.
  // Measured by scrolling rather than by an intersection observer, because
  // the question is not "which titles are visible" (they can be visible
  // three, or zero on a long section) but "which one am I trying to
  // read”, and this response is always defined.
  useEffect(() => {
    // `scrollRef` is read INTO the effect: at first rendering it is still empty (the
    // container is painted after), and it is the passage from zero to N titles which
    // replay this effect, once the editor is mounted.
    const root = scrollRef.current;
    if (!editor || !root || entries.length < MIN_HEADINGS) return;
    let frame = 0;
    const measure = () => {
      frame = 0;
      const line = root.getBoundingClientRect().top + SCROLL_MARGIN * 3;
      let current = entries[0].id;
      for (const entry of entries) {
        const pos = positions.current.get(entry.id);
        const element = pos === undefined ? null : headingElement(editor, pos);
        if (element && element.getBoundingClientRect().top <= line) {
          current = entry.id;
        }
      }
      setActiveId(current);
    };
    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(measure);
    };
    measure();
    root.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      root.removeEventListener("scroll", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [editor, scrollRef, entries]);

  /* ── The blink of the block reached ────────────────────────── ──────────
 Arriving at the right place is not enough: once the scrolling is finished, nothing on the screen says WHICH of the visible titles we requested. `revealBlock` is
 exactly what the anchor of a block link uses — same gesture, same
 signal, and not a second vocabulary to say the same thing.
 We keep something to cancel it: without it, the timer of the previous click
 would turn off the block we just turned on. */
  const unflash = useRef<(() => void) | null>(null);
  useEffect(
    () => () => {
      unflash.current?.();
    },
    []
  );

  const goTo = useCallback(
    (id: string) => {
      const container = scrollRef.current;
      const pos = positions.current.get(id);
      if (!editor || !container || pos === undefined) return;
      // Go there AND turn it on: `revealBlock` holds the two together, and says
      // why the scrolling there is DRY — a blink played for a
      // soft scrolling is a blink that no one sees.
      //
      // The margin is counted from the top of the container, not by
      // `scrollIntoView`: this sticks the title to the top edge, under the thread
      // of Ariane and the registration status pinned to it.
      unflash.current?.();
      unflash.current = revealBlock(editor, container, pos, SCROLL_MARGIN);
    },
    [editor, scrollRef]
  );

  if (entries.length < MIN_HEADINGS) return null;

  return (
    <FloatingOutline
      data-page-toc=""
      entries={entries}
      activeId={activeId}
      onSelect={goTo}
      label={t("tableOfContents")}
    />
  );
});
