// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { Editor } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import { Markdown } from "tiptap-markdown";
import { TextSelection } from "@tiptap/pm/state";
import { ScratchpadParagraph } from "@/components/scratchpad/scratchpad-paragraph";
import { ScratchpadTaskItemBase, ScratchpadTaskList } from "@/components/scratchpad/task-nodes";
import { adoptDocument } from "@/components/editor/adopt-document";

const openEditors: Editor[] = [];

afterEach(() => {
  for (const editor of openEditors.splice(0)) editor.destroy();
});

function makeEditor(content: string) {
  const editor = new Editor({
    element: document.createElement("div"),
    content,
    extensions: [
      StarterKit.configure({ heading: { levels: [1, 2, 3] }, paragraph: false }),
      ScratchpadParagraph,
      ScratchpadTaskList,
      ScratchpadTaskItemBase,
      Markdown.configure({ html: false, linkify: true }),
    ] as never,
  });
  openEditors.push(editor);
  return editor;
}

const markdownOf = (editor: Editor) =>
  (editor.storage as unknown as { markdown: { getMarkdown(): string } }).markdown.getMarkdown();

/** The editor's document parsed from Markdown, as the notebook adopts it. */
function documentOf(markdown: string) {
  const parser = makeEditor(markdown);
  return parser.getJSON();
}

/** Puts the caret `offset` characters into the paragraph that starts with `text`. */
function caretIn(editor: Editor, text: string, offset: number) {
  let at = -1;
  editor.state.doc.descendants((node, pos) => {
    if (at < 0 && node.type.name === "paragraph" && node.textContent.startsWith(text)) at = pos + 1 + offset;
  });
  editor.view.dispatch(editor.state.tr.setSelection(TextSelection.create(editor.state.doc, at)));
}

const caret = (editor: Editor) => {
  const { $from, empty } = editor.state.selection;
  return { empty, text: $from.parent.textContent, offset: $from.parentOffset };
};

const NOTE = "# Today\n\n- [ ] Write the release notes\n- [ ] Review the pull request\n- [ ] Answer the support thread\n";

describe("adoptDocument", () => {
  it("keeps the caret where it was when another task changes", () => {
    const editor = makeEditor(NOTE);
    caretIn(editor, "Review the pull request", 7);

    const ticked = NOTE.replace("- [ ] Answer", "- [x] Answer");
    expect(adoptDocument(editor, documentOf(ticked), { emitUpdate: false })).toBe(true);

    expect(markdownOf(editor)).toContain("- [x] Answer the support thread");
    expect(caret(editor)).toEqual({ empty: true, text: "Review the pull request", offset: 7 });
  });

  it("keeps the caret on its words when text is added before it in the same task", () => {
    const editor = makeEditor(NOTE);
    caretIn(editor, "Review the pull request", 7);

    const edited = NOTE.replace("Review the pull request", "Please Review the pull request");
    expect(adoptDocument(editor, documentOf(edited), { emitUpdate: false })).toBe(true);

    expect(caret(editor)).toEqual({ empty: true, text: "Please Review the pull request", offset: 14 });
  });

  it("changes nothing when the document is already the same", () => {
    const editor = makeEditor(NOTE);
    const before = editor.state;
    expect(adoptDocument(editor, documentOf(NOTE), { emitUpdate: false })).toBe(true);
    expect(editor.state).toBe(before);
  });

  it("refuses content that does not fit the schema, leaving the document alone", () => {
    const editor = makeEditor(NOTE);
    const before = editor.state.doc;
    const foreign = { type: "doc", content: [{ type: "notANode" }] };
    expect(adoptDocument(editor, foreign, { emitUpdate: false })).toBe(false);
    expect(editor.state.doc).toBe(before);
  });
});
