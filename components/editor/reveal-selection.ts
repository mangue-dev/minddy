// The scroll that keeps the caret above the phone's keyboard toolbar. Apart
// from the toolbar itself, which only a phone loads: the editor calls it too.

import type { EditorView } from "@tiptap/pm/view";
import { isFocusingOffscreen } from "@/lib/use-mobile-layout";
import { visibleBand } from "@/lib/visible-band";

/**
 * The island's height, and the gap it keeps around itself. Every field typed
 * in sits the same gap above the keyboard (app/globals.css, `[data-keyboard-dock]`).
 */
export const TOOLBAR_HEIGHT = 52;
export const TOOLBAR_GAP = 8;
/** What the sheets above the keyboard reserve for it (app/globals.css). */
export const TOOLBAR_RESERVE = TOOLBAR_HEIGHT + TOOLBAR_GAP * 2;
/** The room kept between the caret's line and the toolbar. */
const CARET_ROOM = 48;

function scrollParent(node: HTMLElement | null): HTMLElement | null {
  for (let element = node?.parentElement ?? null; element; element = element.parentElement) {
    const { overflowY } = getComputedStyle(element);
    if ((overflowY === "auto" || overflowY === "scroll") && element.scrollHeight > element.clientHeight) {
      return element;
    }
  }
  return null;
}

/**
 * Scroll the caret's line above the toolbar, with room to read what is typed.
 * The one scroll of the selection on mobile: ProseMirror hands its own over
 * (components/editor/rich-editor.tsx), so typing at the foot of the notebook
 * no longer jumped twice (MIN-870). Smooth, towards an absolute position: the
 * caret and the scroll move together, so a call made while an earlier scroll
 * is still running aims at the same place instead of adding to it.
 */
export function revealSelection(view: EditorView) {
  // A field taking the focus spends one frame off screen
  // (lib/use-mobile-layout.ts): its caret is read once it is back, or the
  // scroll aimed 2000px above and sent the panel to its top.
  if (isFocusingOffscreen(view.dom)) {
    requestAnimationFrame(() => {
      if (!view.isDestroyed) revealSelection(view);
    });
    return;
  }
  let caret: { top: number; bottom: number };
  try {
    caret = view.coordsAtPos(view.state.selection.head);
  } catch {
    return;
  }
  const band = visibleBand();
  const bottom = band.bottom - TOOLBAR_RESERVE - CARET_ROOM;
  const delta = caret.bottom > bottom ? caret.bottom - bottom : caret.top < band.top + 8 ? caret.top - band.top - 8 : 0;
  if (!delta) return;
  // Never the document: the app shell pins it, and a scrolled document is
  // what slid the whole app under the status bar.
  const parent = scrollParent(view.dom as HTMLElement);
  if (!parent) return;
  const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  parent.scrollTo({ top: parent.scrollTop + delta, behavior: smooth ? "smooth" : "auto" });
}
