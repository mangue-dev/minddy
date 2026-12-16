import type { Editor, JSONContent } from "@tiptap/core";
import type { Node as PMNode } from "@tiptap/pm/model";
import { diffDocSteps } from "@/lib/page-collaboration-document";

/**
 * Turns the editor's document into `content` with the smallest steps, the way
 * a person would have edited it, instead of replacing it whole.
 *
 * A whole replacement (`setContent`) maps the selection to the end of the
 * document and remounts every node view. When the content comes from
 * elsewhere (an agent ticking a task over MCP, another window), the person
 * typing here lost their caret at a moment unrelated to anything they did.
 * Here the blocks that did not change keep their DOM, and the selection is
 * mapped through the steps, so it stays where it was.
 *
 * Returns false, and changes nothing, when `content` does not fit the
 * editor's schema: the caller then falls back to `setContent`.
 */
export function adoptDocument(
  editor: Editor,
  content: JSONContent,
  { emitUpdate }: { emitUpdate: boolean },
): boolean {
  let target: PMNode;
  try {
    target = editor.schema.nodeFromJSON(content);
    target.check();
  } catch {
    return false;
  }
  const { tr } = editor.state;
  for (const step of diffDocSteps(editor.state.doc, target)) {
    if (tr.maybeStep(step).failed) return false;
  }
  if (!tr.docChanged) return true;
  // The same flag `setContent` sets: an adopted change is not a local edit.
  editor.view.dispatch(tr.setMeta("preventUpdate", !emitUpdate));
  return true;
}
