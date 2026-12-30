import type { Editor } from "@tiptap/core";
import type { Slice } from "@tiptap/pm/model";
import {
  CALLOUT_ICON_ATTRIBUTE,
  normalizeNotionCalloutPaste,
} from "@/components/pages/blocks/callout";
import { selectionInTable } from "@/components/pages/table-editing";
import { bodyFromMarkdown } from "@/lib/pages-markdown";

/**
 * Prefer the plain-text Notion representation over rich clipboard HTML.
 *
 * A browser often puts both on the clipboard. ProseMirror normally chooses the
 * HTML flavor first, but when `<aside>` was displayed as code that flavor only
 * contains escaped literal tags. The plain-text flavor is the one that still
 * carries Notion's callout grammar, so this narrowly recognized paste takes
 * ownership before the default HTML path.
 */
export function insertNotionCalloutPaste(
  editor: Editor,
  clipboardText: string
): boolean {
  const markdown = normalizeNotionCalloutPaste(clipboardText);
  // A cell holds no callout: the ordinary paste keeps its text as lines.
  if (!markdown || selectionInTable(editor.state)) return false;
  const blocks = bodyFromMarkdown(markdown).content;
  if (!blocks?.length) return false;
  return editor.chain().focus().insertContent(blocks).run();
}

const ALERT_QUOTE = `blockquote[${CALLOUT_ICON_ATTRIBUTE}]`;

/**
 * Prefer the Markdown of a clipboard that holds a `> [!type]` callout over its
 * HTML. Obsidian and code editors copy both, and their HTML has no callout
 * minddy can read. Without HTML, the ordinary paste already reads the Markdown.
 */
export function insertAlertCalloutPaste(
  editor: Editor,
  clipboardText: string,
  clipboardHtml: string
): boolean {
  if (!clipboardHtml || !clipboardText.includes("[!")) return false;
  const { state, view } = editor;
  // Code keeps the text as it is, and a cell holds no callout.
  if (state.selection.$from.parent.type.spec.code || selectionInTable(state)) return false;

  const { parser } = (
    editor.storage as unknown as { markdown: { parser: { parse(content: string): string } } }
  ).markdown;
  const read = (html: string) => new window.DOMParser().parseFromString(html, "text/html");
  if (!read(parser.parse(clipboardText)).querySelector(ALERT_QUOTE)) return false;

  // A rendered page that shows the syntax in a code sample: its plain text has
  // lost the fence, so only the HTML still says that it is code.
  const page = read(clipboardHtml).body;
  const samples = [...page.querySelectorAll("pre, code")].filter((code) =>
    code.textContent?.includes("[!")
  );
  for (const sample of samples) sample.remove();
  if (samples.length > 0 && page.textContent?.trim()) return false;

  // The parser an ordinary text paste goes through.
  const slice = view.someProp("clipboardTextParser", (parse): Slice | undefined =>
    parse(clipboardText, state.selection.$from, false, view)
  );
  if (!slice?.size) return false;
  view.dispatch(
    state.tr
      .replaceSelection(slice)
      .scrollIntoView()
      .setMeta("paste", true)
      .setMeta("uiEvent", "paste")
  );
  return true;
}
