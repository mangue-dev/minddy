// The HTML of a table, brought to what the table block can hold.
//
// A Markdown table is a plain grid: one header row, no merged cell, and only
// a line of text in each cell. HTML tables (a page, a spreadsheet, another
// editor) hold more. Read as they are, ProseMirror's parser would push a list
// or a heading out of its cell and glue the rest, so the parts that do not fit
// are rewritten here first, keeping every word:
//
// - a merged cell becomes its cell followed by empty ones;
// - paragraphs, lists, code and nested tables become lines of the cell;
// - a caption becomes a paragraph above the table;
// - the first row is the header, and gives each column its alignment and its
//   width. The widths another app's table states are left out: a spreadsheet
//   writes one for every column, most of them its default.

import { clampColumnWidth, parseColumnWidths } from "@/lib/table-column-widths";

const BLOCK_TAGS = new Set([
  "address", "article", "aside", "blockquote", "center", "dd", "details", "div", "dl", "dt",
  "figcaption", "figure", "footer", "form", "h1", "h2", "h3", "h4", "h5", "h6", "header", "hr",
  "li", "main", "nav", "ol", "p", "pre", "section", "summary", "table", "ul",
]);
const BLOCK_SELECTOR = [...BLOCK_TAGS].join(",");

/** How far one merged cell is spread, whatever its attribute claims. */
const MAX_SPAN = 50;

const ALIGNMENTS = new Set(["left", "center", "right"]);

/** Rewrites every table under `root`, in place. */
export function normalizeTables(root: HTMLElement): void {
  for (const table of Array.from(root.querySelectorAll("table"))) {
    // A nested table was flattened with the cell that held it.
    if (!root.contains(table) || table.parentElement?.closest("table")) continue;
    normalizeTable(table);
  }
}

/** The same for clipboard HTML. Untouched without a table. */
export function normalizePastedTables(html: string): string {
  if (!/<table[\s>]/i.test(html)) return html;
  const { body } = new window.DOMParser().parseFromString(html, "text/html");
  normalizeTables(body);
  return body.innerHTML;
}

function normalizeTable(table: HTMLTableElement): void {
  const doc = table.ownerDocument;
  const widths = takeColumnWidths(table);
  for (const group of Array.from(table.querySelectorAll("colgroup"))) group.remove();
  const { caption } = table;
  if (caption) {
    const paragraph = doc.createElement("p");
    paragraph.append(...cellLines(caption));
    caption.remove();
    if (paragraph.textContent?.trim()) table.before(paragraph);
  }
  const rows = Array.from(table.rows).filter((row) => row.cells.length > 0);
  if (rows.length === 0) {
    table.replaceWith(...Array.from(table.childNodes));
    return;
  }
  for (const row of rows) {
    for (const cell of Array.from(row.cells)) {
      if (cell.querySelector(BLOCK_SELECTOR)) cell.replaceChildren(...cellLines(cell));
    }
  }
  spreadMergedCells(rows);
  // A copy from a ProseMirror editor can be a few cells of a table: their row
  // is not the header, and the editor sets the type of each cell it receives.
  if (table.closest("[data-pm-slice]") || table.querySelector("[data-pm-slice]")) return;
  rows.forEach((row, index) => {
    for (const cell of Array.from(row.cells)) retag(cell, index === 0 ? "th" : "td");
  });
  alignColumns(rows);
  sizeColumns(rows, widths);
}

/** The widths in the comment right above a table, which is removed. */
function takeColumnWidths(table: HTMLTableElement): (number | null)[] | null {
  let previous = table.previousSibling;
  while (previous?.nodeType === 3 && !previous.textContent?.trim()) previous = previous.previousSibling;
  const widths = previous?.nodeType === 8 ? parseColumnWidths(previous.textContent ?? "") : null;
  if (widths) previous?.remove();
  return widths;
}

/** One width per column: the comment's, or the header's own when the table
    was copied from an editor of the app. */
function sizeColumns(rows: HTMLTableRowElement[], widths: (number | null)[] | null): void {
  const header = Array.from(rows[0].cells, (cell) => {
    const width = Number(cell.getAttribute("colwidth"));
    return width > 0 && Number.isFinite(width) ? clampColumnWidth(width) : null;
  });
  for (const row of rows) {
    Array.from(row.cells).forEach((cell, column) => {
      const width = (widths ?? header)[column] ?? null;
      if (width === null) cell.removeAttribute("colwidth");
      else cell.setAttribute("colwidth", String(width));
    });
  }
}

function spreadMergedCells(rows: HTMLTableRowElement[]): void {
  if (!rows.some((row) => Array.from(row.cells).some((cell) => cell.colSpan > 1 || cell.rowSpan !== 1))) return;
  /** Columns that a cell above still covers, per row. */
  const covered = rows.map(() => new Set<number>());
  rows.forEach((row, rowIndex) => {
    let column = 0;
    const cells: HTMLTableCellElement[] = [];
    const empty = () => row.ownerDocument.createElement("td");
    const skipCovered = () => {
      while (covered[rowIndex].has(column)) {
        cells.push(empty());
        column += 1;
      }
    };
    for (const cell of Array.from(row.cells)) {
      skipCovered();
      const width = Math.min(Math.max(cell.colSpan, 1), MAX_SPAN);
      // `rowspan="0"` runs to the end of the table.
      const height = Math.min(cell.rowSpan || rows.length, rows.length - rowIndex);
      cell.removeAttribute("colspan");
      cell.removeAttribute("rowspan");
      cells.push(cell);
      for (let extra = 1; extra < width; extra += 1) cells.push(empty());
      for (let below = 1; below < height; below += 1) {
        for (let extra = 0; extra < width; extra += 1) covered[rowIndex + below].add(column + extra);
      }
      column += width;
    }
    skipCovered();
    row.replaceChildren(...cells);
  });
}

/** What the schema reads on a cell. Not every attribute: the HTML parser takes
    names (`@click`) that `setAttribute` refuses. */
const CELL_ATTRIBUTES = ["style", "align", "colspan", "rowspan", "colwidth"];

function retag(cell: HTMLTableCellElement, tag: "th" | "td"): void {
  if (cell.tagName.toLowerCase() === tag) return;
  const next = cell.ownerDocument.createElement(tag);
  for (const name of CELL_ATTRIBUTES) {
    const value = cell.getAttribute(name);
    if (value !== null) next.setAttribute(name, value);
  }
  next.append(...Array.from(cell.childNodes));
  cell.replaceWith(next);
}

function alignmentOf(cell: HTMLTableCellElement | undefined): string | null {
  const value = (cell?.style.textAlign || cell?.getAttribute("align") || "").trim().toLowerCase();
  return ALIGNMENTS.has(value) ? value : null;
}

/** One alignment per column, the header's; without one, the alignment every
    other cell of the column shares (a spreadsheet's column of numbers). */
function alignColumns(rows: HTMLTableRowElement[]): void {
  const [header, ...body] = rows;
  const width = Math.max(...rows.map((row) => row.cells.length));
  for (let column = 0; column < width; column += 1) {
    const below = new Set(body.map((row) => alignmentOf(row.cells[column])));
    const shared = below.size === 1 ? [...below][0] : null;
    const align = alignmentOf(header.cells[column]) ?? shared;
    for (const row of rows) {
      const cell = row.cells[column] as HTMLTableCellElement | undefined;
      if (!cell) continue;
      cell.removeAttribute("align");
      cell.style.textAlign = align ?? "";
    }
  }
}

/** The content of a cell as lines separated by `<br>`. */
function cellLines(cell: HTMLElement): Node[] {
  const doc = cell.ownerDocument;
  const lines: Node[][] = [[]];
  const push = (node: Node) => lines[lines.length - 1].push(node);
  const breakLine = () => {
    if (lines[lines.length - 1].length > 0) lines.push([]);
  };
  const walk = (parent: Node) => {
    for (const child of Array.from(parent.childNodes)) {
      if (child.nodeType !== 1) {
        // The indentation between two blocks is not text.
        if (child.nodeType === 3 && (child.textContent?.trim() || lines[lines.length - 1].length > 0)) push(child);
        continue;
      }
      const element = child as HTMLElement;
      const tag = element.tagName.toLowerCase();
      if (tag === "hr") {
        breakLine();
      } else if (tag === "pre") {
        for (const text of (element.textContent ?? "").split("\n")) {
          if (!text.trim()) continue;
          breakLine();
          const code = doc.createElement("code");
          code.textContent = text;
          push(code);
        }
        breakLine();
      } else if (tag === "table") {
        for (const row of Array.from((element as HTMLTableElement).rows)) {
          breakLine();
          Array.from(row.cells).forEach((inner, index) => {
            if (index > 0) push(doc.createTextNode(" / "));
            for (const node of cellLines(inner)) push(node);
          });
        }
        breakLine();
      } else if (BLOCK_TAGS.has(tag)) {
        breakLine();
        if (tag === "li") push(doc.createTextNode(listMarker(element)));
        walk(element);
        breakLine();
      } else if (element.querySelector(BLOCK_SELECTOR)) {
        // An inline wrapper around blocks (a span around a div).
        walk(element);
      } else {
        push(element);
      }
    }
  };
  walk(cell);
  return lines
    .filter((line) => line.some((node) => node.nodeType === 1 || node.textContent?.trim()))
    .flatMap((line, index) => (index > 0 ? [doc.createElement("br"), ...line] : line));
}

function listMarker(item: HTMLElement): string {
  const list = item.parentElement;
  if (list?.tagName.toLowerCase() !== "ol") return "- ";
  const items = Array.from(list.children).filter((child) => child.tagName.toLowerCase() === "li");
  return `${(Number(list.getAttribute("start")) || 1) + items.indexOf(item)}. `;
}
