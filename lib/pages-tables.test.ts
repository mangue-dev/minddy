// @vitest-environment jsdom
//
// Tables in the shared editor (MIN-1260), on a real editor mounted on the real
// catalog: what is written comes back, what is typed or pasted becomes a
// table, and no gesture leaves one that Markdown could not say.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Editor, type JSONContent } from "@tiptap/core";
import { DOMSerializer, type Node as PMNode } from "@tiptap/pm/model";
import { NodeSelection, TextSelection } from "@tiptap/pm/state";
import { CellSelection, TableMap } from "@tiptap/pm/tables";
import { pageExtensions } from "@/components/pages/page-extensions";
import { blockById, insertBlock, turnIntoItems } from "@/components/pages/blocks";
import { blockMenuAbilities, turnBlocksInto } from "@/components/pages/block-actions";
import { insertUploadBlock } from "@/components/pages/insert-upload-block";
import { alignColumns, columnAlign } from "@/components/pages/table-editing";
import { insertLine, moveLine } from "@/components/pages/table-commands";
import { insertDictatedMarkdown } from "@/components/editor/dictation-insert";
import {
  BlockSelection,
  BlockSelectionExtension,
  blockSelectionForDrag,
  blockSelectionFrom,
} from "@/components/editor/block-selection";
import { pasteScratchpadMarkdown } from "@/components/scratchpad/paste-markdown";
import { COLLAB_META } from "@/lib/page-collaboration-origin";
import { bodyFromMarkdown, bodyToMarkdown } from "@/lib/pages-markdown";

const editors: Editor[] = [];
beforeEach(() => {
  // jsdom has no ClipboardEvent; a paste only needs an event to carry.
  vi.stubGlobal("ClipboardEvent", class extends Event {});
});
afterEach(() => {
  vi.unstubAllGlobals();
  while (editors.length) editors.pop()?.destroy();
});

function makeEditor(content = ""): Editor {
  const element = document.createElement("div");
  document.body.append(element);
  const editor = new Editor({
    element,
    content,
    extensions: [...pageExtensions({ trailingNode: false }), BlockSelectionExtension] as never,
  });
  editors.push(editor);
  return editor;
}

function md(editor: Editor): string {
  return (editor.storage as unknown as { markdown: { getMarkdown(): string } }).markdown.getMarkdown();
}

const roundTrip = (markdown: string) => bodyToMarkdown(bodyFromMarkdown(markdown));

const documentRoundTrip = (markdown: string) =>
  bodyToMarkdown(bodyFromMarkdown(markdown, "document"), "document");

const table = (...rows: string[]) => rows.join("\n");

const SIMPLE = table("| A | B |", "| --- | --- |", "| 1 | 2 |", "| 3 | 4 |");

/** The caret at the end of the text `text`, wherever it is. */
function caretAfter(editor: Editor, text: string): void {
  let pos = -1;
  editor.state.doc.descendants((node, at) => {
    if (pos < 0 && node.isText && node.text?.includes(text)) pos = at + node.text.indexOf(text) + text.length;
  });
  if (pos < 0) throw new Error(`no text ${text}`);
  editor.commands.setTextSelection(pos);
}

function tableOf(editor: Editor): { node: PMNode; pos: number } {
  let found: { node: PMNode; pos: number } | null = null;
  editor.state.doc.descendants((node, pos) => {
    if (!found && node.type.name === "table") found = { node, pos };
    return !found;
  });
  if (!found) throw new Error("no table");
  return found;
}

function cellAt(editor: Editor, row: number, column: number): number {
  const { node, pos } = tableOf(editor);
  return pos + 1 + TableMap.get(node).positionAt(row, column, node);
}

function press(editor: Editor, key: string, init: KeyboardEventInit = {}): boolean {
  const event = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...init });
  editor.view.dom.dispatchEvent(event);
  return event.defaultPrevented;
}

/** ⌘V of a text, through the clipboard: `pasteText` is the plain paste (⌘⇧V),
    which reads no Markdown. */
function paste(editor: Editor, text: string): void {
  const event = new Event("paste", { bubbles: true, cancelable: true });
  Object.assign(event, {
    clipboardData: { files: [], items: [], getData: (kind: string) => (kind === "text/plain" ? text : "") },
  });
  editor.view.dom.dispatchEvent(event);
}

function type(editor: Editor, text: string): void {
  editor.view.dispatch(editor.state.tr.insertText(text));
}

describe("a table in Markdown", () => {
  it.each([
    ["plain", SIMPLE],
    ["alignment", table("| L | C | R | N |", "| :--- | :---: | ---: | --- |", "| a | b | c | d |")],
    ["an empty first header", table("| | EN | FR |", "| --- | --- | --- |", "| Support | Docs | |")],
    ["only empty cells", table("| | |", "| --- | --- |", "| | |")],
    ["a header alone", table("| A | B |", "| --- | --- |")],
    ["one column", table("| A |", "| --- |", "| 1 |")],
    ["formats, links and mentions", table(
      "| **Bold** | *it* and ~~no~~ |",
      "| --- | --- |",
      "| `a \\| b` | [Docs](https://example.com/a_b) |",
      "| [@Spec](mention:page/00000000-0000-4000-8000-000000000000) | $x^2$ |",
    )],
    ["a pipe and a backslash in text", table("| a \\| b |", "| --- |", "| c \\\\ d |")],
    ["a line break", table("| A |", "| --- |", "| one<br>two<br><br>four |")],
    ["marks spaced in a line", table("| A | B |", "| --- | --- |", "| **x** y **z** | *a* \\| **b** |")],
    ["what starts a block elsewhere", table("| - | # |", "| --- | --- |", "| 1. one | > two |", "| + | - three |")],
    ["an image", table("| A | B |", "| --- | --- |", "| ![Logo](https://example.com/logo.png) | text |")],
    ["the text around it", `Before\n\n${SIMPLE}\n\nAfter`],
    ["two tables", `${SIMPLE}\n\n${SIMPLE}`],
    ["a quote around it", SIMPLE.split("\n").map((line) => `> ${line}`).join("\n")],
    ["a list item around it", `- item\n\n${SIMPLE.split("\n").map((line) => `  ${line}`).join("\n")}`],
  ])("comes back as written: %s", (_name, markdown) => {
    expect(roundTrip(markdown)).toBe(markdown);
    // Descriptions and comments share the block.
    expect(documentRoundTrip(markdown)).toBe(markdown);
  });

  it("reads the other ways to write the same table", () => {
    expect(roundTrip(table("A | B", ":-- | -:", "1 | 2"))).toBe(
      table("| A | B |", "| :--- | ---: |", "| 1 | 2 |")
    );
    // Short and long rows, as GitHub reads them.
    expect(roundTrip(table("| A | B |", "| --- | --- |", "| 1 |", "| 1 | 2 | 3 |"))).toBe(
      table("| A | B |", "| --- | --- |", "| 1 | |", "| 1 | 2 |")
    );
  });

  it("does not take a line with pipes for a table", () => {
    expect(roundTrip("a | b")).toBe("a | b");
    expect(roundTrip("`a | b`")).toBe("`a | b`");
  });

  it("renders a header row and a scrolling frame", () => {
    const editor = makeEditor(SIMPLE);
    const html = DOMSerializer.fromSchema(editor.schema).serializeFragment(editor.state.doc.content) as unknown as DocumentFragment;
    const frame = html.querySelector("div.page-table > table");
    expect(frame?.querySelectorAll("tr:first-child > th")).toHaveLength(2);
    expect(frame?.querySelectorAll("td")).toHaveLength(4);
  });
});

describe("an HTML table", () => {
  const read = (html: string) => {
    const editor = makeEditor();
    editor.view.pasteHTML(html);
    return md(editor);
  };

  it("spreads merged cells and takes the first row as the header", () => {
    expect(read(
      "<table><tr><td colspan='2'>AB</td><td>C</td></tr>" +
      "<tr><td rowspan='2'>1</td><td>2</td><td>3</td></tr><tr><td>4</td><td>5</td></tr></table>"
    )).toBe(table("| AB | | C |", "| --- | --- | --- |", "| 1 | 2 | 3 |", "| | 4 | 5 |"));
  });

  it("keeps the text of blocks written in a cell, line by line", () => {
    expect(read(
      "<table><caption>Plans</caption><tr><th>A</th></tr>" +
      "<tr><td><h2>Title</h2><ul><li>one</li><li>two</li></ul><ol><li>first</li></ol><pre>x = 1</pre></td></tr>" +
      "<tr><td><table><tr><td>in</td><td>ner</td></tr></table></td></tr></table>"
    )).toBe(`Plans\n\n${table("| A |", "| --- |", "| Title<br>- one<br>- two<br>1. first<br>`x = 1` |", "| in / ner |")}`);
  });

  it("aligns a column on its header, or on what its cells share", () => {
    expect(read(
      "<table><tr><th style='text-align:center'>A</th><th>B</th></tr>" +
      "<tr><td>1</td><td align='right'>2</td></tr></table>"
    )).toBe(table("| A | B |", "| :---: | ---: |", "| 1 | 2 |"));
  });

  it("survives a copy and a paste of the editor's own table", () => {
    const source = makeEditor(`Before\n\n${SIMPLE}\n\nAfter`);
    const { dom } = source.view.serializeForClipboard(source.state.doc.slice(0, source.state.doc.content.size));
    expect(read(dom.innerHTML)).toBe(`Before\n\n${SIMPLE}\n\nAfter`);
  });

  it("does not run or keep what a paste hides in a cell", () => {
    const markdown = read("<table><tr><th>A</th></tr><tr><td><img src=x onerror=alert(1)><script>alert(1)</script>ok</td></tr></table>");
    expect(markdown).toContain("ok");
    expect(markdown).not.toContain("alert");
  });

  it("reads a cell whose attributes have names the DOM refuses to set", () => {
    expect(read(`<table><tr><td @click="x" a"b="y" align="right">A</td></tr><tr><th @click="x">1</th></tr></table>`))
      .toBe(table("| A |", "| ---: |", "| 1 |"));
  });
});

describe("pasting text", () => {
  it("turns a Markdown table into a table, whole", () => {
    const editor = makeEditor("Before");
    editor.commands.setContent("");
    paste(editor, `Intro\n\n${SIMPLE}\n\nEnd`);
    expect(md(editor)).toBe(`Intro\n\n${SIMPLE}\n\nEnd`);
  });

  it("turns a lone Markdown table into a table", () => {
    const editor = makeEditor();
    paste(editor, SIMPLE);
    expect(md(editor)).toBe(SIMPLE);
  });

  it("puts lines, never blocks, in a cell", () => {
    const editor = makeEditor(SIMPLE);
    caretAfter(editor, "1");
    paste(editor, " and\n\n- one\n- two\n\n## Title");
    expect(md(editor)).toBe(table("| A | B |", "| --- | --- |", "| 1 and<br>- one<br>- two<br>Title | 2 |", "| 3 | 4 |"));
  });

  it("keeps a plain paste of several lines in the cell", () => {
    const editor = makeEditor(SIMPLE);
    caretAfter(editor, "1");
    editor.view.pasteText(" a\nb");
    expect(md(editor)).toBe(table("| A | B |", "| --- | --- |", "| 1 a<br>b | 2 |", "| 3 | 4 |"));
  });

  it("fills the cells from the caret with a pasted table", () => {
    const editor = makeEditor(SIMPLE);
    caretAfter(editor, "4");
    editor.view.pasteHTML("<table><tr><td>x</td><td>y</td></tr><tr><td>z</td><td>w</td></tr></table>");
    const markdown = md(editor);
    expect(markdown).toBe(table(
      "| A | B | |", "| --- | --- | --- |", "| 1 | 2 | |", "| 3 | x | y |", "| | z | w |"
    ));
  });

  it("lands as lines from the notebook's own paste too", () => {
    const editor = makeEditor(SIMPLE);
    caretAfter(editor, "1");
    expect(pasteScratchpadMarkdown(editor, "- [ ] one\n- [ ] two")).toBe(true);
    expect(tableOf(editor).node.childCount).toBe(3);
    expect(md(editor)).toContain("one");
    expect(md(editor)).toContain("two");
    expect(editor.state.doc.childCount).toBe(1);
  });
});

describe("a table typed in Markdown", () => {
  it("appears on Enter after the delimiter row, formats kept", () => {
    const editor = makeEditor("Intro\n\n| **Name** | Size \\\\| unit |\n\nx");
    caretAfter(editor, "x");
    editor.commands.deleteRange({ from: editor.state.selection.from - 1, to: editor.state.selection.from });
    type(editor, "| :-- | --: |");
    expect(press(editor, "Enter")).toBe(true);
    expect(md(editor)).toBe(`Intro\n\n${table("| **Name** | Size \\| unit |", "| :--- | ---: |", "| | |")}`);
  });

  it("takes the next lines typed as rows", () => {
    const editor = makeEditor("| A | B |\n\nx");
    caretAfter(editor, "x");
    editor.commands.deleteRange({ from: editor.state.selection.from - 1, to: editor.state.selection.from });
    type(editor, "|---|---|");
    press(editor, "Enter");
    type(editor, "| 1 | 2 |");
    press(editor, "Enter");
    type(editor, "| 3 | 4 |");
    press(editor, "Enter");
    // An empty last row and Enter: out of the table.
    press(editor, "Enter");
    type(editor, "After");
    expect(md(editor)).toBe(`${SIMPLE}\n\nAfter`);
  });

  it.each([
    ["the counts differ", "| A | B | C |"],
    ["the line above has no pipe", "Text"],
  ])("stays text when %s", (_name, header) => {
    const editor = makeEditor(`${header}\n\nx`);
    caretAfter(editor, "x");
    editor.commands.deleteRange({ from: editor.state.selection.from - 1, to: editor.state.selection.from });
    type(editor, "| --- | --- |");
    press(editor, "Enter");
    expect(() => tableOf(editor)).toThrow();
  });
});

describe("keys in a table", () => {
  it("Enter goes down, then adds a row, then leaves an empty one", () => {
    const editor = makeEditor(SIMPLE);
    caretAfter(editor, "2");
    press(editor, "Enter");
    expect(editor.state.selection.$from.parent.textContent).toBe("4");
    press(editor, "Enter");
    expect(tableOf(editor).node.childCount).toBe(4);
    press(editor, "Enter");
    expect(md(editor)).toBe(SIMPLE);
    expect(editor.state.selection.$from.depth).toBe(1);
  });

  it("Tab moves by cell and adds a row at the end, even in a list", () => {
    const editor = makeEditor(`- one\n- two\n\n${SIMPLE.split("\n").map((line) => `  ${line}`).join("\n")}`);
    caretAfter(editor, "3");
    press(editor, "Tab");
    expect(editor.state.selection.$from.parent.textContent).toBe("4");
    press(editor, "Tab");
    expect(tableOf(editor).node.childCount).toBe(4);
    press(editor, "Tab", { shiftKey: true });
    expect(editor.state.selection.$from.parent.textContent).toBe("4");
    expect(editor.state.doc.firstChild?.childCount).toBe(2);
  });

  it("Backspace and Delete stop at the edge of a cell", () => {
    const editor = makeEditor(`${SIMPLE}\n\nAfter`);
    editor.commands.setTextSelection(cellAt(editor, 1, 1) + 2);
    expect(press(editor, "Backspace")).toBe(true);
    caretAfter(editor, "1");
    expect(press(editor, "Delete")).toBe(true);
    expect(md(editor)).toBe(`${SIMPLE}\n\nAfter`);
  });

  it("Backspace empties selected cells and keeps the table", () => {
    const editor = makeEditor(SIMPLE);
    const selection = CellSelection.create(editor.state.doc, cellAt(editor, 1, 0), cellAt(editor, 1, 1));
    editor.view.dispatch(editor.state.tr.setSelection(selection as never));
    press(editor, "Backspace");
    expect(md(editor)).toBe(table("| A | B |", "| --- | --- |", "| | |", "| 3 | 4 |"));
  });
});

describe("the shape a table keeps", () => {
  it("the first row is the header after the header is deleted or a row is added above", () => {
    const editor = makeEditor(table("| A | B |", "| --- | ---: |", "| 1 | 2 |", "| 3 | 4 |"));
    caretAfter(editor, "A");
    editor.commands.deleteRow();
    expect(md(editor)).toBe(table("| 1 | 2 |", "| --- | ---: |", "| 3 | 4 |"));
    expect(tableOf(editor).node.child(0).child(0).type.name).toBe("tableHeader");
    caretAfter(editor, "1");
    editor.commands.addRowBefore();
    expect(tableOf(editor).node.child(0).child(0).type.name).toBe("tableHeader");
    expect(tableOf(editor).node.child(1).child(0).type.name).toBe("tableCell");
  });

  it("a new row takes the alignment of its columns", () => {
    const editor = makeEditor(table("| A |", "| ---: |", "| 1 |"));
    caretAfter(editor, "1");
    editor.commands.addRowAfter();
    expect(tableOf(editor).node.child(2).child(0).attrs.align).toBe("right");
  });

  it("is undone in one step with the edit it follows", () => {
    const editor = makeEditor(SIMPLE);
    caretAfter(editor, "A");
    editor.commands.deleteRow();
    editor.commands.undo();
    expect(md(editor)).toBe(SIMPLE);
    expect(tableOf(editor).node.child(1).child(0).type.name).toBe("tableCell");
  });

  it("leaves a collaborator's uneven table to them, and still writes it whole", () => {
    const editor = makeEditor(SIMPLE);
    const at = cellAt(editor, 2, 1);
    const cell = editor.state.doc.nodeAt(at) as PMNode;
    editor.view.dispatch(editor.state.tr.delete(at, at + cell.nodeSize).setMeta(COLLAB_META, {}));
    expect(tableOf(editor).node.child(2).childCount).toBe(1);
    expect(md(editor)).toBe(table("| A | B |", "| --- | --- |", "| 1 | 2 |", "| 3 | |"));
    // The next local edit of the table completes it.
    caretAfter(editor, "1");
    type(editor, "!");
    expect(tableOf(editor).node.child(2).childCount).toBe(2);
  });
});

describe("alignment", () => {
  it("sets the whole column, and Left writes none", () => {
    const editor = makeEditor(SIMPLE);
    caretAfter(editor, "4");
    expect(columnAlign(editor.state)).toBe("left");
    alignColumns("center")(editor.state, editor.view.dispatch);
    expect(md(editor)).toBe(table("| A | B |", "| --- | :---: |", "| 1 | 2 |", "| 3 | 4 |"));
    expect(columnAlign(editor.state)).toBe("center");
    const row = CellSelection.create(editor.state.doc, cellAt(editor, 1, 0), cellAt(editor, 1, 1));
    editor.view.dispatch(editor.state.tr.setSelection(row as never));
    expect(columnAlign(editor.state)).toBeNull();
    alignColumns("left")(editor.state, editor.view.dispatch);
    expect(md(editor)).toBe(SIMPLE);
  });
});

describe("blocks and a table", () => {
  it("inserts a table from the menu, the caret in its header", () => {
    const editor = makeEditor("Text\n\n/");
    const from = editor.state.doc.content.size - 2;
    editor.commands.setTextSelection(from + 1);
    insertBlock(blockById.get("table")!, editor, { from, to: from + 1 });
    type(editor, "Name");
    expect(md(editor)).toBe(`Text\n\n${table("| Name | | |", "| --- | --- | --- |", "| | | |", "| | | |")}`);
  });

  it.each(["heading1", "bulletList", "codeBlock", "divider", "callout", "table"] as const)(
    "puts a %s asked for in a cell after the table",
    (id) => {
      const editor = makeEditor(SIMPLE);
      caretAfter(editor, "1");
      const { from } = editor.state.selection;
      insertBlock(blockById.get(id)!, editor, { from, to: from });
      expect(md(editor).startsWith(SIMPLE)).toBe(true);
      expect(editor.state.doc.childCount).toBeGreaterThan(1);
      expect(editor.state.doc.child(1).type.name).toBe(blockById.get(id)!.nodeName);
    }
  );

  it("puts an uploaded image in the cell and another file after the table", () => {
    const editor = makeEditor(SIMPLE);
    caretAfter(editor, "1");
    insertUploadBlock(editor, { type: "image", attrs: { uploadId: "a" } }, "a");
    expect(tableOf(editor).node.textContent).toBe("AB1234");
    expect(editor.state.doc.childCount).toBe(1);
    caretAfter(editor, "2");
    insertUploadBlock(editor, { type: "pageFile", attrs: { uploadId: "b", name: "x" } }, "b");
    expect(editor.state.doc.child(1).type.name).toBe("pageFile");
  });

  it("writes a dictated list as lines of the cell", () => {
    const editor = makeEditor(SIMPLE);
    caretAfter(editor, "1");
    insertDictatedMarkdown(editor, editor.state.selection.from, "- one\n- two");
    expect(md(editor)).toBe(table("| A | B |", "| --- | --- |", "| 1 - one<br>- two | 2 |", "| 3 | 4 |"));
  });

  it("offers no other type for a cell or a selection that holds a table", () => {
    const editor = makeEditor(`Text\n\n${SIMPLE}`);
    const quote = blockById.get("quote")!;
    caretAfter(editor, "1");
    expect(turnIntoItems(editor)).toEqual([]);
    expect(turnBlocksInto(editor, quote)).toBe(false);
    const { doc } = editor.state;
    editor.view.dispatch(editor.state.tr.setSelection(BlockSelection.create(doc, 0, tableOf(editor).pos)));
    expect(blockMenuAbilities(editor).turnInto).toBe(false);
    expect(turnBlocksInto(editor, quote)).toBe(false);
    expect(md(editor)).toBe(`Text\n\n${SIMPLE}`);
  });

  it("selects the whole table on Escape, and no block on a drag between cells", () => {
    const editor = makeEditor(`Text\n\n${SIMPLE}`);
    caretAfter(editor, "1");
    const { doc, selection } = editor.state;
    const { node, pos } = tableOf(editor);
    const blocks = blockSelectionFrom(doc, selection);
    expect([blocks.from, blocks.to]).toEqual([pos, pos + node.nodeSize]);
    const across = TextSelection.create(doc, selection.from - 1, selection.from);
    expect(blockSelectionForDrag(doc, across, { fromMargin: false, pointer: cellAt(editor, 2, 1) + 1 })).toBeNull();
    expect(blockSelectionForDrag(doc, across, { fromMargin: false, pointer: 0 })?.from).toBe(0);
  });

  it("types nothing that would put a block in a cell", () => {
    const editor = makeEditor(SIMPLE);
    for (const text of ["# ", "- ", "1. ", "> ", "---", "[ ] ", "``` ", "$$$x$$$"]) {
      caretAfter(editor, "1");
      const { from } = editor.state.selection;
      editor.commands.deleteRange({ from: from - 1, to: from });
      for (const letter of text) {
        const { from: at, to } = editor.state.selection;
        const handled = editor.view.someProp("handleTextInput", (handle) =>
          handle(editor.view, at, to, letter, () => editor.state.tr.insertText(letter)));
        if (!handled) type(editor, letter);
      }
      expect(editor.state.doc.childCount, text).toBe(1);
      expect(tableOf(editor).node.childCount, text).toBe(3);
      editor.commands.setContent(SIMPLE);
    }
  });

  it("gives a table an identity, and its cells none", () => {
    const body = bodyFromMarkdown(SIMPLE);
    const node = body.content?.[0] as JSONContent;
    expect(node.attrs?.blockId).toBeTruthy();
    expect(node.content?.[0].content?.[0].attrs).not.toHaveProperty("blockId");
  });

  it("keeps a selected image of a cell apart from the table", () => {
    const editor = makeEditor(table("| A |", "| --- |", "| ![Logo](https://example.com/logo.png) |"));
    let at = -1;
    editor.state.doc.descendants((node, pos) => { if (node.type.name === "image") at = pos; });
    editor.view.dispatch(editor.state.tr.setSelection(NodeSelection.create(editor.state.doc, at)));
    editor.commands.deleteSelection();
    expect(md(editor)).toBe(table("| A |", "| --- |", "| |"));
  });
});

describe("column widths", () => {
  const SIZED = table("<!-- column widths: 120, auto -->", "| A | B |", "| --- | --- |", "| 1 | 2 |");
  const widths = (editor: Editor) => {
    const rows: unknown[] = [];
    editor.state.doc.firstChild!.forEach((row) => {
      const cells: unknown[] = [];
      row.forEach((cell) => cells.push(cell.attrs.colwidth?.[0] ?? null));
      rows.push(cells);
    });
    return rows;
  };

  it("come back from Markdown, on every cell of their column", () => {
    expect(roundTrip(`Before\n\n${SIZED}\n\nAfter`)).toBe(`Before\n\n${SIZED}\n\nAfter`);
    expect(documentRoundTrip(SIZED)).toBe(SIZED);
    expect(widths(makeEditor(SIZED))).toEqual([[120, null], [120, null]]);
  });

  it.each([
    ["inside a list", "- item\n\n  <!-- column widths: 120, 90 -->\n  | A | B |\n  | --- | --- |\n  | 1 | 2 |"],
    ["after a table without any", `${table("| X |", "| --- |", "| y |")}\n\n${SIZED}`],
  ])("keep their table: %s", (_, markdown) => {
    expect(roundTrip(markdown)).toBe(markdown);
  });

  // app/globals.css fixes the layout of a table with no such cell in its header.
  it("mark the cells that have none", () => {
    const marks = (markdown: string) =>
      [...makeEditor(markdown).view.dom.querySelectorAll("th, td")].map((cell) => cell.hasAttribute("data-auto-width"));
    expect(marks(SIZED)).toEqual([false, true, false, true]);
    expect(marks(SIZED.replace("auto", "90"))).toEqual([false, false, false, false]);
  });

  it("are bounded, and another comment is not one", () => {
    expect(widths(makeEditor(SIZED.replace("120", "5")))[0]).toEqual([60, null]);
    expect(widths(makeEditor(SIZED.replace("120", "99999")))[0]).toEqual([1200, null]);
    expect(roundTrip(SIZED.replace("column widths", "note"))).not.toContain("<!--");
  });

  it("follow the row that becomes the header, and a new row", () => {
    const editor = makeEditor(SIZED);
    moveLine({ axis: "row", tablePos: 0, index: 1 }, 0)(editor.state, editor.view.dispatch);
    insertLine({ axis: "row", tablePos: 0, index: 2 })(editor.state, editor.view.dispatch);
    expect(widths(editor)).toEqual([[120, null], [120, null], [120, null]]);
  });

  it("give a new column the default one where every other has its own", () => {
    const editor = makeEditor(SIZED.replace("auto", "90"));
    insertLine({ axis: "column", tablePos: 0, index: 1 })(editor.state, editor.view.dispatch);
    expect(widths(editor)[0]).toEqual([120, 160, 90]);
    const free = makeEditor(SIZED);
    insertLine({ axis: "column", tablePos: 0, index: 1 })(free.state, free.view.dispatch);
    expect(widths(free)[0]).toEqual([120, null, null]);
  });

  it("are left out of a spreadsheet's table", () => {
    const editor = makeEditor();
    editor.view.pasteHTML('<table><colgroup><col width="100"><col width="100"></colgroup><tr><td>1</td><td>2</td></tr></table>');
    expect(md(editor)).not.toContain("column widths");
  });

  it("follow a table copied from an editor", () => {
    const from = makeEditor(SIZED);
    const editor = makeEditor();
    editor.view.pasteHTML(from.getHTML());
    expect(md(editor).trim()).toBe(SIZED);
  });
});
