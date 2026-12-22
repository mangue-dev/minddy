// @vitest-environment jsdom

import { Editor } from "@tiptap/core";
import { NodeSelection } from "@tiptap/pm/state";
import { afterEach, describe, expect, it } from "vitest";
import { pageExtensions } from "./page-extensions";
import { insertUploadBlock, placeCaretAfterBlock, selectsUploadBlock } from "./insert-upload-block";

let editor: Editor;
afterEach(() => editor.destroy());

const paragraph = (text = "") => ({ type: "paragraph", ...(text ? { content: [{ type: "text", text }] } : {}) });
const image = (uploadId: string) => ({ type: "image", attrs: { uploadId } });

function open(...content: object[]) {
  editor = new Editor({ element: document.createElement("div"), extensions: pageExtensions(), content: { type: "doc", content } });
}
const outline = () => editor.getJSON().content!.map((node) =>
  node.type === "paragraph" ? (node.content?.[0] as { text?: string } | undefined)?.text ?? "" : node.attrs!.uploadId);

describe("inserting an uploading block", () => {
  it("leaves a caret under the block instead of selecting it", () => {
    open(paragraph("Before"));
    editor.commands.setTextSelection(7);
    placeCaretAfterBlock(editor, insertUploadBlock(editor, image("a"), "a")!);
    expect(editor.state.selection).not.toBeInstanceOf(NodeSelection);
    editor.commands.insertContent("After");
    expect(outline().filter(Boolean)).toEqual(["Before", "a", "After"]);
  });

  it("keeps the files of one paste in order", () => {
    open(paragraph("Before"), paragraph("Next"));
    editor.commands.setTextSelection(7);
    const first = insertUploadBlock(editor, image("a"), "a")!;
    const second = insertUploadBlock(editor, image("b"), "b", first)!;
    placeCaretAfterBlock(editor, second);
    expect(outline().filter(Boolean)).toEqual(["Before", "a", "b", "Next"]);
    expect(editor.state.selection).not.toBeInstanceOf(NodeSelection);
  });

  it("does not move the caret when a file is dropped elsewhere", () => {
    open(paragraph("First"), paragraph("Second"));
    editor.commands.setTextSelection(3);
    insertUploadBlock(editor, image("a"), "a", editor.state.doc.content.size);
    expect(selectsUploadBlock(editor)).toBe(false);
    expect(editor.state.selection.from).toBe(3);
  });
});
