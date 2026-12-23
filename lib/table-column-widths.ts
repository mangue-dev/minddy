// The width of a table's columns (MIN-1260), in pixels. A page keeps it on the
// cells of its document. Markdown has no widths, so a text stored as Markdown
// keeps them in a comment on the line above the table, which GitHub and every
// other renderer hide:
//
//   <!-- column widths: 160, 240, auto -->
//   | Name | Notes | Owner |

/** What a column without a width of its own takes at least. */
export const DEFAULT_COLUMN_WIDTH = 160;
export const MIN_COLUMN_WIDTH = 60;
export const MAX_COLUMN_WIDTH = 1200;

const CONTENT = /^\s*column widths:\s*((?:\d{1,5}|auto)(?:\s*,\s*(?:\d{1,5}|auto))*)\s*$/i;

export const clampColumnWidth = (width: number): number =>
  Math.round(Math.min(MAX_COLUMN_WIDTH, Math.max(MIN_COLUMN_WIDTH, width)));

/** The width a cell's column was given; null while it takes the default. */
export function cellWidth(attrs: Record<string, unknown>): number | null {
  const width: unknown = Array.isArray(attrs.colwidth) ? attrs.colwidth[0] : null;
  return typeof width === "number" && width > 0 ? clampColumnWidth(width) : null;
}

/** The comment that carries the widths; null when no column has one. */
export function columnWidthsComment(widths: readonly (number | null)[]): string | null {
  if (!widths.some((width) => width !== null)) return null;
  return `<!-- column widths: ${widths.map((width) => width ?? "auto").join(", ")} -->`;
}

/** The widths in the text of a comment, without its delimiters. */
export function parseColumnWidths(comment: string): (number | null)[] | null {
  const match = CONTENT.exec(comment);
  if (!match) return null;
  return match[1].split(",").map((part) => {
    const width = Number.parseInt(part, 10);
    return Number.isNaN(width) ? null : clampColumnWidth(width);
  });
}
