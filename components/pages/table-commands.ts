// What the handles and the bars of a table do to its rows and columns
// (components/editor/table-controls.tsx). Each command names its table and its row
// or column rather than reading the caret, which can be in another cell than
// the one under the pointer. The header and the alignments follow by
// themselves (tableShapeFixes in table-editing.ts).

import { Fragment, type Node as PMNode } from "@tiptap/pm/model";
import type { Command, EditorState, Transaction } from "@tiptap/pm/state";
import {
  CellSelection,
  TableMap,
  addRow,
  removeColumn,
  removeRow,
  selectedRect,
} from "@tiptap/pm/tables";
import { closeHistory } from "@tiptap/pm/history";
import { TABLE_NODE, caretAtEndOfCell, cellPos, isBlank } from "@/components/pages/table-editing";
import { DEFAULT_COLUMN_WIDTH, cellWidth, clampColumnWidth } from "@/lib/table-column-widths";

export type TableAxis = "row" | "column";

/** A row or a column of a table. */
export interface TableLine {
  axis: TableAxis;
  tablePos: number;
  index: number;
}

export function tableAt(doc: PMNode, tablePos: number): { node: PMNode; map: TableMap } | null {
  if (tablePos < 0 || tablePos >= doc.content.size) return null;
  const node = doc.nodeAt(tablePos);
  return node?.type.name === TABLE_NODE ? { node, map: TableMap.get(node) } : null;
}

/** How many rows, or columns, a table has. */
export function lineCount(doc: PMNode, { axis, tablePos }: Omit<TableLine, "index">): number {
  const table = tableAt(doc, tablePos);
  return table ? (axis === "row" ? table.map.height : table.map.width) : 0;
}

const exists = (doc: PMNode, line: TableLine) => line.index >= 0 && line.index < lineCount(doc, line);

function selectIn(tr: Transaction, { axis, tablePos, index }: TableLine): Transaction {
  const table = tableAt(tr.doc, tablePos);
  if (!table) return tr;
  const { node, map } = table;
  const [first, last] = axis === "row"
    ? [cellPos(node, tablePos, index, 0), cellPos(node, tablePos, index, map.width - 1)]
    : [cellPos(node, tablePos, 0, index), cellPos(node, tablePos, map.height - 1, index)];
  return tr.setSelection(CellSelection.create(tr.doc, first, last));
}

/** Selects every cell of the row or column. */
export function selectLine(line: TableLine): Command {
  return (state, dispatch) => {
    if (!exists(state.doc, line)) return false;
    dispatch?.(selectIn(state.tr, line));
    return true;
  };
}

/** The row or column selected by `selectLine`, where it is now: a
    collaborator's edit may have moved it since. */
export function selectedLine(state: EditorState, axis: TableAxis): TableLine | null {
  if (!(state.selection instanceof CellSelection)) return null;
  const { tableStart, top, left } = selectedRect(state);
  return { axis, tablePos: tableStart - 1, index: axis === "row" ? top : left };
}

/** The width of every column, null where it takes the default. */
export function columnWidths(table: PMNode): (number | null)[] {
  const header = table.firstChild;
  return Array.from({ length: header?.childCount ?? 0 }, (_, column) => cellWidth(header!.child(column).attrs));
}

function writeWidth(tr: Transaction, tablePos: number, column: number, width: number | null): void {
  const table = tableAt(tr.doc, tablePos);
  if (!table) return;
  for (let row = 0; row < table.map.height; row += 1) {
    const pos = cellPos(table.node, tablePos, row, column);
    const cell = tr.doc.nodeAt(pos);
    // On every cell of the column, which the row moved to the top may be.
    if (cell && cellWidth(cell.attrs) !== width) tr.setNodeAttribute(pos, "colwidth", width === null ? null : [width]);
  }
}

/** Gives every column its width, null for the default. */
export function setColumnWidths(tablePos: number, widths: readonly (number | null)[]): Command {
  return (state, dispatch) => {
    const table = tableAt(state.doc, tablePos);
    if (!table || widths.length !== table.map.width) return false;
    if (!dispatch) return true;
    const { tr } = state;
    widths.forEach((width, column) =>
      writeWidth(tr, tablePos, column, width === null ? null : clampColumnWidth(width)));
    if (tr.docChanged) dispatch(tr);
    return true;
  };
}

function addLine(tr: Transaction, { axis, tablePos, index }: TableLine): void {
  const table = tableAt(tr.doc, tablePos);
  if (!table) return;
  const { node, map } = table;
  const rect = { map, table: node, tableStart: tablePos + 1, left: 0, top: 0, right: map.width, bottom: map.height };
  if (axis === "row") {
    addRow(tr, rect, index);
    return;
  }
  const sized = columnWidths(node).every((width) => width !== null);
  // Not `addColumn`: it maps its positions through the whole transaction, so a
  // second column added in the same one lands elsewhere.
  for (let row = map.height - 1; row >= 0; row -= 1) {
    const cell = node.child(row).firstChild?.type.createAndFill();
    if (cell) tr.insert(tablePos + 1 + map.positionAt(row, index, node), cell);
  }
  // Where every column has its width, one without would take the whole rest
  // of the text's width.
  if (sized) writeWidth(tr, tablePos, index, DEFAULT_COLUMN_WIDTH);
}

/** How many rows or columns at the end of the table are empty. */
function blankLinesAtEnd(table: PMNode, map: TableMap, axis: TableAxis): number {
  const [lines, across] = axis === "row" ? [map.height, map.width] : [map.width, map.height];
  let blank = 0;
  for (let line = lines - 1; line >= 0; line -= 1) {
    for (let at = 0; at < across; at += 1) {
      const cell = axis === "row" ? table.maybeChild(line)?.maybeChild(at) : table.maybeChild(at)?.maybeChild(line);
      if (cell && !isBlank(cell)) return blank;
    }
    blank += 1;
  }
  return blank;
}

/**
 * Brings the table to `count` rows or columns, at its end. Only empty ones are
 * removed, and one always stays. `joined`, the change belongs to the previous
 * one: a drag that adds five rows is undone at once.
 */
export function setLineCount({ axis, tablePos }: Omit<TableLine, "index">, count: number, joined: boolean): Command {
  return (state, dispatch) => {
    const table = tableAt(state.doc, tablePos);
    if (!table) return false;
    const current = axis === "row" ? table.map.height : table.map.width;
    const least = Math.max(1, current - blankLinesAtEnd(table.node, table.map, axis));
    const target = Math.max(least, count);
    if (target === current) return false;
    if (!dispatch) return true;
    const tr = joined ? state.tr.setMeta("appendedTransaction", state.tr) : closeHistory(state.tr);
    for (let index = current; index < target; index += 1) addLine(tr, { axis, tablePos, index });
    for (let index = current - 1; index >= target; index -= 1) {
      const now = tableAt(tr.doc, tablePos);
      if (!now) break;
      const { node, map } = now;
      const rect = { map, table: node, tableStart: tablePos + 1, left: 0, top: 0, right: map.width, bottom: map.height };
      if (axis === "row") removeRow(tr, rect, index);
      else removeColumn(tr, rect, index);
    }
    dispatch(tr);
    return true;
  };
}

/** Adds an empty row or column at `index`, the caret in its first cell. */
export function insertLine({ axis, tablePos, index }: TableLine): Command {
  return (state, dispatch) => {
    const table = tableAt(state.doc, tablePos);
    if (!table || index < 0 || index > lineCount(state.doc, { axis, tablePos })) return false;
    if (!dispatch) return true;
    const { tr } = state;
    addLine(tr, { axis, tablePos, index });
    const grown = tr.doc.nodeAt(tablePos);
    if (grown) caretAtEndOfCell(tr, cellPos(grown, tablePos, axis === "row" ? index : 0, axis === "row" ? 0 : index));
    dispatch(tr);
    return true;
  };
}

/** Rewrites the cells of every row, the last one first so that no position
    moves under the next. */
function eachRow(
  tr: Transaction,
  tablePos: number,
  table: PMNode,
  edit: (row: PMNode, start: number) => void
): void {
  let end = tablePos + table.nodeSize - 1;
  for (let index = table.childCount - 1; index >= 0; index -= 1) {
    const row = table.child(index);
    end -= row.nodeSize;
    edit(row, end);
  }
}

/** The position of the child `index` of `node`, whose content starts at `start`. */
function childPos(node: PMNode, start: number, index: number): number {
  let pos = start;
  for (let at = 0; at < index; at += 1) pos += node.child(at).nodeSize;
  return pos;
}

/** Moves the child `from` of `parent` so that it becomes its child `to`. */
function moveChild(tr: Transaction, parent: PMNode, start: number, from: number, to: number): void {
  if (Math.max(from, to) >= parent.childCount) return;
  const child = parent.child(from);
  const at = childPos(parent, start, from);
  const target = childPos(parent, start, to > from ? to + 1 : to);
  // Inserted first: a table never goes through a state without its row.
  tr.insert(target, child);
  const old = target <= at ? at + child.nodeSize : at;
  tr.delete(old, old + child.nodeSize);
}

/** Moves a row or column so that it becomes the one at `to`, and selects it. */
export function moveLine(line: TableLine, to: number): Command {
  return (state, dispatch) => {
    const { axis, tablePos, index } = line;
    const table = tableAt(state.doc, tablePos);
    if (!table || to === index || !exists(state.doc, line) || !exists(state.doc, { ...line, index: to })) return false;
    if (!dispatch) return true;
    const { tr } = state;
    if (axis === "row") moveChild(tr, table.node, tablePos + 1, index, to);
    else eachRow(tr, tablePos, table.node, (row, start) => moveChild(tr, row, start + 1, index, to));
    dispatch(selectIn(tr, { ...line, index: to }));
    return true;
  };
}

/** A copy of the row or column right after it, selected. */
export function duplicateLine(line: TableLine): Command {
  return (state, dispatch) => {
    const { axis, tablePos, index } = line;
    const table = tableAt(state.doc, tablePos);
    if (!table || !exists(state.doc, line)) return false;
    if (!dispatch) return true;
    const { tr } = state;
    const copyChild = (parent: PMNode, start: number) => {
      if (index < parent.childCount) tr.insert(childPos(parent, start, index + 1), parent.child(index));
    };
    if (axis === "row") copyChild(table.node, tablePos + 1);
    else eachRow(tr, tablePos, table.node, (row, start) => copyChild(row, start + 1));
    dispatch(selectIn(tr, { ...line, index: index + 1 }));
    return true;
  };
}

/** Empties the cells of the row or column, which stays selected. */
export function clearLine(line: TableLine): Command {
  return (state, dispatch) => {
    const table = tableAt(state.doc, line.tablePos);
    if (!table || !exists(state.doc, line)) return false;
    if (!dispatch) return true;
    const { tr } = state;
    const empty = Fragment.from(state.schema.nodes.paragraph.create());
    const count = line.axis === "row" ? table.map.width : table.map.height;
    for (let at = count - 1; at >= 0; at -= 1) {
      const pos = line.axis === "row"
        ? cellPos(table.node, line.tablePos, line.index, at)
        : cellPos(table.node, line.tablePos, at, line.index);
      const cell = state.doc.nodeAt(pos);
      if (cell && !cell.content.eq(empty)) tr.replaceWith(pos + 1, pos + cell.nodeSize - 1, empty);
    }
    dispatch(selectIn(tr, line));
    return true;
  };
}

/** Deletes the row or column. The last one takes the table with it. */
export function deleteLine(line: TableLine): Command {
  return (state, dispatch) => {
    const { axis, tablePos, index } = line;
    const table = tableAt(state.doc, tablePos);
    if (!table || !exists(state.doc, line)) return false;
    if (!dispatch) return true;
    const { tr } = state;
    const { node, map } = table;
    const count = lineCount(state.doc, line);
    if (count === 1) {
      tr.delete(tablePos, tablePos + node.nodeSize);
      dispatch(tr);
      return true;
    }
    const rect = { map, table: node, tableStart: tablePos + 1, left: 0, top: 0, right: map.width, bottom: map.height };
    if (axis === "row") removeRow(tr, rect, index);
    else removeColumn(tr, rect, index);
    const left = tr.doc.nodeAt(tablePos);
    const next = Math.min(index, count - 2);
    if (left) caretAtEndOfCell(tr, cellPos(left, tablePos, axis === "row" ? next : 0, axis === "row" ? 0 : next));
    dispatch(tr);
    return true;
  };
}
