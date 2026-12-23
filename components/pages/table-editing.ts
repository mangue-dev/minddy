// How a table is EDITED: its keys, the Markdown typed by hand, what a paste
// becomes inside a cell, and the rules that keep every table writable as
// Markdown. The nodes and their Markdown are in blocks/table.ts.
//
// A cell holds lines of text (and images), because that is all a Markdown
// table can carry. Every gesture that would put another block in a cell
// either turns that block into lines or places it after the table.

import { Extension, InputRule, combineTransactionSteps, getChangedRanges, type Editor } from "@tiptap/core";
import { DOMParser, Fragment, Slice, type Node as PMNode, type ResolvedPos, type Schema } from "@tiptap/pm/model";
import {
  Plugin,
  PluginKey,
  Selection,
  TextSelection,
  type Command,
  type EditorState,
  type Transaction,
} from "@tiptap/pm/state";
import { CellSelection, TableMap, addRow, removeRow, selectedRect } from "@tiptap/pm/tables";
import { Decoration, DecorationSet, type EditorView } from "@tiptap/pm/view";
import { normalizePastedTables, normalizeTables } from "@/components/pages/table-html";
import { isCollabRemoteTransaction } from "@/lib/page-collaboration-origin";

export const TABLE_NODE = "table";

/* ── Where a position is ────────────────────────────────────────────────── */

/** The table around a position, or null. */
export function tableAround($pos: ResolvedPos): { node: PMNode; pos: number; depth: number } | null {
  for (let depth = $pos.depth; depth > 0; depth -= 1) {
    const node = $pos.node(depth);
    if (node.type.name === TABLE_NODE) return { node, pos: $pos.before(depth), depth };
  }
  return null;
}

/** Whether the selection has an end in a table cell. */
export function selectionInTable(state: EditorState): boolean {
  const { $from, $to } = state.selection;
  return tableAround($from) !== null || tableAround($to) !== null;
}

/** Input rules that insert a block, kept as plain text in a cell: there they
    would cut the table in two. */
export function outsideTables(rules: InputRule[] | undefined): InputRule[] {
  return (rules ?? []).map((rule) => new InputRule({
    find: rule.find,
    undoable: rule.undoable,
    handler: (props) =>
      tableAround(props.state.doc.resolve(props.range.from)) ? null : rule.handler(props),
  }));
}

interface CellSpot {
  table: PMNode;
  tablePos: number;
  map: TableMap;
  row: number;
  column: number;
  /** The start of the cell in the document. */
  pos: number;
  node: PMNode;
}

/** The cell the caret (or the head of a cell selection) is in. */
export function currentCell(selection: Selection): CellSpot | null {
  const $pos = selection instanceof CellSelection
    ? selection.$headCell.doc.resolve(selection.$headCell.pos + 1)
    : selection.$from;
  const table = tableAround($pos);
  if (!table || $pos.depth < table.depth + 2) return null;
  const pos = $pos.before(table.depth + 2);
  const map = TableMap.get(table.node);
  const rect = map.findCell(pos - table.pos - 1);
  return {
    table: table.node,
    tablePos: table.pos,
    map,
    row: rect.top,
    column: rect.left,
    pos,
    node: $pos.node(table.depth + 2),
  };
}

export function cellPos(table: PMNode, tablePos: number, row: number, column: number): number {
  return tablePos + 1 + TableMap.get(table).positionAt(row, column, table);
}

export function caretAtEndOfCell(tr: Transaction, pos: number): Transaction {
  const cell = tr.doc.nodeAt(pos);
  if (!cell) return tr;
  return tr.setSelection(Selection.near(tr.doc.resolve(pos + cell.nodeSize - 1), -1)).scrollIntoView();
}

export const isBlank = (cell: PMNode) =>
  cell.childCount === 1 && cell.firstChild?.isTextblock === true && cell.firstChild.content.size === 0;

/* ── Enter, Backspace, arrows ───────────────────────────────────────────── */

/**
 * Enter in a cell goes to the cell below, as in a spreadsheet: a Markdown cell
 * is one line, and Shift+Enter still breaks it. On the last row it adds a row;
 * on a last row left empty it removes that row and leaves the table, the way
 * Enter on an empty item leaves a list.
 */
export const enterInTable: Command = (state, dispatch) => {
  const { selection } = state;
  const cell = currentCell(selection);
  if (!cell) return false;
  if (selection instanceof CellSelection) {
    dispatch?.(caretAtEndOfCell(state.tr, cell.pos));
    return true;
  }
  if (!dispatch) return true;
  const tr = state.tr;
  distributeTypedRow(tr, cell);
  const table = tr.doc.nodeAt(cell.tablePos);
  if (!table) return false;
  const { map, tablePos, row, column } = { ...cell, map: TableMap.get(table) };

  if (row < map.height - 1) {
    dispatch(caretAtEndOfCell(tr, cellPos(table, tablePos, row + 1, column)));
    return true;
  }
  let lastRowBlank = true;
  table.child(row).forEach((node) => { lastRowBlank &&= isBlank(node); });
  if (row > 0 && lastRowBlank) {
    // The delimiter row is not a row: a header alone stays a table.
    if (map.height > 2) removeRow(tr, { map, table, tableStart: tablePos + 1, left: 0, top: row, right: map.width, bottom: row + 1 }, row);
    caretAfterTable(tr, tablePos);
    dispatch(tr.scrollIntoView());
    return true;
  }
  addRow(tr, { map, table, tableStart: tablePos + 1, left: 0, top: row, right: map.width, bottom: row + 1 }, row + 1);
  const grown = tr.doc.nodeAt(tablePos);
  if (grown) caretAtEndOfCell(tr, cellPos(grown, tablePos, row + 1, column));
  dispatch(tr);
  return true;
};

/** The caret on the line after the table, added when there is none. */
function caretAfterTable(tr: Transaction, tablePos: number): void {
  const table = tr.doc.nodeAt(tablePos);
  if (!table) return;
  const end = tablePos + table.nodeSize;
  if (!tr.doc.resolve(end).nodeAfter?.isTextblock) {
    tr.insert(end, tr.doc.type.schema.nodes.paragraph.create());
  }
  tr.setSelection(TextSelection.create(tr.doc, end + 1));
}

/** Leaves the caret where it is at the edge of a cell: the browser would
    otherwise join two cells. */
function atCellEdge(dir: -1 | 1): Command {
  return (state) => {
    const { selection } = state;
    if (!(selection instanceof TextSelection) || !selection.empty) return false;
    const cell = currentCell(selection);
    if (!cell) return false;
    const { $from } = selection;
    const edge = dir < 0
      ? Selection.atStart(cell.node).from
      : Selection.atEnd(cell.node).to;
    return $from.pos === cell.pos + 1 + edge;
  };
}

/** ↓ from the last row of a table that ends its container: the arrow has
    nowhere to go, so it opens a line there. */
const arrowDownOut: Command = (state, dispatch, view) => {
  const { selection } = state;
  if (!(selection instanceof TextSelection) || !selection.empty) return false;
  const cell = currentCell(selection);
  if (!cell || cell.row < cell.map.height - 1) return false;
  const { $from } = selection;
  // Only from the last line of the cell.
  if ($from.after() !== cell.pos + cell.node.nodeSize - 1 || !view?.endOfTextblock("down", state)) return false;
  if (state.doc.resolve(cell.tablePos + cell.table.nodeSize).nodeAfter) return false;
  if (dispatch) {
    const tr = state.tr;
    caretAfterTable(tr, cell.tablePos);
    dispatch(tr.scrollIntoView());
  }
  return true;
};

/* ── A table typed in Markdown ──────────────────────────────────────────── */

// A phone's smart punctuation turns “--” into a dash while it is typed.
const DELIMITER = /^\s*\|?\s*:?[-–—]+:?\s*(?:\|\s*:?[-–—]+:?\s*)*\|?\s*$/;

/** The cells of a line of text split on its pipes, or null when the line is
    not one row. Marks, mentions and equations stay in their cell. */
function splitOnPipes(line: PMNode): PMNode[][] | null {
  const { schema } = line.type;
  const cells: PMNode[][] = [[]];
  let pipes = 0;
  let singleLine = true;
  line.forEach((child) => {
    if (!child.isText) {
      if (child.type.name === "hardBreak") singleLine = false;
      cells[cells.length - 1].push(child);
      return;
    }
    let text = "";
    const flush = () => {
      if (text) cells[cells.length - 1].push(schema.text(text, child.marks));
      text = "";
    };
    const source = child.text ?? "";
    for (let index = 0; index < source.length; index += 1) {
      if (source[index] === "\\" && source[index + 1] === "|") {
        text += "|";
        index += 1;
      } else if (source[index] === "|") {
        flush();
        pipes += 1;
        cells.push([]);
      } else {
        text += source[index];
      }
    }
    flush();
  });
  if (!singleLine || pipes === 0) return null;
  const trimmed = cells.map((cell) => trimInline(schema, cell));
  // The pipes that open and close a row are not cells.
  if (trimmed.length > 1 && trimmed[0].length === 0 && /^\s*\|/.test(line.textContent)) trimmed.shift();
  if (trimmed.length > 1 && trimmed[trimmed.length - 1].length === 0) trimmed.pop();
  return trimmed;
}

function trimInline(schema: Schema, nodes: PMNode[]): PMNode[] {
  const out = [...nodes];
  const retext = (node: PMNode, text: string) => (text ? [schema.text(text, node.marks)] : []);
  while (out[0]?.isText && /^\s/.test(out[0].text ?? "")) {
    out.splice(0, 1, ...retext(out[0], (out[0].text ?? "").trimStart()));
  }
  for (let last = out[out.length - 1]; last?.isText && /\s$/.test(last.text ?? ""); last = out[out.length - 1]) {
    out.splice(out.length - 1, 1, ...retext(last, (last.text ?? "").trimEnd()));
  }
  return out;
}

/**
 * Enter after a delimiter row (`| --- | --- |`) under a header row turns the
 * two lines into a table, with the caret in its first empty row.
 */
export const enterAfterDelimiter: Command = (state, dispatch) => {
  const { selection, schema } = state;
  if (!(selection instanceof TextSelection) || !selection.empty) return false;
  const { $from } = selection;
  const { table, tableRow, tableHeader, tableCell, paragraph } = schema.nodes;
  if (!table || $from.depth === 0 || $from.parent.type !== paragraph) return false;
  if ($from.parentOffset !== $from.parent.content.size) return false;
  const text = $from.parent.textContent;
  if (!text.includes("|") || !DELIMITER.test(text) || tableAround($from)) return false;
  const depth = $from.depth - 1;
  const index = $from.index(depth);
  const parent = $from.node(depth);
  const previous = index > 0 ? parent.child(index - 1) : null;
  if (previous?.type !== paragraph) return false;
  const headers = splitOnPipes(previous);
  const delimiters = splitOnPipes($from.parent)?.map((cell) => cell.map((node) => node.text ?? "").join(""));
  if (!headers || !delimiters || headers.length !== delimiters.length) return false;
  if (!parent.canReplaceWith(index - 1, index + 1, table)) return false;
  if (dispatch) {
    const aligns = delimiters.map((mark) => {
      const left = mark.startsWith(":");
      const right = mark.endsWith(":");
      return left && right ? "center" : right ? "right" : left ? "left" : null;
    });
    const node = table.create(null, [
      tableRow.create(null, headers.map((content, column) =>
        tableHeader.create({ align: aligns[column] }, paragraph.create(null, content)))),
      tableRow.create(null, aligns.map((align) => tableCell.create({ align }, paragraph.create()))),
    ]);
    const from = $from.before() - previous.nodeSize;
    const tr = state.tr.replaceWith(from, $from.after(), node);
    dispatch(caretAtEndOfCell(tr, cellPos(node, from, 1, 0)));
  }
  return true;
};

/** `| 1 | 2 |` typed in a cell whose row is empty after it, as the next line
    of a table written by hand: each value goes to its own cell. */
function distributeTypedRow(tr: Transaction, cell: CellSpot): void {
  const line = cell.node.childCount === 1 ? cell.node.firstChild : null;
  if (!line?.isTextblock || !/^\s*\|.*\|\s*$/.test(line.textContent)) return;
  const values = splitOnPipes(line);
  if (!values || values.length < 2 || cell.column + values.length > cell.map.width) return;
  const targets = values.map((_, offset) => cellPos(cell.table, cell.tablePos, cell.row, cell.column + offset));
  if (targets.slice(1).some((pos) => {
    const node = tr.doc.nodeAt(pos);
    return !node || !isBlank(node);
  })) return;
  const { paragraph } = tr.doc.type.schema.nodes;
  // From the last cell to the first, so no position moves under the next.
  for (let offset = values.length - 1; offset >= 0; offset -= 1) {
    const node = tr.doc.nodeAt(targets[offset]);
    if (!node) continue;
    tr.replaceWith(targets[offset] + 1, targets[offset] + node.nodeSize - 1, paragraph.create(null, values[offset]));
  }
}

/* ── What enters a cell ─────────────────────────────────────────────────── */

/** Nothing but a table, or a part of one: prosemirror-tables pastes it cell
    by cell, growing the table when needed. */
function isTableOnly(fragment: Fragment): boolean {
  return fragment.childCount > 0 && Array.from({ length: fragment.childCount }, (_, index) => fragment.child(index))
    .every((node) => Boolean(node.type.spec.tableRole));
}

/** The lines a cell can hold for these blocks, without losing their text. */
function cellLines(schema: Schema, fragment: Fragment): PMNode[] {
  const { paragraph, inlineMath, image } = schema.nodes;
  const { link } = schema.marks;
  const lines: PMNode[] = [];
  const visit = (node: PMNode, prefix: string) => {
    const prefixed = (content: Fragment | PMNode[]) => {
      const nodes = content instanceof Fragment ? content : Fragment.from(content);
      return paragraph.create(null, prefix ? Fragment.from(schema.text(prefix)).append(nodes) : nodes);
    };
    if (node.isInline) {
      lines.push(prefixed([node]));
    } else if (node.type === image) {
      lines.push(node);
    } else if (node.type.spec.code) {
      for (const text of node.textContent.split("\n")) {
        const code = schema.marks.code?.create();
        if (text.trim()) lines.push(prefixed([schema.text(text, code ? [code] : [])]));
      }
    } else if (node.isTextblock) {
      lines.push(prefixed(node.content));
    } else if (node.type.name === "blockMath") {
      if (inlineMath && node.attrs.latex) lines.push(prefixed([inlineMath.create({ latex: node.attrs.latex })]));
    } else if (node.type.name === "pageFile" || node.type.name === "pageVideo") {
      const { src, name } = node.attrs;
      if (src) lines.push(prefixed([schema.text(name || src, link ? [link.create({ href: src })] : [])]));
    } else if (node.type.spec.tableRole === "row") {
      let content = Fragment.empty;
      const images: PMNode[] = [];
      node.forEach((cell, _offset, index) => {
        if (index > 0) content = content.addToEnd(schema.text(" / "));
        cell.forEach((block) => {
          if (block.isTextblock) content = content.append(block.content);
          else images.push(block);
        });
      });
      lines.push(prefixed(content), ...images);
    } else if (node.type.name === "subpage") {
      const { mention } = schema.nodes;
      if (mention && node.attrs.pageId) {
        lines.push(prefixed([mention.create({ mentionType: "page", mentionId: node.attrs.pageId, mentionLabel: "" })]));
      }
    } else {
      const ordered = node.type.name === "orderedList";
      const listed = ordered || node.type.name === "bulletList" || node.type.name === "taskList";
      node.forEach((child, _offset, index) => {
        const marker = ordered ? `${(Number(node.attrs.start) || 1) + index}. ` : "- ";
        // The marker goes on the first line of an item only.
        visit(child, listed ? marker : index === 0 ? prefix : "");
      });
    }
  };
  fragment.forEach((node) => visit(node, ""));
  return lines;
}

/** A slice made to fit a cell; the same slice when it already does. */
export function sliceForCell(schema: Schema, slice: Slice): Slice {
  const { content } = slice;
  if (content.size === 0 || isTableOnly(content)) return slice;
  let fits = true;
  content.forEach((node) => {
    if (!node.isInline && node.type.name !== "paragraph" && node.type.name !== "image") fits = false;
  });
  if (fits) return slice;
  const lines = cellLines(schema, content);
  const open = (node: PMNode | undefined) => (node?.isTextblock ? 1 : 0);
  return new Slice(Fragment.from(lines), open(lines[0]), open(lines[lines.length - 1]));
}

/** Markdown written at `pos`, in a cell, as lines of that cell. */
export function insertMarkdownInCell(editor: Editor, pos: number, markdown: string): boolean {
  const { parser } = (editor.storage as unknown as {
    markdown: { parser: { parse(content: string): string } };
  }).markdown;
  const { body } = new window.DOMParser().parseFromString(parser.parse(markdown), "text/html");
  const lines = cellLines(editor.schema, DOMParser.fromSchema(editor.schema).parse(body).content);
  if (lines.length === 0) return false;
  const open = (node: PMNode) => (node.isTextblock ? 1 : 0);
  // A word dictated right after another one is a new word.
  const { parent, parentOffset } = editor.state.doc.resolve(pos);
  const before = parent.isTextblock ? parent.textBetween(0, parentOffset, " ", " ") : "";
  const first = lines[0];
  if (before && !/\s$/.test(before) && first.isTextblock) {
    lines[0] = first.copy(Fragment.from(editor.schema.text(" ")).append(first.content));
  }
  const { tr } = editor.state;
  const slice = new Slice(Fragment.from(lines), open(lines[0]), open(lines[lines.length - 1]));
  tr.setSelection(TextSelection.near(tr.doc.resolve(pos))).replaceSelection(slice);
  editor.view.dispatch(tr.scrollIntoView());
  return editor.commands.focus();
}

/**
 * Before a block is inserted at the caret: outside a table, nothing. In a
 * cell, a new line after the table takes the caret, and the block goes there.
 * Returns whether the caret moved.
 */
export function leaveTable(editor: Editor): boolean {
  const table = tableAround(editor.state.selection.$from);
  if (!table) return false;
  const { tr } = editor.state;
  const end = table.pos + table.node.nodeSize;
  tr.insert(end, editor.schema.nodes.paragraph.create());
  editor.view.dispatch(tr.setSelection(TextSelection.create(tr.doc, end + 1)).scrollIntoView());
  return true;
}

/* ── Alignment ──────────────────────────────────────────────────────────── */

export type ColumnAlign = "left" | "center" | "right";

/** The alignment of the selected columns, or null when they differ. */
export function columnAlign(state: EditorState): ColumnAlign | null {
  const { map, table, left, right } = selectedRect(state);
  const aligns = new Set(Array.from({ length: right - left }, (_, offset) =>
    table.nodeAt(map.map[left + offset])?.attrs.align ?? "left"));
  return aligns.size === 1 ? ([...aligns][0] as ColumnAlign) : null;
}

/** Aligns the selected columns. Written on their headers: the cells below
    follow (tableShapeFixes). Left is the default, and Markdown writes none. */
export function alignColumns(align: ColumnAlign): Command {
  return (state, dispatch) => {
    if (!selectionInTable(state)) return false;
    const { map, tableStart, left, right } = selectedRect(state);
    const { tr } = state;
    for (let column = left; column < right; column += 1) {
      tr.setNodeAttribute(tableStart + map.map[column], "align", align === "left" ? null : align);
    }
    dispatch?.(tr);
    return true;
  };
}

/* ── Column widths ──────────────────────────────────────────────────────── */

/** The widths shown while a column's edge is dragged (table-drag.ts). They are
    in the editor's state only: the document, its history and its other
    editors get one change, on release. */
interface WidthPreview {
  tablePos: number;
  widths: number[];
}

export const tableShapeKey = new PluginKey<WidthPreview | null>("tableShape");

function previewDecorations(doc: PMNode, { tablePos, widths }: WidthPreview): Decoration[] {
  const table = doc.nodeAt(tablePos);
  const header = table?.type.name === TABLE_NODE ? table.firstChild : null;
  if (!table || !header) return [];
  // A variable, read by app/globals.css: ProseMirror removes the properties of
  // a decoration's style when it goes, the cell's own width among them.
  const decorations = [Decoration.node(tablePos, tablePos + table.nodeSize, { class: "is-sized" })];
  let pos = tablePos + 2;
  header.forEach((cell, _offset, column) => {
    const width = widths[column];
    if (width) decorations.push(Decoration.node(pos, pos + cell.nodeSize, { style: `--column-width: ${width}px` }));
    pos += cell.nodeSize;
  });
  return decorations;
}

/* ── The shape every table keeps ────────────────────────────────────────── */

/**
 * The first row is the header, the others are not, and a column has one
 * alignment: what a Markdown table says. Moving a row to the top, deleting the
 * header or pasting over it would break it, so it is restored after each
 * local edit.
 */
export function tableShapeFixes(state: EditorState, tables: ReadonlyMap<number, PMNode>): Transaction | null {
  const { tableHeader, tableCell } = state.schema.nodes;
  let tr: Transaction | null = null;
  for (const [pos, table] of tables) {
    const map = TableMap.get(table);
    // An uneven table is first completed by prosemirror-tables.
    if (map.problems || map.width === 0) continue;
    for (let row = 0; row < map.height; row += 1) {
      for (let column = 0; column < map.width; column += 1) {
        const at = map.map[row * map.width + column];
        const cell = table.nodeAt(at);
        if (!cell || cell.attrs.colspan > 1 || cell.attrs.rowspan > 1) continue;
        const type = row === 0 ? tableHeader : tableCell;
        const align = table.nodeAt(map.map[column])?.attrs.align ?? null;
        if (cell.type === type && cell.attrs.align === align) continue;
        tr ??= state.tr;
        // Same size before and after: later positions stay right.
        tr.setNodeMarkup(pos + 1 + at, type, { ...cell.attrs, align }, cell.marks);
      }
    }
  }
  return tr;
}

function changedTables(oldState: EditorState, state: EditorState, transactions: readonly Transaction[]): Map<number, PMNode> {
  const tables = new Map<number, PMNode>();
  const size = state.doc.content.size;
  for (const { newRange } of getChangedRanges(combineTransactionSteps(oldState.doc, [...transactions]))) {
    const from = Math.max(0, Math.min(newRange.from, size));
    const to = Math.max(from, Math.min(newRange.to, size));
    // One past an empty range: a deletion still has the table around it.
    state.doc.nodesBetween(Math.max(0, from - 1), Math.min(size, to + 1), (node, pos) => {
      if (node.type.name === TABLE_NODE) tables.set(pos, node);
      return !node.isTextblock;
    });
  }
  return tables;
}

/* ── The extensions ─────────────────────────────────────────────────────── */

/** Keys and plugins of a table, mounted with its nodes (blocks/table.ts). */
export const TableEditing = Extension.create({
  name: "tableEditing",

  addKeyboardShortcuts() {
    const run = (command: Command) => () => {
      const view = this.editor.view as EditorView;
      return command(view.state, view.dispatch, view);
    };
    const first = (...commands: Command[]): Command => (state, dispatch, view) =>
      commands.some((command) => command(state, dispatch, view));
    return {
      Enter: run(first(enterInTable, enterAfterDelimiter)),
      Backspace: run(atCellEdge(-1)),
      "Mod-Backspace": run(atCellEdge(-1)),
      Delete: run(atCellEdge(1)),
      "Mod-Delete": run(atCellEdge(1)),
      ArrowDown: run(arrowDownOut),
    };
  },

  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: tableShapeKey,
        state: {
          init: () => null,
          apply: (tr, preview: WidthPreview | null) => {
            const next = tr.getMeta(tableShapeKey) as WidthPreview | null | undefined;
            if (next !== undefined) return next;
            return preview && tr.docChanged ? { ...preview, tablePos: tr.mapping.map(preview.tablePos) } : preview;
          },
        },
        props: {
          decorations: (state) => {
            const { doc, selection } = state;
            const cell = selection instanceof TextSelection ? currentCell(selection) : null;
            const preview = tableShapeKey.getState(state);
            if (!cell && !preview) return null;
            return DecorationSet.create(doc, [
              // The cell being typed in, outlined by app/globals.css.
              ...(cell ? [Decoration.node(cell.pos, cell.pos + cell.node.nodeSize, { class: "is-active-cell" })] : []),
              ...(preview ? previewDecorations(doc, preview) : []),
            ]);
          },
          transformPastedHTML: normalizePastedTables,
          transformPasted: (slice, view) =>
            selectionInTable(view.state) ? sliceForCell(view.state.schema, slice) : slice,
        },
        appendTransaction: (transactions, oldState, state) => {
          if (!transactions.some((tr) => tr.docChanged)) return null;
          // A collaborator's edit is theirs to repair: two editors repairing
          // the same table would both add what is missing (MIN-688).
          if (transactions.some(isCollabRemoteTransaction)) return null;
          const tables = changedTables(oldState, state, transactions);
          return tables.size > 0 ? tableShapeFixes(state, tables) : null;
        },
      }),
    ];
  },

  addStorage() {
    return {
      markdown: {
        parse: {
          updateDOM: (element: HTMLElement) => normalizeTables(element),
        },
      },
    };
  },
});
