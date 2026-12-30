// @vitest-environment jsdom
//
// “Convert to database” on a Markdown table (MIN-1260): what the import
// receives, and what the page keeps.

import { afterEach, describe, expect, it, vi } from "vitest";
import Papa from "papaparse";
import { Editor } from "@tiptap/core";
import { BlockSelectionExtension } from "@/components/editor/block-selection";
import { selectBlockAt } from "@/components/pages/block-actions";
import { pageExtensions } from "@/components/pages/page-extensions";
import { headingAbove, linkDatabase, selectedTable, tableText } from "@/components/pages/table-to-database";
import { importTable, planTableImport } from "@/lib/database-import/from-table";

const DATABASE = "3f2a9c81-1111-4222-8333-444455556666";
const MEMBER = "11111111-2222-4333-8444-555555555555";
const unnamed = (number: number) => `Column ${number}`;
const TABLE = "| Name | Cost |\n| --- | --- |\n| Desk | 120 |";

const editors: Editor[] = [];
afterEach(() => {
  vi.unstubAllGlobals();
  while (editors.length) editors.pop()?.destroy();
});

/** An editor whose first `type` was clicked by its handle. */
function editorAt(content: string, type = "table"): Editor {
  const element = document.createElement("div");
  document.body.append(element);
  const editor = new Editor({ element, content, extensions: [...pageExtensions({ trailingNode: false }), BlockSelectionExtension] as never });
  editors.push(editor);
  editor.state.doc.forEach((node, pos) => {
    if (node.type.name === type) selectBlockAt(editor, pos);
  });
  return editor;
}

const markdown = (editor: Editor) =>
  (editor.storage as unknown as { markdown: { getMarkdown(): string } }).markdown.getMarkdown();

const typeOf = (header: string, ...values: string[]) =>
  planTableImport({ headers: ["Name", header], rows: values.map((value, index) => [`Row ${index}`, value]) }, unnamed)
    .columns[1].type;

describe("the columns of the database", () => {
  it("names every column once, the first one holding the titles", () => {
    const { columns } = planTableImport({ headers: ["", "Cost", "cost", " "], rows: [] }, unnamed);
    expect(columns).toEqual([
      { name: "Column 1", type: "title" },
      { name: "Cost", type: "text" },
      { name: "cost 2", type: "text" },
      { name: "Column 4", type: "text" },
    ]);
  });

  it.each([
    ["number", ["12", "", "-3.5"]],
    // Each of these would come back written another way.
    ["text", ["12", "1.50"]],
    ["text", ["007"]],
    ["text", ["12 €"]],
    ["text", ["12345678901234567890"]],
    ["date", ["2026-12-23", ""]],
    ["text", ["23/12/2026"]],
    ["checkbox", ["☑", "☐", "true"]],
    ["text", ["yes", "no"]],
    ["text", ["", ""]],
  ])("takes %s for %j", (type, values) => {
    expect(typeOf("Value", ...values)).toBe(type);
  });

  it("makes a selection of a status, unless two labels would become one", () => {
    expect(typeOf("Statut", "Fait", "En cours", "Fait")).toBe("select");
    expect(typeOf("Status", "Done", "done")).toBe("text");
    expect(typeOf("Remarks", "Done", "To do")).toBe("text");
  });

  it("writes a file that reads back as the table, without its empty rows", () => {
    const { csv } = planTableImport(
      { headers: ["Name", "Note"], rows: [['The "big" one', "a, b\nc"], ["", " "], ["Desk", ""]] },
      unnamed
    );
    expect(Papa.parse(csv, { skipEmptyLines: "greedy" }).data).toEqual([
      ["Name", "Note"],
      ['The "big" one', "a, b\nc"],
      ["Desk", ""],
    ]);
  });

  it("refuses what a database cannot hold whole", () => {
    expect(() => planTableImport({ headers: ["A", "B"], rows: [["x", "y".repeat(2001)]] }, unnamed)).toThrow("importLongText");
    expect(() => planTableImport({ headers: ["A"], rows: [["x".repeat(501)]] }, unnamed)).toThrow("importLongText");
    expect(() => planTableImport({ headers: Array.from({ length: 40 }, String), rows: [] }, unnamed)).toThrow("importInvalidMapping");
  });
});

describe("sending the table", () => {
  const plan = () => planTableImport({ headers: ["Name"], rows: [["Desk"]] }, unnamed);
  const target = { projectId: "p", databaseId: DATABASE, revision: 3 };

  it("goes through the import of the database it fills", async () => {
    const fetched = vi.fn<typeof fetch>(async () => new Response("{}"));
    vi.stubGlobal("fetch", fetched);
    await importTable(target, plan());
    const [url, init] = fetched.mock.calls[0];
    expect(url).toBe(`/api/projects/p/pages/${DATABASE}/import`);
    const form = init!.body as FormData;
    expect((form.get("file") as File).name).toBe("table.csv");
    expect(JSON.parse(form.get("options") as string)).toMatchObject({
      sourceId: "table.csv", revision: 3, columns: [{ name: "Name", type: "title" }],
    });
  });

  it("reports the server's reason", async () => {
    vi.stubGlobal("fetch", async () => new Response('{"error":"Too many"}', { status: 429 }));
    await expect(importTable(target, plan())).rejects.toThrow("Too many");
    vi.stubGlobal("fetch", async () => new Response("", { status: 500 }));
    await expect(importTable(target, plan())).rejects.toThrow("importFailed");
  });
});

describe("the table in the page", () => {
  it("is the block whose handle was clicked", () => {
    const content = `Before\n\n${TABLE}`;
    expect(selectedTable(editorAt(content))).not.toBeNull();
    expect(selectedTable(editorAt(content, "paragraph"))).toBeNull();
  });

  it("is read as text, with its links, mentions and line breaks", () => {
    const editor = editorAt(
      `| Name | Note |\n| --- | --- |\n| [Desk](https://example.com/desk) | see [@Ada](mention:member/${MEMBER})<br>**now** |`
    );
    const { headers, rows } = tableText(editor, selectedTable(editor)!);
    expect(headers).toEqual(["Name", "Note"]);
    expect(rows[0][0]).toBe("Desk (https://example.com/desk)");
    expect(rows[0][1]).toBe(`see [@](mention:member/${MEMBER})\nnow`);
  });

  it("keeps a secret's name out of the titles, which take the name shown elsewhere (MIN-1277)", () => {
    const editor = editorAt(`| [@Canary](mention:secret/${MEMBER}) | Note |\n| --- | --- |\n| [@Canary](mention:secret/${MEMBER}) | x |`);
    const { headers, rows } = tableText(editor, selectedTable(editor)!);
    expect([headers[0], rows[0][0]]).toEqual(["@Secret", "@Secret"]);
  });

  it("names the database after the heading above it", () => {
    const editor = editorAt(`# First\n\n## Budget\n\nText\n\n${TABLE}\n\n# After`);
    expect(headingAbove(editor.state.doc, selectedTable(editor)!.pos)).toBe("Budget");
  });

  it("gives its place to the link, and undo brings it back", () => {
    const editor = editorAt(`Before\n\n${TABLE}\n\nAfter`);
    const blockId = "0a1b2c3d-1111-4222-8333-444455556666";
    editor.view.dispatch(editor.state.tr.setNodeAttribute(selectedTable(editor)!.pos, "blockId", blockId));
    expect(linkDatabase(editor, selectedTable(editor)!, DATABASE)).toBe(true);
    expect(editor.state.doc.child(1).attrs.blockId).toBe(blockId);
    const text = markdown(editor);
    expect(text).not.toContain("Desk");
    expect(text).toMatch(new RegExp(`^Before\\n\\n.*${DATABASE}.*\\n\\nAfter$`));
    editor.commands.undo();
    expect(markdown(editor)).toContain("| Desk | 120 |");
  });

  it("stays when it was edited during the conversion", () => {
    const editor = editorAt(`${TABLE}\n\nAfter`);
    const before = selectedTable(editor)!;
    let at = 0;
    editor.state.doc.descendants((node, pos) => { if (node.text === "Desk") at = pos; });
    editor.view.dispatch(editor.state.tr.insertText("New ", at));
    linkDatabase(editor, before, DATABASE);
    const text = markdown(editor);
    expect(text).toContain("New Desk");
    expect(text.indexOf(DATABASE)).toBeGreaterThan(text.indexOf("120"));
    expect(text.indexOf(DATABASE)).toBeLessThan(text.indexOf("After"));
  });
});
