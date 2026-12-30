// “Convert to database” in the menu of a table (block-menu.tsx): the table's
// text goes to the page's surface, which creates the database under the page
// (PagesLookup.createDatabase), and the table gives its place to a link to it.

import type { Editor } from "@tiptap/core";
import type { Node as PMNode } from "@tiptap/pm/model";
import { blockRange } from "@/components/pages/block-actions";
import { BLOCK_ID_ATTRIBUTE } from "@/components/pages/blocks/types";
import { tableAt } from "@/components/pages/table-commands";
import type { TableText } from "@/lib/database-import/from-table";
import { isMentionLinkType, mentionMarkdown, mentionMetaFromAttr, SECRET_MENTION_LABEL } from "@/lib/mention-link";
import { pageLinkLine } from "@/lib/pages-subpage";

export interface SelectedTable {
  node: PMNode;
  pos: number;
}

/** The table the menu was opened on, when it is alone in the selection. */
export function selectedTable(editor: Editor): SelectedTable | null {
  const range = blockRange(editor);
  if (!range) return null;
  const table = tableAt(editor.state.doc, range.from);
  return table && range.from + table.node.nodeSize === range.to ? { node: table.node, pos: range.from } : null;
}

/** The heading a table stands under, which names its database. */
export function headingAbove(doc: PMNode, pos: number): string {
  let title = "";
  doc.nodesBetween(0, pos, (node, at) => {
    if (node.type.name === "heading" && at < pos && node.textContent.trim()) title = node.textContent.trim();
    return !node.isTextblock;
  });
  return title.slice(0, 200);
}

/** The text of an inline node. A database cell draws the mentions it finds in
    its text; a title has no such thing, and takes the name shown. */
function inlineText(editor: Editor, node: PMNode, pos: number, plain: boolean): string {
  if (node.type.name === "hardBreak") return plain ? " " : "\n";
  if (typeof node.attrs.latex === "string") return `$${node.attrs.latex}$`;
  if (node.type.name === "mention") {
    const { mentionType, mentionId, mentionLabel, meta, legacy } = node.attrs;
    if (!plain && !legacy && isMentionLinkType(mentionType) && mentionId) {
      return mentionMarkdown(mentionType, mentionId, "", mentionMetaFromAttr(meta));
    }
    // Everyone in the project reads a title: a secret's name stays in its pill.
    if (mentionType === "secret") return `@${SECRET_MENTION_LABEL}`;
    return editor.view.nodeDOM(pos)?.textContent?.trim() || `@${mentionLabel ?? ""}`;
  }
  const text = node.text ?? "";
  const href = node.marks.find((mark) => mark.type.name === "link")?.attrs.href;
  return href && href !== text && href !== `mailto:${text}` ? `${text} (${href})` : text;
}

function cellText(editor: Editor, cell: PMNode, pos: number, plain: boolean): string {
  const lines: string[] = [];
  cell.forEach((block, offset) => {
    let line = "";
    block.forEach((child, at) => {
      line += inlineText(editor, child, pos + 1 + offset + 1 + at, plain);
    });
    if (line.trim()) lines.push(line);
  });
  return lines.join(plain ? " " : "\n");
}

export function tableText(editor: Editor, { node, pos }: SelectedTable): TableText {
  const rows: string[][] = [];
  const width = Math.max(0, ...Array.from({ length: node.childCount }, (_, index) => node.child(index).childCount));
  node.forEach((row, rowOffset, rowIndex) => {
    const cells = Array.from({ length: width }, () => "");
    row.forEach((cell, cellOffset, column) => {
      cells[column] = cellText(editor, cell, pos + 1 + rowOffset + 1 + cellOffset, rowIndex === 0 || column === 0);
    });
    rows.push(cells);
  });
  return { headers: rows[0] ?? [], rows: rows.slice(1) };
}

/** A database cell holds no image, and a file no text shows any more is
    deleted: such a table stays, above the link to its database. */
export function tableHasImage(table: PMNode): boolean {
  let found = false;
  table.descendants((node) => {
    found ||= node.type.name === "image";
    return !found;
  });
  return found;
}

/**
 * Puts the link to the database in the place of the table it was made from.
 * The conversion took a moment: a table edited since keeps its place, with the
 * link after it, so no edit is lost.
 */
export function linkDatabase(editor: Editor, table: SelectedTable, databaseId: string): boolean {
  if (editor.isDestroyed) return false;
  const { doc, schema, tr } = editor.state;
  const blockId = table.node.attrs[BLOCK_ID_ATTRIBUTE];
  let current: SelectedTable | null = null;
  if (blockId) {
    doc.descendants((node, pos) => {
      if (!current && node.type === table.node.type && node.attrs[BLOCK_ID_ATTRIBUTE] === blockId) current = { node, pos };
      return !current && !node.isTextblock;
    });
  } else {
    current = tableAt(doc, table.pos) ? { node: doc.nodeAt(table.pos)!, pos: table.pos } : null;
  }
  const found = current as SelectedTable | null;
  if (!found) {
    tr.insert(doc.content.size, schema.nodeFromJSON(pageLinkLine(databaseId)));
  } else if (found.node.content.eq(table.node.content) && !tableHasImage(found.node)) {
    // It keeps the table's identity: comments and links to the block follow.
    tr.replaceWith(found.pos, found.pos + found.node.nodeSize, schema.nodeFromJSON(pageLinkLine(databaseId, blockId)));
  } else {
    tr.insert(found.pos + found.node.nodeSize, schema.nodeFromJSON(pageLinkLine(databaseId)));
  }
  editor.view.dispatch(tr);
  return true;
}
