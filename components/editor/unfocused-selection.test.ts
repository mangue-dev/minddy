// @vitest-environment jsdom
import { Editor, type JSONContent } from "@tiptap/core";
import { NodeSelection } from "@tiptap/pm/state";
import StarterKit from "@tiptap/starter-kit";
import { afterEach, describe, expect, it, vi } from "vitest";

import { shouldDropCarriedNodeSelection, UnfocusedSelection } from "./unfocused-selection";

describe("shouldDropCarriedNodeSelection", () => {
  const carried = { focused: false, docChanged: true, selectionSet: false, nodeSelection: true };

  it("drops a block selection that a content replacement carried into an unfocused editor", () => {
    expect(shouldDropCarriedNodeSelection(carried)).toBe(true);
  });

  it("keeps a selection someone set, or one in a focused editor", () => {
    expect(shouldDropCarriedNodeSelection({ ...carried, selectionSet: true })).toBe(false);
    expect(shouldDropCarriedNodeSelection({ ...carried, focused: true })).toBe(false);
  });

  it("leaves text selections and selection-only transactions alone", () => {
    expect(shouldDropCarriedNodeSelection({ ...carried, nodeSelection: false })).toBe(false);
    expect(shouldDropCarriedNodeSelection({ ...carried, docChanged: false })).toBe(false);
  });
});

describe("opening a document", () => {
  const divider = { type: "horizontalRule" };
  const text = { type: "paragraph", content: [{ type: "text", text: "Below" }] };
  let editor: Editor | undefined;

  afterEach(() => {
    editor?.destroy();
    vi.useRealTimers();
  });

  /** An unfocused editor, once its creation has settled. */
  function open(content: JSONContent[]) {
    vi.useFakeTimers();
    editor = new Editor({
      element: document.createElement("div"),
      extensions: [StarterKit, UnfocusedSelection],
      content: { type: "doc", content },
    });
    vi.runAllTimers();
    return editor;
  }

  it("puts the caret in the first text when the document starts with a block", () => {
    const { selection } = open([divider, text]).state;
    expect(selection).not.toBeInstanceOf(NodeSelection);
    expect(selection.$from.parent.textContent).toBe("Below");
  });

  it("selects nothing when the document has no text", () => {
    const { selection } = open([divider]).state;
    expect(selection).not.toBeInstanceOf(NodeSelection);
    expect(selection.empty).toBe(true);
  });

  it("types next to the only block instead of replacing it", () => {
    const opened = open([divider]);
    opened.commands.insertContent("Typed");
    expect(opened.getJSON().content?.map((node) => node.type)).toContain("horizontalRule");
  });

  it("does the same when the content arrives later", () => {
    const opened = open([text]);
    opened.commands.setContent({ type: "doc", content: [divider, text] });
    expect(opened.state.selection).not.toBeInstanceOf(NodeSelection);
  });
});
