import type { ComponentPropsWithoutRef, ReactNode } from "react";
import type { ExtraProps } from "react-markdown";
import { cn } from "@/lib/utils";
import { parseColumnWidths } from "@/lib/table-column-widths";

/**
 * A Markdown table that is only read (MIN-1260, MIN-1268), for every
 * `ReactMarkdown` of the app: comments, pull requests, files and the messages
 * sent to an agent. The answers of Numo and the coding agents come from
 * Streamdown, which owns its table markup: `app/globals.css` gives it the same
 * look.
 */

type HastNode = { type: string; tagName?: string; properties?: Record<string, unknown>; children?: HastNode[] };

type MdastNode = { type: string; value?: string; children?: MdastNode[]; data?: Record<string, unknown> };

/** Remark plugin: `<br>` is a line break. A table cell has no other way to
    write one (components/pages/blocks/table.ts), and raw HTML is otherwise
    dropped here. */
export function remarkBrTags() {
  const visit = (node: MdastNode) => {
    node.children?.forEach((child, index, children) => {
      if (child.type === "html" && /^<br\s*\/?>$/i.test(child.value?.trim() ?? "")) {
        children[index] = { type: "break" };
      } else {
        visit(child);
      }
    });
  };
  return visit;
}

/** Remark plugin: the comment above a table that gives its columns their width
    (lib/table-column-widths.ts). Raw HTML is dropped here, so the widths go on
    the table itself, as numbers only. */
export function remarkColumnWidths() {
  const visit = (node: MdastNode) => {
    node.children?.forEach((child, index, children) => {
      const comment = child.type === "table" && children[index - 1]?.type === "html"
        ? /^<!--([\s\S]*)-->$/.exec(children[index - 1].value?.trim() ?? "")
        : null;
      const widths = comment && parseColumnWidths(comment[1]);
      if (widths) child.data = { hProperties: { [COLUMN_WIDTHS]: widths.map((width) => width ?? "auto").join(",") } };
      visit(child);
    });
  };
  return visit;
}

export const COLUMN_WIDTHS = "dataColumnWidths";

/** The columns of a table that was given widths. All of them sized, the table
    is as wide as their sum; otherwise the others share what is left. */
function sizedColumns(node: HastNode | undefined): { columns: ReactNode; fixed: boolean } | null {
  const value = node?.properties?.[COLUMN_WIDTHS];
  const widths = typeof value === "string" ? parseColumnWidths(`column widths: ${value}`) : null;
  if (!widths) return null;
  const header = node?.children?.find((child) => child.tagName === "thead")
    ?.children?.find((child) => child.tagName === "tr")
    ?.children?.filter((child) => child.tagName === "th").length ?? 0;
  const columns = Array.from({ length: header }, (_, index) => widths[index] ?? null);
  return {
    columns: (
      <colgroup>
        {columns.map((width, index) => <col key={index} style={width === null ? undefined : { width }} />)}
      </colgroup>
    ),
    fixed: columns.every((width) => width !== null),
  };
}

/* GFM tables can be arbitrarily wide: keep them in their own scroll box so a
   wide one never stretches (nor side-scrolls) the text around it. `min-w-max`
   lets the table keep its natural width inside that box instead of being
   squeezed into towering rows, and `overflow-y-hidden` leaves the vertical
   wheel to the page around it; long cells stay readable by wrapping at 20rem.
   `.markdown-table` (app/globals.css) gives them the look they had in the
   editor. */
function MarkdownTable({ node, children, ...props }: ComponentPropsWithoutRef<"table"> & ExtraProps) {
  const sized = sizedColumns(node as HastNode | undefined);
  return (
    <div className="my-3 max-w-full overflow-x-auto overflow-y-hidden overscroll-x-contain">
      <table className={cn("markdown-table", sized?.fixed ? "is-sized" : "min-w-max")} {...props}>
        {sized?.columns}
        {children}
      </table>
    </div>
  );
}

function MarkdownHeaderCell({ node: _node, ...props }: ComponentPropsWithoutRef<"th"> & ExtraProps) {
  return <th className="max-w-80" {...props} />;
}

function MarkdownCell({ node: _node, ...props }: ComponentPropsWithoutRef<"td"> & ExtraProps) {
  return <td className="max-w-80 align-top" {...props} />;
}

export const MARKDOWN_TABLE_COMPONENTS = { table: MarkdownTable, th: MarkdownHeaderCell, td: MarkdownCell };
