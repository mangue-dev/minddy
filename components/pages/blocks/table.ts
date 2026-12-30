import type { Editor, Extensions, Range } from "@tiptap/core";
import { Table, TableCell, TableHeader, TableRow } from "@tiptap/extension-table";
import { DOMSerializer, type Node as ProseMirrorNode } from "@tiptap/pm/model";
import { Plugin } from "@tiptap/pm/state";
import { tableEditingKey } from "@tiptap/pm/tables";
import { TableIcon } from "@hugeicons/core-free-icons";
import { TableEditing } from "@/components/pages/table-editing";
import { isCollabRemoteTransaction } from "@/lib/page-collaboration-origin";
import { cellWidth, columnWidthsComment } from "@/lib/table-column-widths";
import type {
  MarkdownNode,
  MarkdownState,
  PageBlock,
} from "@/components/pages/blocks/types";

/**
 * The TABLE (MIN-1260): four nodes from `@tiptap/extension-table`, held to what
 * a GitHub Flavored Markdown table can say.
 *
 * Markdown is where a page, a description or a comment is read back from, so
 * the block offers nothing that would be lost there: one header row, one
 * alignment per column, no merged cell, and a cell made of lines of text and
 * images. The width of a column, which Markdown does not have, goes in a
 * comment above the table (lib/table-column-widths.ts). What a paste brings beyond that is rewritten on
 * the way in (table-html.ts), and the keys and the shape every edit keeps are
 * in table-editing.ts.
 *
 * In Markdown a cell is one line: a line break is written `<br>`, which GitHub
 * and the app's own renderer (components/markdown.tsx) both read, and a pipe
 * is written `\|`, in code too.
 */

/** What a cell holds. Paragraph first: it is what an empty cell is filled
    with. */
const CELL_CONTENT = "(paragraph | image)+";

const PageTable = Table.extend({
  addProseMirrorPlugins() {
    return (this.parent?.() ?? []).map((plugin) => {
      if (plugin.spec.key !== tableEditingKey) return plugin;
      const { appendTransaction } = plugin.spec;
      return new Plugin({
        ...plugin.spec,
        // Completing an uneven table after a collaborator's edit would be done
        // by every open editor at once, each adding its own cells (MIN-688).
        // The next local edit of that table completes it.
        appendTransaction(transactions, oldState, state) {
          if (transactions.some(isCollabRemoteTransaction)) return null;
          return appendTransaction?.call(plugin, transactions, oldState, state);
        },
      });
    });
  },

  // The wrapper scrolls a wide table inside its block, never the page.
  renderHTML({ HTMLAttributes }) {
    return ["div", { class: "page-table" }, ["table", HTMLAttributes, ["tbody", 0]]];
  },

  // Same markup, but an attribute the app writes on the wrapper is not an
  // edit: the scrollbar's mark (lib/scrollbar-activity.ts) had the editor draw
  // the table again at each scroll, back at its left edge.
  addNodeView() {
    return ({ node }) => {
      const { dom, contentDOM } = DOMSerializer.renderSpec(document, node.type.spec.toDOM!(node));
      return {
        dom: dom as HTMLElement,
        contentDOM,
        ignoreMutation: (mutation) => mutation.type === "attributes" && mutation.target === dom,
      };
    };
  },
}).configure({ resizable: false, View: null });

/** The column's width, drawn by its cells: app/globals.css holds the default,
    and fixes the layout of a table with no `data-auto-width` in its first row. */
const colwidth = {
  renderHTML: (attrs: Record<string, unknown>) => {
    const width = cellWidth(attrs);
    return width === null ? { "data-auto-width": "" } : { colwidth: String(width), style: `width: ${width}px; min-width: ${width}px` };
  },
};

const PageTableHeader = TableHeader.extend({
  content: CELL_CONTENT,
  addAttributes() {
    const attributes = this.parent?.() ?? {};
    return { ...attributes, colwidth: { ...attributes.colwidth, ...colwidth } };
  },
});
const PageTableCell = TableCell.extend({
  content: CELL_CONTENT,
  addAttributes() {
    const attributes = this.parent?.() ?? {};
    return { ...attributes, colwidth: { ...attributes.colwidth, ...colwidth } };
  },
});

/* ── Markdown: writing ──────────────────────────────────────────────────── */

/** The parts of the serializer's state a table touches beyond the usual. */
interface TableMarkdownState extends MarkdownState {
  out: string;
  closed: unknown;
  /** Read by tiptap-markdown's line break: `<br>` rather than a new line. */
  inTable: boolean;
  /** Read by the paragraph's dollars (components/pages/markdown-writer.ts). */
  following: string;
  /** Offsets in `out` of the marks still to trim (tiptap-markdown). */
  inlines: unknown[];
  render(node: MarkdownNode, parent: MarkdownNode, index: number): void;
}

const DELIMITERS: Record<string, string> = { left: ":---", center: ":---:", right: "---:" };

/** An odd run of backslashes right before a pipe. */
const BACKSLASHED_PIPE = /(?:^|[^\\])(?:\\\\)*\\\|/;

/**
 * Escapes the pipes of a cell's line. GitHub reads backslashes two by two, so
 * a run already before the pipe is made even first: otherwise it would escape
 * our own backslash, and the pipe would cut the cell in two.
 */
function escapePipes(line: string): string {
  return line.replace(/(\\*)\|/g, (_, run: string) => `${run}${run.length % 2 ? "\\" : ""}\\|`);
}

/**
 * The block as a table can write it. Code and LaTeX keep their backslashes as
 * they are, so neither can hold `\|` in a cell: LaTeX says `\Vert`, which is
 * the same sign, and the code becomes ordinary text, which escapes it.
 */
function writableInCell(block: MarkdownNode): MarkdownNode {
  const node = block as unknown as ProseMirrorNode;
  const children: ProseMirrorNode[] = [];
  let changed = false;
  node.forEach((child) => {
    let next = child;
    if (child.isText && BACKSLASHED_PIPE.test(child.text ?? "")) {
      next = child.mark(child.marks.filter((mark) => mark.type.name !== "code"));
    } else if (typeof child.attrs.latex === "string" && BACKSLASHED_PIPE.test(child.attrs.latex)) {
      const latex = child.attrs.latex.replace(/(\\+)\|/g, (match, run: string) =>
        run.length % 2 ? `${run}Vert ` : match);
      next = child.type.create({ ...child.attrs, latex }, null, child.marks);
    }
    changed ||= next !== child;
    children.push(next);
  });
  return changed ? (node.type.create(node.attrs, children, node.marks) as unknown as MarkdownNode) : block;
}

/** The Markdown of one cell, on one line, with its pipes escaped. */
function cellToMarkdown(state: TableMarkdownState, cell: MarkdownNode): string {
  const { out, inlines } = state;
  state.inlines = [];
  const lines: string[] = [];
  // Last line first: a cell is read as one text, so a dollar of one line can
  // open an equation that closes in the next.
  for (let index = cell.childCount - 1; index >= 0; index -= 1) {
    const start = state.out.length;
    state.following = lines.map((line) => `<br>${line}`).join("");
    state.render(writableInCell(cell.child(index)), cell, index);
    // Closing a block asks for a blank line before the next one: not here.
    state.closed = null;
    const line = escapePipes(
      state.out
        .slice(start)
        .replace(/\s*\n\s*/g, " ")
        // A dash or a number opens no list inside a cell.
        .replace(/^\\([-+>#])/, "$1")
        .replace(/^(\d+)\\\. /, "$1. ")
        .trim()
    );
    if (line) lines.unshift(line);
  }
  state.following = "";
  state.out = out;
  state.inlines = inlines;
  return lines.join("<br>");
}

function tableToMarkdown(markdownState: MarkdownState, table: MarkdownNode): void {
  const state = markdownState as TableMarkdownState;
  const rows = Array.from({ length: table.childCount }, (_, index) => table.child(index));
  const width = Math.max(0, ...rows.map((row) => row.childCount));
  if (width === 0) return;
  const writeRow = (cells: string[]) => {
    state.write("|");
    state.write(cells.map((cell) => (cell ? ` ${cell} |` : " |")).join(""));
  };
  // Flushes the blank line due before the table, so a cell never carries it.
  state.write("");
  const widths = columnWidthsComment(Array.from({ length: width }, (_, column) =>
    column < rows[0].childCount ? cellWidth(rows[0].child(column).attrs) : null));
  if (widths) {
    state.write(widths);
    state.write("\n");
  }
  state.inTable = true;
  rows.forEach((row, rowIndex) => {
    // An uneven table (two people editing it at once) is written complete.
    const cells = Array.from({ length: width }, (_, column) =>
      column < row.childCount ? cellToMarkdown(state, row.child(column)) : "");
    if (rowIndex > 0) state.write("\n");
    writeRow(cells);
    if (rowIndex > 0) return;
    state.write("\n");
    writeRow(cells.map((_, column) =>
      DELIMITERS[column < row.childCount ? String(row.child(column).attrs.align) : ""] ?? "---"));
  });
  state.inTable = false;
  state.closeBlock(table);
}

/* ── The block ──────────────────────────────────────────────────────────── */

/** Three columns and three rows, the caret in the first header cell. */
function insertTable(editor: Editor, range: Range): void {
  editor.chain().focus().deleteRange(range).insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run();
}

export const tableBlock: PageBlock = {
  id: "table",
  nodeName: "table",
  extensions: [PageTable, TableRow, PageTableHeader, PageTableCell, TableEditing] as Extensions,
  icon: TableIcon,
  labelKey: "blockTable",
  slash: {
    group: "advanced",
    order: 2.5,
    keywords: ["table", "tableau", "grid", "grille", "columns", "colonnes", "rows", "lignes", "tabelle", "tabla", "tabella", "tabela"],
  },
  // A paragraph has no columns to become.
  turnInto: false,
  insert: insertTable,
  isActive: (editor) => editor.isActive("table"),
  markdown: {
    sample: [
      "| Plan | Seats | Price |",
      "| --- | :---: | ---: |",
      "| Free | 1 | 0 € |",
      "| Pro \\| yearly | 1 to 10 | 12 € |",
      "| Team | | - |",
    ].join("\n"),
    toMarkdown: tableToMarkdown,
  },
};
