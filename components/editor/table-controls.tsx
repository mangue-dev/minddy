"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import type { Editor } from "@tiptap/core";
import type { Command, Transaction } from "@tiptap/pm/state";
import { useEditorState } from "@tiptap/react";
import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Add01Icon,
  ArrowDown02Icon,
  ArrowLeft02Icon,
  ArrowRight02Icon,
  ArrowUp02Icon,
  Copy01Icon,
  DeleteColumnIcon,
  DeleteRowIcon,
  DragDropHorizontalIcon,
  DragDropVerticalIcon,
  EraserIcon,
  InsertColumnLeftIcon,
  InsertColumnRightIcon,
  InsertRowDownIcon,
  InsertRowUpIcon,
  TextAlignCenterIcon,
  TextAlignLeftIcon,
  TextAlignRightIcon,
} from "@hugeicons/core-free-icons";
import { AppTooltip } from "@/components/ui/app-tooltip";
import { ConfirmDeleteDialog } from "@/components/ui/confirm-delete-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { onEditorDom } from "@/components/editor/editor-dom";
import { resizeColumn, trackColumnResize, trackSizeDrag, trackTableDrag } from "@/components/editor/table-drag";
import {
  clearLine,
  deleteLine,
  duplicateLine,
  insertLine,
  lineCount,
  moveLine,
  selectLine,
  selectedLine,
  tableAt,
  type TableAxis,
  type TableLine,
} from "@/components/pages/table-commands";
import {
  alignColumns,
  columnAlign,
  currentCell,
  selectionInTable,
  tableAround,
  type ColumnAlign,
} from "@/components/pages/table-editing";
import { useMediaQuery } from "@/lib/use-media-query";
import { cn } from "@/lib/utils";

const ALIGNMENTS = [
  { value: "left", icon: TextAlignLeftIcon, labelKey: "tableAlignLeft" },
  { value: "center", icon: TextAlignCenterIcon, labelKey: "tableAlignCenter" },
  { value: "right", icon: TextAlignRightIcon, labelKey: "tableAlignRight" },
] as const;

/** The words and the icons of each axis; what they do is the same. */
const AXES = {
  row: {
    menuKey: "tableRowMenu",
    before: { icon: InsertRowUpIcon, labelKey: "tableRowAbove" },
    after: { icon: InsertRowDownIcon, labelKey: "tableRowBelow" },
    back: { icon: ArrowUp02Icon, labelKey: "tableMoveUp" },
    forward: { icon: ArrowDown02Icon, labelKey: "tableMoveDown" },
    remove: {
      icon: DeleteRowIcon,
      labelKey: "tableDeleteRow",
      nameKey: "tableRowName",
      descriptionKey: "tableDeleteRowDescription",
    },
  },
  column: {
    menuKey: "tableColumnMenu",
    before: { icon: InsertColumnLeftIcon, labelKey: "tableColumnLeft" },
    after: { icon: InsertColumnRightIcon, labelKey: "tableColumnRight" },
    back: { icon: ArrowLeft02Icon, labelKey: "tableMoveLeft" },
    forward: { icon: ArrowRight02Icon, labelKey: "tableMoveRight" },
    remove: {
      icon: DeleteColumnIcon,
      labelKey: "tableDeleteColumn",
      nameKey: "tableColumnName",
      descriptionKey: "tableDeleteColumnDescription",
    },
  },
} as const;

/** Thickness of the bars that add a row or a column, and their gap to it. */
const BAR = 16;
const BAR_GAP = 4;
/** How far from the table its controls stay under the pointer. */
const REACH = { top: 20, left: 20, right: BAR + BAR_GAP + 8, bottom: BAR + BAR_GAP + 8 };
/** How far inside an edge the pointer brings out what stands on it: the whole
    handle, or the bar. The rest of the table stays free of them. */
const NEAR = { handle: 18, bar: 18 };
/** What an arrow key adds to a column's width. */
const RESIZE_STEP = 16;

const HANDLE =
  "absolute z-10 flex items-center justify-center rounded-[5px] after:absolute " +
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

/** Without a transition: it goes from one column to the next with the pointer. */
const WHOLE_HANDLE =
  "border border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground " +
  "data-[active=true]:border-primary data-[active=true]:bg-primary data-[active=true]:text-primary-foreground";

/** Astride the table's edge under a mouse. Under a finger they are bigger and
    stand outside, or they would take the taps meant for the cell. */
const HANDLE_AXIS: Record<TableAxis, string> = {
  column:
    "h-3.5 w-6 -translate-1/2 after:inset-x-0 after:-top-2 after:bottom-0 " +
    "pointer-coarse:h-5 pointer-coarse:w-9 pointer-coarse:-translate-y-full pointer-coarse:after:-inset-x-1 pointer-coarse:after:-top-5",
  row:
    "h-6 w-3.5 -translate-1/2 after:inset-y-0 after:-left-1 after:right-0 " +
    "pointer-coarse:h-9 pointer-coarse:w-4 pointer-coarse:-translate-x-full pointer-coarse:after:-inset-y-1 pointer-coarse:after:-left-5",
};

const ADD_BAR =
  "absolute z-10 flex items-center justify-center rounded-[5px] bg-control text-muted-foreground " +
  "animate-in fade-in-0 duration-100 hover:bg-control-hover hover:text-foreground " +
  "touch-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

/** Over the line between two columns, for the height of the table. */
const COLUMN_EDGE =
  "absolute z-10 w-[7px] -translate-x-1/2 cursor-col-resize touch-none outline-none pointer-coarse:w-4 " +
  "after:absolute after:inset-y-0 after:left-1/2 after:w-0.5 after:-translate-x-1/2 " +
  "hover:after:bg-primary focus-visible:after:bg-primary data-[active=true]:after:bg-primary";

interface Target {
  tablePos: number;
  row: number;
  column: number;
}

/** The longest cell text that names its line in a dialog. */
const NAME_LENGTH = 60;

/** What the pointer is close enough to for it to show whole. */
interface Near {
  row: boolean;
  column: boolean;
  addRow: boolean;
  addColumn: boolean;
}

const NOTHING_NEAR: Near = { row: false, column: false, addRow: false, addColumn: false };

const sameNear = (a: Near, b: Near) =>
  a.row === b.row && a.column === b.column && a.addRow === b.addRow && a.addColumn === b.addColumn;

/** A drag under way on the table: a line moved, a column resized, or rows or
    columns added. */
type Gesture = "move" | "resize" | "addRow" | "addColumn";

const sameTarget = (a: Target | null, b: Target | null) =>
  a === b || (a !== null && b !== null && a.tablePos === b.tablePos && a.row === b.row && a.column === b.column);

/** Where the controls stand, from the corner of their layer. */
interface Place {
  top: number;
  left: number;
  width: number;
  height: number;
  /** Below the scrollbar of a wide table. */
  bottom: number;
  /** The middle of the visible part of the column; null once scrolled away. */
  column: number | null;
  row: number;
  addColumn: number;
  /** The visible right edges of the column and of the one before it. */
  edges: { column: number; left: number }[];
}

/** The right edge of the nearest ancestor that clips `element`. */
function clipRight(element: HTMLElement): number {
  for (let node = element.parentElement; node && node !== document.body; node = node.parentElement) {
    if (getComputedStyle(node).overflowX !== "visible") return node.getBoundingClientRect().right;
  }
  return window.innerWidth;
}

function measure(editor: Editor, layer: HTMLElement, target: Target): Place | null {
  const frame = editor.view.nodeDOM(target.tablePos);
  if (!(frame instanceof HTMLElement)) return null;
  const table = frame.querySelector("table");
  // A drag that removes rows or columns can take the pointed one away.
  const row = table?.rows[Math.min(target.row, table.rows.length - 1)];
  const cell = row?.cells[Math.min(target.column, row.cells.length - 1)];
  if (!table || !row || !cell) return null;
  const origin = layer.getBoundingClientRect();
  const box = frame.getBoundingClientRect();
  const inner = table.getBoundingClientRect();
  const cellBox = cell.getBoundingClientRect();
  const right = Math.min(box.right, inner.right);
  const from = Math.max(cellBox.left, box.left);
  const to = Math.min(cellBox.right, right);
  return {
    top: inner.top - origin.top,
    left: box.left - origin.left,
    width: right - box.left,
    height: inner.height,
    bottom: box.bottom - origin.top,
    column: to - from < Math.min(BAR, cellBox.width) ? null : (from + to) / 2 - origin.left,
    row: cellBox.top + cellBox.height / 2 - origin.top,
    addColumn: Math.min(right + BAR_GAP, clipRight(layer) - BAR) - origin.left,
    edges: [cell.cellIndex - 1, cell.cellIndex].flatMap((column) => {
      const edge = row.cells[column]?.getBoundingClientRect().right;
      return edge === undefined || edge <= box.left || edge > box.right + 1 ? [] : [{ column, left: edge - origin.left }];
    }),
  };
}

/** What the pointer is near to on a table; null once it has left it. */
function nearTable(frame: HTMLElement, { clientX: x, clientY: y }: PointerEvent): Near | null {
  const box = frame.getBoundingClientRect();
  const right = Math.min(box.right, frame.querySelector("table")?.getBoundingClientRect().right ?? box.right);
  if (
    x <= box.left - REACH.left || x >= right + REACH.right ||
    y <= box.top - REACH.top || y >= box.bottom + REACH.bottom
  ) return null;
  return {
    column: y < box.top + NEAR.handle,
    row: x < box.left + NEAR.handle,
    addColumn: x > right - NEAR.bar,
    addRow: y > box.bottom - NEAR.bar,
  };
}

/** The cell under the pointer, in one of this editor's tables. */
function targetAt(editor: Editor, element: Element): Target | null {
  const cell = element.closest<HTMLTableCellElement>(".page-table th, .page-table td");
  if (!cell || !editor.view.dom.contains(cell)) return null;
  const table = tableAround(editor.state.doc.resolve(editor.view.posAtDOM(cell, 0)));
  const row = cell.parentElement;
  if (!table || !(row instanceof HTMLTableRowElement)) return null;
  return { tablePos: table.pos, row: row.rowIndex, column: cell.cellIndex };
}

/**
 * The controls of a table being edited, on the table itself: a handle on the
 * column and the row under the pointer (a click opens its menu, a drag moves
 * it), the edges of the columns, which resize them, and a bar on the right and
 * below, which adds a column or a row, or several once dragged. The handles
 * are a thin line and the bars are away until the pointer comes near.
 *
 * They are laid out in the editor's own flow rather than floated on the body,
 * so they scroll and are clipped with the text, and outside the table's frame,
 * which would clip them. Without a mouse they follow the caret. Alt+F10, the
 * usual key of an editor's toolbar, reaches them: Tab moves between cells.
 */
export function TableControls({ editor }: { editor: Editor }) {
  const t = useTranslations("Pages");
  const tDatabase = useTranslations("PageDatabase");
  const tCommon = useTranslations("Common");
  const layerRef = useRef<HTMLDivElement>(null);
  const columnHandle = useRef<HTMLButtonElement>(null);
  const noHover = useMediaQuery("(hover: none)");
  const [focused, setFocused] = useState(false);
  const [pointed, setPointed] = useState<{ target: Target; near: Near } | null>(null);
  const [gesture, setGesture] = useState<Gesture | null>(null);
  // The cell the controls stay on while they are in use: their menu is open,
  // a drag is under way, or the keyboard is on them.
  const [held, setHeld] = useState<Target | null>(null);
  const [menu, setMenuState] = useState<TableAxis | null>(null);
  const openedMenu = useRef<TableAxis | null>(null);
  // The deletion being confirmed. The line is the one its handle selected.
  const [deleting, setDeletingState] = useState<TableAxis | null>(null);
  const confirming = useRef(false);
  const [place, setPlace] = useState<Place | null>(null);
  const busy = useRef(false);
  // What the press under way turned out to be, read by the click after it.
  const press = useRef({ dragged: false, menuWasOpen: false });
  const resized = useRef(-1);

  const { caret, align, doc } = useEditorState({
    editor,
    selector: ({ editor: current }) => {
      const cell = currentCell(current.state.selection);
      return {
        caret: cell && { tablePos: cell.tablePos, row: cell.row, column: cell.column },
        align: selectionInTable(current.state) ? columnAlign(current.state) : null,
        // A new row or a longer line moves the controls.
        doc: current.state.doc,
      };
    },
    equalityFn: (a, b) => a.doc === b?.doc && a.align === b?.align && sameTarget(a.caret, b.caret),
  });

  const target = held ?? (noHover ? (focused ? caret : null) : pointed?.target ?? null);
  const near = pointed?.near ?? NOTHING_NEAR;

  const hold = useCallback((next: Target | null) => {
    busy.current = next !== null;
    setHeld(next);
  }, []);

  const setMenu = useCallback((axis: TableAxis | null) => {
    openedMenu.current = axis;
    setMenuState(axis);
  }, []);

  const setDeleting = useCallback((axis: TableAxis | null) => {
    confirming.current = axis !== null;
    setDeletingState(axis);
  }, []);

  const backToText = useCallback(() => {
    hold(null);
    if (!editor.isDestroyed) editor.commands.focus(undefined, { scrollIntoView: false });
  }, [editor, hold]);

  useEffect(
    () =>
      onEditorDom(editor, (dom) => {
        const enter = () => setFocused(true);
        const leave = () => setFocused(false);
        const keydown = (event: KeyboardEvent) => {
          if (event.key !== "F10" || !event.altKey) return;
          const cell = currentCell(editor.state.selection);
          if (!cell) return;
          event.preventDefault();
          hold({ tablePos: cell.tablePos, row: cell.row, column: cell.column });
          // Rendered and placed first; the frame may have to scroll to it.
          requestAnimationFrame(() => columnHandle.current?.focus());
        };
        setFocused(dom.contains(document.activeElement));
        dom.addEventListener("focusin", enter);
        dom.addEventListener("focusout", leave);
        dom.addEventListener("keydown", keydown);
        return () => {
          dom.removeEventListener("focusin", enter);
          dom.removeEventListener("focusout", leave);
          dom.removeEventListener("keydown", keydown);
        };
      }),
    [editor, hold]
  );

  // On the document: the handles and the bars stand outside the text.
  useEffect(() => {
    if (noHover) return;
    const move = (event: PointerEvent) => {
      // A drag, of a cell selection or of anything else, changes nothing.
      if (busy.current || event.buttons !== 0 || event.pointerType === "touch" || editor.isDestroyed) return;
      const element = event.target instanceof Element ? event.target : null;
      if (!element) return;
      // Over a control, the cell stays the one it stands on.
      const over = layerRef.current?.contains(element) ? null : targetAt(editor, element);
      setPointed((prev) => {
        const next = over ?? prev?.target;
        const frame = next && editor.view.nodeDOM(next.tablePos);
        if (!next || !(frame instanceof HTMLElement)) return null;
        const around = nearTable(frame, event);
        if (!around) return null;
        return prev && sameTarget(prev.target, next) && sameNear(prev.near, around) ? prev : { target: next, near: around };
      });
    };
    const leave = () => {
      if (!busy.current) setPointed(null);
    };
    document.addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);
    return () => {
      document.removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", leave);
    };
  }, [editor, noHover]);

  // An edit above the table moves it in the document.
  useEffect(() => {
    const follow = ({ transaction }: { transaction: Transaction }) => {
      if (!transaction.docChanged) return;
      const map = (prev: Target | null) => {
        if (!prev) return prev;
        const { pos, deleted } = transaction.mapping.mapResult(prev.tablePos);
        // The whole text replaced (an equation's block that loads, a resync)
        // reports every block as deleted: the table is still at its place.
        if (deleted) return tableAt(transaction.doc, prev.tablePos) ? prev : null;
        return pos === prev.tablePos ? prev : { ...prev, tablePos: pos };
      };
      setPointed((prev) => {
        const target = map(prev?.target ?? null);
        return !prev || !target ? null : target === prev.target ? prev : { ...prev, target };
      });
      setHeld(map);
    };
    editor.on("transaction", follow);
    return () => {
      editor.off("transaction", follow);
    };
  }, [editor]);

  useLayoutEffect(() => {
    const layer = layerRef.current;
    if (!target || !layer || editor.isDestroyed) {
      setPlace(null);
      return;
    }
    const update = () => {
      if (!editor.isDestroyed) setPlace(measure(editor, layer, target));
    };
    update();
    const frame = editor.view.nodeDOM(target.tablePos);
    if (!(frame instanceof HTMLElement)) return;
    // An image that loads above the table, a pane that is resized, a wide
    // table that scrolls in its frame.
    const observer = new ResizeObserver(update);
    observer.observe(frame);
    const table = frame.querySelector("table");
    if (table) observer.observe(table);
    observer.observe(editor.view.dom);
    frame.addEventListener("scroll", update, { passive: true });
    return () => {
      observer.disconnect();
      frame.removeEventListener("scroll", update);
    };
  }, [editor, target, doc]);

  const run = (command: Command) => command(editor.state, editor.view.dispatch);

  const lineOf = (axis: TableAxis, at: Target): TableLine =>
    ({ axis, tablePos: at.tablePos, index: axis === "row" ? at.row : at.column });

  const openMenu = (axis: TableAxis) => {
    if (!target || !run(selectLine(lineOf(axis, target)))) return;
    hold(target);
    setMenu(axis);
  };

  /** Keeps the controls on their cell for the length of a drag. The click the
      browser sends after it, if any, comes first. */
  const during = (kind: Gesture) => (dragging: boolean) => {
    if (dragging) press.current.dragged = true;
    else setTimeout(() => { press.current.dragged = false; }, 0);
    setMenu(null);
    setGesture(dragging ? kind : null);
    hold(dragging ? target : null);
  };

  const add = (axis: TableAxis) => {
    if (!target || press.current.dragged) return;
    const index = lineCount(editor.state.doc, { axis, tablePos: target.tablePos });
    run(insertLine({ axis, tablePos: target.tablePos, index }));
    backToText();
  };

  const onLayerKeyDown = (event: ReactKeyboardEvent) => {
    if (event.key !== "Escape" || menu) return;
    event.preventDefault();
    event.stopPropagation();
    backToText();
  };

  const whole = (axis: TableAxis) =>
    noHover || near[axis] || menu === axis || gesture === "move" || (held !== null && !menu && !gesture);
  const shows = (bar: "addRow" | "addColumn") =>
    gesture ? gesture === bar : !menu && (noHover || near[bar] || held !== null);

  const handle = (axis: TableAxis, style: { top: number; left: number }) => (
    <DropdownMenu
      open={menu === axis}
      onOpenChange={(open) => {
        if (open) openMenu(axis);
        else setMenu(null);
      }}
    >
      <AppTooltip label={t("dragHandleHint")}>
        <DropdownMenuTrigger asChild>
          <button
            ref={axis === "column" ? columnHandle : undefined}
            type="button"
            aria-label={t(AXES[axis].menuKey)}
            data-active={menu === axis}
            // Its own press: a drag moves the line, and only a click opens the
            // menu. Prevented, it also keeps the caret in its cell.
            onPointerDown={(event) => {
              if (event.button !== 0 || !target) return;
              event.preventDefault();
              press.current = { dragged: false, menuWasOpen: menu === axis };
              const track = during("move");
              trackTableDrag(editor, lineOf(axis, target), event.nativeEvent, (dragging) => {
                track(dragging);
                if (!dragging) setPointed(null);
              });
            }}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => {
              const { dragged, menuWasOpen } = press.current;
              press.current.menuWasOpen = false;
              if (dragged) return;
              if (menuWasOpen) setMenu(null);
              else openMenu(axis);
            }}
            className={cn(HANDLE, HANDLE_AXIS[axis], "touch-none", whole(axis) && WHOLE_HANDLE)}
            style={style}
          >
            {whole(axis) ? (
              <HugeiconsIcon
                icon={axis === "row" ? DragDropVerticalIcon : DragDropHorizontalIcon}
                className="size-4 shrink-0 [&_path]:fill-current"
              />
            ) : (
              <span className={cn("rounded-full bg-muted-foreground/40", axis === "row" ? "h-full w-[3px]" : "h-[3px] w-full")} />
            )}
          </button>
        </DropdownMenuTrigger>
      </AppTooltip>
      <DropdownMenuContent
        align="start"
        className="w-56"
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          // It leaves once faded out, when the other handle's menu may
          // already be open: the focus is that one's, or the confirmation's.
          if (!openedMenu.current && !confirming.current) backToText();
        }}
      >
        <LineMenu editor={editor} axis={axis} align={align} run={run} onDelete={() => setDeleting(axis)} />
      </DropdownMenuContent>
    </DropdownMenu>
  );

  /** Adds one line when clicked, as many as wanted when dragged. */
  const addBar = (axis: TableAxis, style: { top: number; left: number; width: number; height: number }) => (
    <AppTooltip label={t(axis === "row" ? "tableAddRowHint" : "tableAddColumnHint")} side={axis === "row" ? "bottom" : "top"}>
      <button
        type="button"
        aria-label={t(axis === "row" ? "tableAddRow" : "tableAddColumn")}
        data-active={gesture === (axis === "row" ? "addRow" : "addColumn")}
        onPointerDown={(event) => {
          if (event.button !== 0 || !target) return;
          event.preventDefault();
          press.current.dragged = false;
          trackSizeDrag(editor, axis, target.tablePos, event.nativeEvent, during(axis === "row" ? "addRow" : "addColumn"));
        }}
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => add(axis)}
        className={cn(ADD_BAR, "data-[active=true]:bg-control-hover data-[active=true]:text-foreground")}
        style={style}
      >
        <HugeiconsIcon icon={Add01Icon} className="size-3.5" />
      </button>
    </AppTooltip>
  );

  /** The text of its first cell, or its number. */
  const lineName = (axis: TableAxis, index: number) => {
    const table = tableAt(editor.state.doc, target?.tablePos ?? -1)?.node;
    const cell = axis === "row" ? table?.maybeChild(index)?.firstChild : table?.firstChild?.maybeChild(index);
    const text = cell?.textContent.trim() ?? "";
    if (!text) return t(AXES[axis].remove.nameKey, { number: index + 1 });
    return text.length > NAME_LENGTH ? `${text.slice(0, NAME_LENGTH).trimEnd()}…` : text;
  };

  const deleted = deleting && selectedLine(editor.state, deleting);

  return (
    <>
      <div
        ref={layerRef}
        className="relative h-0"
        onKeyDown={onLayerKeyDown}
        onBlur={(event) => {
          // The keyboard left the controls without going to one of their menus.
          if (menu || deleting || !held || layerRef.current?.contains(event.relatedTarget)) return;
          if (!gesture) hold(null);
        }}
      >
        {place && target && (
          <>
            {place.edges.map(({ column, left }) => (
              <div
                key={column}
                role="separator"
                aria-orientation="vertical"
                aria-label={tDatabase("resizeColumn", { name: lineName("column", column) })}
                tabIndex={0}
                data-active={gesture === "resize" && resized.current === column}
                onPointerDown={(event) => {
                  if (event.button !== 0) return;
                  event.preventDefault();
                  resized.current = column;
                  trackColumnResize(editor, target.tablePos, column, event.nativeEvent, during("resize"));
                }}
                onMouseDown={(event) => event.preventDefault()}
                onDoubleClick={() => resizeColumn(editor, target.tablePos, column, null)}
                onKeyDown={(event) => {
                  if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
                  event.preventDefault();
                  resizeColumn(editor, target.tablePos, column, event.key === "ArrowRight" ? RESIZE_STEP : -RESIZE_STEP);
                }}
                className={COLUMN_EDGE}
                style={{ top: place.top, left, height: place.height }}
              />
            ))}
            {(place.column !== null || menu === "column") &&
              handle("column", { top: place.top, left: place.column ?? place.left })}
            {handle("row", { top: place.row, left: place.left })}
            {shows("addColumn") &&
              addBar("column", { top: place.top, left: place.addColumn, width: BAR, height: place.height })}
            {shows("addRow") &&
              addBar("row", { top: place.bottom + BAR_GAP, left: place.left, width: place.width, height: BAR })}
            {(gesture === "addRow" || gesture === "addColumn") && (
              <div
                role="status"
                className={cn(
                  "pointer-events-none absolute z-20 rounded-md border border-border bg-popover px-2 py-1 text-xs whitespace-nowrap text-popover-foreground tabular-nums shadow-md",
                  gesture === "addRow" ? "-translate-x-1/2" : "-translate-x-full -translate-y-full"
                )}
                style={gesture === "addRow"
                  ? { top: place.bottom + 2 * BAR_GAP + BAR, left: place.left + place.width / 2 }
                  : { top: place.top - BAR_GAP, left: place.addColumn + BAR }}
              >
                {`${lineCount(doc, { axis: "column", tablePos: target.tablePos })} × ${lineCount(doc, { axis: "row", tablePos: target.tablePos })}`}
              </div>
            )}
          </>
        )}
      </div>
      {/* Outside the layer, whose Escape and blur are not the dialog's. */}
      <ConfirmDeleteDialog
        // The last line takes the whole table with it: that one always asks.
        repeatable={deleted && lineCount(editor.state.doc, deleted) === 1 ? undefined : "tableLine"}
        open={deleting !== null}
        onOpenChange={(open) => {
          if (open) return;
          setDeleting(null);
          backToText();
        }}
        title={deleted ? t("tableDeleteTitle", { name: lineName(deleted.axis, deleted.index) }) : ""}
        description={deleted && t(lineCount(editor.state.doc, deleted) === 1
          ? "tableDeleteLastDescription"
          : AXES[deleted.axis].remove.descriptionKey)}
        confirmLabel={tCommon("delete")}
        cancelLabel={tCommon("cancel")}
        onConfirm={() => {
          // Read again: a collaborator may have moved it since.
          const line = deleting && selectedLine(editor.state, deleting);
          if (line) run(deleteLine(line));
        }}
      />
    </>
  );
}

/** What a row or a column can do. It acts on the line its handle selected,
    wherever a collaborator's edit has moved it since. */
function LineMenu({ editor, axis, align, run, onDelete }: {
  editor: Editor;
  axis: TableAxis;
  align: ColumnAlign | null;
  run: (command: Command) => boolean;
  /** Asks first: the dialog outlives the menu. */
  onDelete: () => void;
}) {
  const t = useTranslations("Pages");
  const words = AXES[axis];
  const line = selectedLine(editor.state, axis);
  const count = line ? lineCount(editor.state.doc, line) : 0;
  const act = (command: (line: TableLine) => Command) => () => {
    const current = selectedLine(editor.state, axis);
    if (current) run(command(current));
  };

  return (
    <>
      {axis === "column" && (
        <>
          <DropdownMenuRadioGroup
            value={align ?? ""}
            onValueChange={(value) => run(alignColumns(value as ColumnAlign))}
          >
            {ALIGNMENTS.map(({ value, icon, labelKey }) => (
              <DropdownMenuRadioItem key={value} value={value}>
                <HugeiconsIcon icon={icon} />
                {t(labelKey)}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
          <DropdownMenuSeparator />
        </>
      )}
      <DropdownMenuItem onSelect={act((current) => insertLine(current))}>
        <HugeiconsIcon icon={words.before.icon} />
        {t(words.before.labelKey)}
      </DropdownMenuItem>
      <DropdownMenuItem onSelect={act((current) => insertLine({ ...current, index: current.index + 1 }))}>
        <HugeiconsIcon icon={words.after.icon} />
        {t(words.after.labelKey)}
      </DropdownMenuItem>
      <DropdownMenuItem
        disabled={!line || line.index === 0}
        onSelect={act((current) => moveLine(current, current.index - 1))}
      >
        <HugeiconsIcon icon={words.back.icon} />
        {t(words.back.labelKey)}
      </DropdownMenuItem>
      <DropdownMenuItem
        disabled={!line || line.index >= count - 1}
        onSelect={act((current) => moveLine(current, current.index + 1))}
      >
        <HugeiconsIcon icon={words.forward.icon} />
        {t(words.forward.labelKey)}
      </DropdownMenuItem>
      <DropdownMenuSeparator />
      <DropdownMenuItem onSelect={act(duplicateLine)}>
        <HugeiconsIcon icon={Copy01Icon} />
        {t("duplicateBlock")}
      </DropdownMenuItem>
      <DropdownMenuItem onSelect={act(clearLine)}>
        <HugeiconsIcon icon={EraserIcon} />
        {t("tableClear")}
      </DropdownMenuItem>
      <DropdownMenuSeparator />
      <DropdownMenuItem variant="destructive" onSelect={onDelete}>
        <HugeiconsIcon icon={words.remove.icon} />
        {t(words.remove.labelKey)}
      </DropdownMenuItem>
    </>
  );
}
