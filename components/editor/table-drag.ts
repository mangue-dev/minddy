// What is dragged on a table (table-controls.tsx): the handle of a row or column
// to reorder it, with the gestures of a dragged block
// (components/pages/block-drag.ts), the edge of a column to resize it, and the
// buttons that add rows or columns. Escape cancels all three.

import type { Editor } from "@tiptap/core";
import type { Transaction } from "@tiptap/pm/state";
import { BLOCK_DRAGGING_CLASS } from "@/components/pages/block-drag";
import {
  columnWidths,
  lineCount,
  moveLine,
  selectLine,
  setColumnWidths,
  setLineCount,
  type TableLine,
} from "@/components/pages/table-commands";
import { tableShapeKey } from "@/components/pages/table-editing";
import { DEFAULT_COLUMN_WIDTH, clampColumnWidth } from "@/lib/table-column-widths";
import { scrollPane } from "@/lib/scroll-pane";

const DRAG_THRESHOLD = 4;
const SCROLL_EDGE = 36;
const SCROLL_STEP = 8;
/** How far the pointer goes to add one row, which is what an empty one
    measures, or one column: less than its width, or the window's edge would
    be reached after two. */
const LINE_STEP = { row: 41, column: 56 } as const;
/** On <html> during a resize: the cursor of the gesture, everywhere. */
const RESIZING_CLASS = "table-resizing";

/** Where each row or column starts on screen, then where the last one ends. */
export function lineEdges(table: HTMLTableElement, axis: TableLine["axis"]): number[] {
  const lines: HTMLElement[] = axis === "row" ? [...table.rows] : [...(table.rows[0]?.cells ?? [])];
  const boxes = lines.map((line) => line.getBoundingClientRect());
  if (boxes.length === 0) return [];
  const last = boxes[boxes.length - 1];
  return axis === "row"
    ? [...boxes.map((box) => box.top), last.bottom]
    : [...boxes.map((box) => box.left), last.right];
}

/** The boundary nearest to `at`: 0 before the first line, n after the last. */
export function nearestEdge(edges: readonly number[], at: number): number {
  let nearest = 0;
  edges.forEach((edge, index) => {
    if (Math.abs(edge - at) < Math.abs(edges[nearest] - at)) nearest = index;
  });
  return nearest;
}

/** The index a line takes once dropped on a boundary; its own when it stays. */
export const indexAfterDrop = (from: number, boundary: number): number =>
  boundary > from ? boundary - 1 : boundary;

/**
 * Follows a press on the handle of `line`. Below the threshold nothing
 * happens and the press stays a click, which opens the handle's menu.
 */
export function trackTableDrag(
  editor: Editor,
  line: TableLine,
  start: PointerEvent,
  onDragChange: (dragging: boolean) => void
): void {
  const { axis, index } = line;
  let { tablePos } = line;
  let dragging = false;
  let boundary: number | null = null;
  let marker: HTMLElement | null = null;
  let pointer = { x: start.clientX, y: start.clientY };
  let frame = 0;

  const tableFrame = () => {
    const dom = editor.isDestroyed ? null : editor.view.nodeDOM(tablePos);
    return dom instanceof HTMLElement ? dom : null;
  };

  const place = () => {
    const box = tableFrame();
    const table = box?.querySelector("table");
    if (!box || !table || !marker) return;
    const edges = lineEdges(table, axis);
    if (edges.length === 0) return;
    boundary = nearestEdge(edges, axis === "row" ? pointer.y : pointer.x);
    const around = box.getBoundingClientRect();
    const inner = table.getBoundingClientRect();
    if (axis === "row") {
      marker.style.width = `${Math.round(Math.min(around.width, inner.width))}px`;
      marker.style.transform = `translate(${Math.round(around.left)}px, ${Math.round(edges[boundary] - 1)}px)`;
    } else {
      marker.style.width = "2px";
      marker.style.height = `${Math.round(inner.height)}px`;
      const x = Math.min(Math.max(edges[boundary] - 1, around.left), around.right - 2);
      marker.style.transform = `translate(${Math.round(x)}px, ${Math.round(inner.top)}px)`;
    }
  };

  // Near an edge, a wide table scrolls in its frame and a long one in its pane.
  const scroll = () => {
    frame = 0;
    const box = tableFrame();
    if (!dragging || !box) return;
    const pane = scrollPane(box);
    const target = axis === "row"
      ? (pane === document.body ? document.scrollingElement ?? document.documentElement : pane)
      : box;
    const rect = axis === "row" && pane === document.body
      ? new DOMRect(0, 0, window.innerWidth, window.innerHeight)
      : target.getBoundingClientRect();
    const [at, low, high] = axis === "row"
      ? [pointer.y, rect.top, rect.bottom]
      : [pointer.x, rect.left, rect.right];
    const step = at < low + SCROLL_EDGE ? -SCROLL_STEP : at > high - SCROLL_EDGE ? SCROLL_STEP : 0;
    if (!step) return;
    target.scrollBy(axis === "row" ? { top: step } : { left: step });
    place();
    frame = requestAnimationFrame(scroll);
  };

  const begin = () => {
    if (!selectLine({ axis, tablePos, index })(editor.state, editor.view.dispatch)) return false;
    dragging = true;
    document.documentElement.classList.add(BLOCK_DRAGGING_CLASS);
    marker = document.createElement("div");
    marker.className = "block-drag-line";
    document.body.append(marker);
    onDragChange(true);
    return true;
  };

  const onMove = (event: PointerEvent) => {
    if (event.pointerId !== start.pointerId) return;
    pointer = { x: event.clientX, y: event.clientY };
    if (!dragging) {
      if (Math.hypot(pointer.x - start.clientX, pointer.y - start.clientY) < DRAG_THRESHOLD) return;
      if (!begin()) return finish();
    }
    event.preventDefault();
    place();
    if (!frame) frame = requestAnimationFrame(scroll);
  };

  const onUp = (event: PointerEvent) => {
    if (event.pointerId !== start.pointerId) return;
    if (dragging && boundary !== null && !editor.isDestroyed) {
      moveLine({ axis, tablePos, index }, indexAfterDrop(index, boundary))(editor.state, editor.view.dispatch);
      editor.view.focus();
    }
    finish();
  };

  const onKey = (event: KeyboardEvent) => {
    if (event.key !== "Escape" || !dragging) return;
    event.preventDefault();
    event.stopPropagation();
    finish();
  };

  // A row or column added or removed by someone else during the drag changes
  // what the index names: nothing is moved then.
  const onTransaction = ({ transaction }: { transaction: Transaction }) => {
    if (!transaction.docChanged) return;
    const before = transaction.before.nodeAt(tablePos);
    tablePos = transaction.mapping.map(tablePos);
    const after = transaction.doc.nodeAt(tablePos);
    if (
      after?.type !== before?.type ||
      after?.childCount !== before?.childCount ||
      after?.firstChild?.childCount !== before?.firstChild?.childCount
    ) finish();
  };

  function finish() {
    editor.off("transaction", onTransaction);
    window.removeEventListener("pointermove", onMove, true);
    window.removeEventListener("pointerup", onUp, true);
    window.removeEventListener("pointercancel", finish, true);
    window.removeEventListener("keydown", onKey, true);
    if (frame) cancelAnimationFrame(frame);
    marker?.remove();
    if (!dragging) return;
    dragging = false;
    document.documentElement.classList.remove(BLOCK_DRAGGING_CLASS);
    onDragChange(false);
  }

  editor.on("transaction", onTransaction);
  window.addEventListener("pointermove", onMove, true);
  window.addEventListener("pointerup", onUp, true);
  window.addEventListener("pointercancel", finish, true);
  window.addEventListener("keydown", onKey, true);
}

/** `canceled` by Escape or the system, `changed` when someone else's edit gave
    the table another shape. */
type GestureEnd = "released" | "canceled" | "changed";

interface Gesture {
  move: (event: PointerEvent) => void;
  end: (how: GestureEnd) => void;
}

/** Follows a press until its release. `ownEdit` says whether the edit being
    applied is the gesture's: any other one that changes the shape of the
    table ends it. `table.pos` follows the table. */
function follow(
  editor: Editor,
  start: PointerEvent,
  table: { pos: number },
  ownEdit: () => boolean,
  gesture: Gesture
): void {
  let ended = false;
  const finish = (how: GestureEnd) => {
    if (ended) return;
    ended = true;
    editor.off("transaction", onTransaction);
    window.removeEventListener("pointermove", onMove, true);
    window.removeEventListener("pointerup", onUp, true);
    window.removeEventListener("pointercancel", onCancel, true);
    window.removeEventListener("keydown", onKey, true);
    gesture.end(how);
  };
  const onMove = (event: PointerEvent) => {
    if (event.pointerId !== start.pointerId) return;
    if (editor.isDestroyed) return finish("canceled");
    event.preventDefault();
    gesture.move(event);
  };
  const onUp = (event: PointerEvent) => {
    if (event.pointerId === start.pointerId) finish("released");
  };
  const onCancel = () => finish("canceled");
  const onKey = (event: KeyboardEvent) => {
    if (event.key !== "Escape") return;
    event.preventDefault();
    event.stopPropagation();
    finish("canceled");
  };
  const onTransaction = ({ transaction }: { transaction: Transaction }) => {
    if (!transaction.docChanged) return;
    const before = transaction.before.nodeAt(table.pos);
    table.pos = transaction.mapping.map(table.pos);
    const after = transaction.doc.nodeAt(table.pos);
    if (ownEdit()) return;
    if (
      after?.type !== before?.type ||
      after?.childCount !== before?.childCount ||
      after?.firstChild?.childCount !== before?.firstChild?.childCount
    ) finish("changed");
  };
  editor.on("transaction", onTransaction);
  window.addEventListener("pointermove", onMove, true);
  window.addEventListener("pointerup", onUp, true);
  window.addEventListener("pointercancel", onCancel, true);
  window.addEventListener("keydown", onKey, true);
}

const tableElement = (editor: Editor, pos: number): HTMLTableElement | null => {
  const dom = editor.isDestroyed ? null : editor.view.nodeDOM(pos);
  return dom instanceof HTMLElement ? dom.querySelector("table") : null;
};

/** The width of every column on screen. */
export const measuredWidths = (table: HTMLTableElement): number[] =>
  Array.from(table.rows[0]?.cells ?? [], (cell) => clampColumnWidth(cell.getBoundingClientRect().width));

/** The widths once `column` takes `width`: every other column keeps the one it
    has on screen, so only the dragged edge moves. */
export const widthsWith = (widths: readonly number[], column: number, width: number): number[] =>
  widths.map((current, index) => (index === column ? clampColumnWidth(width) : current));

/** Drags the right edge of a column. */
export function trackColumnResize(
  editor: Editor,
  tablePos: number,
  column: number,
  start: PointerEvent,
  onDragChange: (dragging: boolean) => void
): void {
  const element = tableElement(editor, tablePos);
  if (!element) return;
  const table = { pos: tablePos };
  const initial = measuredWidths(element);
  let widths = initial;
  let frame = 0;
  const preview = (value: { tablePos: number; widths: number[] } | null) => {
    if (!editor.isDestroyed) editor.view.dispatch(editor.state.tr.setMeta(tableShapeKey, value));
  };
  document.documentElement.classList.add(RESIZING_CLASS);
  onDragChange(true);
  follow(editor, start, table, () => false, {
    move: (event) => {
      widths = widthsWith(initial, column, initial[column] + event.clientX - start.clientX);
      frame ||= requestAnimationFrame(() => {
        frame = 0;
        preview({ tablePos: table.pos, widths });
      });
    },
    end: (how) => {
      if (frame) cancelAnimationFrame(frame);
      document.documentElement.classList.remove(RESIZING_CLASS);
      preview(null);
      if (how === "released" && widths[column] !== initial[column] && !editor.isDestroyed) {
        setColumnWidths(table.pos, widths)(editor.state, editor.view.dispatch);
      }
      onDragChange(false);
    },
  });
}

/** Sets the width of one column, from the keyboard or with a double click,
    which gives it the default back (`by` null). */
export function resizeColumn(editor: Editor, tablePos: number, column: number, by: number | null): void {
  const element = tableElement(editor, tablePos);
  const node = editor.state.doc.nodeAt(tablePos);
  if (!element || !node) return;
  const measured = measuredWidths(element);
  // A table without any width has nothing to give back.
  if (by === null && columnWidths(node).every((width) => width === null)) return;
  const widths = by === null
    ? columnWidths(node).map((width, index) => (index === column ? DEFAULT_COLUMN_WIDTH : width))
    : widthsWith(measured, column, measured[column] + by);
  setColumnWidths(tablePos, widths)(editor.state, editor.view.dispatch);
}

/**
 * Drags a button that adds rows or columns: away from the table adds some,
 * back towards it removes the empty ones at its end. Below the threshold
 * nothing happens and the press stays a click, which adds one.
 */
export function trackSizeDrag(
  editor: Editor,
  axis: TableLine["axis"],
  tablePos: number,
  start: PointerEvent,
  onDragChange: (dragging: boolean) => void
): void {
  const table = { pos: tablePos };
  const initial = lineCount(editor.state.doc, { axis, tablePos });
  const top = tableElement(editor, tablePos)?.getBoundingClientRect().top ?? 0;
  let dragging = false;
  let edited = false;
  let own = false;
  const resize = (count: number) => {
    own = true;
    edited = setLineCount({ axis, tablePos: table.pos }, count, edited)(editor.state, editor.view.dispatch) || edited;
    own = false;
    const box = tableElement(editor, table.pos)?.parentElement;
    if (axis === "column" && box) box.scrollLeft = box.scrollWidth;
  };
  follow(editor, start, table, () => own, {
    move: (event) => {
      const x = event.clientX - start.clientX;
      const y = event.clientY - start.clientY;
      if (!dragging) {
        if (Math.hypot(x, y) < DRAG_THRESHOLD) return;
        dragging = true;
        document.documentElement.classList.add(RESIZING_CLASS);
        document.documentElement.dataset.tableResizing = axis;
        onDragChange(true);
      }
      // A page scrolled during the drag moves the table under the pointer.
      const scrolled = (tableElement(editor, table.pos)?.getBoundingClientRect().top ?? top) - top;
      const travel = axis === "row" ? y - scrolled : x;
      resize(Math.max(1, initial + Math.round(travel / LINE_STEP[axis])));
    },
    end: (how) => {
      if (!dragging) return;
      if (how === "canceled" && !editor.isDestroyed) resize(initial);
      document.documentElement.classList.remove(RESIZING_CLASS);
      delete document.documentElement.dataset.tableResizing;
      onDragChange(false);
    },
  });
}
