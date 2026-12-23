import type { Editor, JSONContent } from "@tiptap/core";
import { NodeSelection, TextSelection } from "@tiptap/pm/state";
import { leaveTable } from "@/components/pages/table-editing";

/** The node that carries this upload, wherever editing has moved it since. */
export function findUploadNode(editor: Editor, uploadId: string): number | null {
  let found: number | null = null;
  editor.state.doc.descendants((node, pos) => {
    if (found !== null) return false;
    if (node.attrs?.uploadId === uploadId) {
      found = pos;
      return false;
    }
    return true;
  });
  return found;
}

/**
 * Insert an uploading block and return the position right after it, or null if
 * the document refused it. With `at`, the caret stays where the user left it.
 */
export function insertUploadBlock(editor: Editor, block: JSONContent, uploadId: string, at?: number): number | null {
  // A cell takes an image; another file goes after the table.
  if (at === undefined && block.type !== "image") leaveTable(editor);
  const chain = editor.chain().focus();
  if (at === undefined) chain.insertContent(block).run();
  else chain.insertContentAt(at, block, { updateSelection: false }).run();
  const pos = findUploadNode(editor, uploadId);
  const node = pos === null ? null : editor.state.doc.nodeAt(pos);
  return pos === null || !node ? null : pos + node.nodeSize;
}

/**
 * Put the caret in the text that follows the block ending at `end`, adding an
 * empty line when there is none. Inserting a block selects it, and a selected
 * block opens its toolbar and takes the next key pressed.
 */
export function placeCaretAfterBlock(editor: Editor, end: number): void {
  editor
    .chain()
    .command(({ tr, state }) => {
      const $end = tr.doc.resolve(end);
      if (!$end.nodeAfter?.isTextblock) {
        const paragraph = state.schema.nodes.paragraph;
        const index = $end.index();
        if (!paragraph || !$end.parent.canReplaceWith(index, index, paragraph)) return false;
        tr.insert(end, paragraph.create());
      }
      tr.setSelection(TextSelection.create(tr.doc, end + 1));
      return true;
    })
    .run();
}

/** Whether the selection landed on a block that is still uploading. */
export function selectsUploadBlock(editor: Editor): boolean {
  const { selection } = editor.state;
  return selection instanceof NodeSelection && !!selection.node.attrs.uploadId;
}
