// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { Editor } from "@tiptap/core";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import en from "@/messages/en.json";
import { TableControls } from "@/components/editor/table-controls";
import { indexAfterDrop, nearestEdge } from "@/components/editor/table-drag";
import { setColumnWidths } from "@/components/pages/table-commands";
import { pageExtensions } from "@/components/pages/page-extensions";
import { TooltipProvider } from "@/components/ui/tooltip";

const TABLE = "| A | B |\n| --- | --- |\n| 1 | 2 |";
/** Every cell is 100 by 40 in this test, from the window's corner. */
const CELL = { width: 100, height: 40 };

let root: Root;
let host: HTMLDivElement;
let editor: Editor;

class PointerEventStub extends MouseEvent {
  pointerId: number;
  pointerType: string;
  constructor(type: string, init: PointerEventInit = {}) {
    super(type, init);
    this.pointerId = init.pointerId ?? 1;
    this.pointerType = init.pointerType ?? "mouse";
  }
}

beforeEach(async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("PointerEvent", PointerEventStub);
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  // jsdom lays nothing out: ProseMirror measures the caret to scroll to it.
  Range.prototype.getClientRects = () => [] as unknown as DOMRectList;
  Range.prototype.getBoundingClientRect = () => new DOMRect();
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
    const cell = this.closest("th, td") as HTMLTableCellElement | null;
    const row = this.closest("tr") as HTMLTableRowElement | null;
    const table = this.matches(".page-table, table") && editor.view.dom.querySelector("table");
    if (cell && row) {
      return new DOMRect(cell.cellIndex * CELL.width, row.rowIndex * CELL.height, CELL.width, CELL.height);
    }
    if (row) return new DOMRect(0, row.rowIndex * CELL.height, row.cells.length * CELL.width, CELL.height);
    if (table) {
      return new DOMRect(0, 0, table.rows[0].cells.length * CELL.width, table.rows.length * CELL.height);
    }
    return new DOMRect();
  });
  host = document.createElement("div");
  document.body.append(host);
  const element = document.createElement("div");
  document.body.append(element);
  editor = new Editor({
    element,
    content: `${TABLE}\n\nAfter`,
    extensions: pageExtensions({ trailingNode: false }) as never,
  });
  root = createRoot(host);
  await act(async () => root.render(
    <NextIntlClientProvider locale="en" messages={en}>
      <TooltipProvider><TableControls editor={editor} /></TooltipProvider>
    </NextIntlClientProvider>
  ));
});

afterEach(async () => {
  await act(async () => root.unmount());
  editor.destroy();
  document.body.replaceChildren();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const markdown = () =>
  (editor.storage as unknown as { markdown: { getMarkdown(): string } }).markdown.getMarkdown();
const button = (label: string) => host.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`);
const cell = (text: string) =>
  [...editor.view.dom.querySelectorAll("th, td")].find((element) => element.textContent === text)!;

async function pointer(type: string, target: Element, init: PointerEventInit = {}): Promise<void> {
  await act(async () => {
    target.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, ...init }));
  });
}

async function click(label: string): Promise<void> {
  await act(async () => button(label)!.click());
}

async function choose(label: string): Promise<void> {
  const item = await vi.waitFor(() => {
    const found = [...document.querySelectorAll<HTMLElement>('[data-state="open"] [role^="menuitem"]')]
      .find((element) => element.textContent?.includes(label));
    if (!found) throw new Error(`no menu item ${label}`);
    return found;
  });
  await act(async () => item.click());
}

describe("where the controls are", () => {
  it("follow the pointer into a table and leave with it", async () => {
    expect(button("Column options")).toBeNull();
    await pointer("pointermove", cell("2"), { clientX: 150, clientY: 60 });
    expect(button("Column options")!.style.left).toBe("150px");
    expect(button("Row options")!.style.top).toBe("60px");
    // A thin line until the pointer is near.
    expect(host.querySelector("svg")).toBeNull();
    expect(button("Add a column")).toBeNull();
    expect(button("Add a row")).toBeNull();
    // On the way to the bar on the right, which stands outside the table.
    await pointer("pointermove", document.body, { clientX: 210, clientY: 60 });
    expect(button("Add a column")).not.toBeNull();
    expect(button("Add a row")).toBeNull();
    await pointer("pointermove", cell("A"), { clientX: 50, clientY: 5 });
    expect(button("Column options")!.querySelector("svg")).not.toBeNull();
    expect(button("Row options")!.querySelector("svg")).toBeNull();
    await pointer("pointermove", document.body, { clientX: 600, clientY: 400 });
    expect(button("Column options")).toBeNull();
  });

  it("are reached with Alt+F10 and left with Escape", async () => {
    let at = 0;
    editor.state.doc.descendants((node, pos) => { if (node.text === "1") at = pos; });
    await act(async () => {
      editor.view.dom.focus();
      editor.commands.setTextSelection(at + 1);
      editor.view.dom.dispatchEvent(new KeyboardEvent("keydown", { key: "F10", altKey: true, bubbles: true }));
      await new Promise(requestAnimationFrame);
    });
    expect(document.activeElement).toBe(button("Column options"));
    await act(async () => {
      document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    });
    expect(button("Column options")).toBeNull();
  });
});

describe("what the controls do", () => {
  it.each([
    ["Row options", "Insert row above", "| A | B |\n| --- | --- |\n| | |\n| 1 | 2 |"],
    ["Row options", "Insert row below", "| A | B |\n| --- | --- |\n| 1 | 2 |\n| | |"],
    ["Row options", "Move up", "| 1 | 2 |\n| --- | --- |\n| A | B |"],
    ["Row options", "Duplicate", "| A | B |\n| --- | --- |\n| 1 | 2 |\n| 1 | 2 |"],
    ["Row options", "Clear contents", "| A | B |\n| --- | --- |\n| | |"],
    ["Column options", "Insert column left", "| | A | B |\n| --- | --- | --- |\n| | 1 | 2 |"],
    ["Column options", "Insert column right", "| A | | B |\n| --- | --- | --- |\n| 1 | | 2 |"],
    ["Column options", "Move right", "| B | A |\n| --- | --- |\n| 2 | 1 |"],
    ["Column options", "Align right", "| A | B |\n| ---: | --- |\n| 1 | 2 |"],
  ])("%s, %s, acts on the cell under the pointer", async (handle, label, expected) => {
    await pointer("pointermove", cell("1"), { clientX: 50, clientY: 60 });
    await click(handle);
    await choose(label);
    expect(markdown()).toBe(`${expected}\n\nAfter`);
  });

  it("adds a row and a column at the end with the bars", async () => {
    await pointer("pointermove", cell("1"), { clientX: 50, clientY: 75 });
    await click("Add a row");
    await pointer("pointermove", cell("B"), { clientX: 195, clientY: 20 });
    await click("Add a column");
    expect(markdown()).toBe("| A | B | |\n| --- | --- | --- |\n| 1 | 2 | |\n| | | |\n\nAfter");
  });
});

describe("dragging a handle", () => {
  async function drag(label: string, to: { clientX: number; clientY: number }, end: "drop" | "Escape") {
    const from = { clientX: 50, clientY: 20 };
    await pointer("pointermove", cell("A"), from);
    await pointer("pointerdown", button(label)!, { ...from, button: 0, buttons: 1 });
    await pointer("pointermove", document.body, { ...to, buttons: 1 });
    expect(document.querySelector(".block-drag-line")).not.toBeNull();
    if (end === "Escape") {
      await act(async () => {
        document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
      });
    }
    await pointer("pointerup", document.body, to);
    expect(document.querySelector(".block-drag-line")).toBeNull();
    expect(document.documentElement.classList.contains("block-dragging")).toBe(false);
  }

  it("moves the column, and opens no menu", async () => {
    await drag("Column options", { clientX: 190, clientY: 20 }, "drop");
    expect(markdown()).toContain("| B | A |\n| --- | --- |\n| 2 | 1 |");
    expect(document.querySelector('[role="menu"]')).toBeNull();
  });

  it("moves the row, whose new place decides the header", async () => {
    await drag("Row options", { clientX: 5, clientY: 78 }, "drop");
    expect(markdown()).toContain("| 1 | 2 |\n| --- | --- |\n| A | B |");
  });

  it("moves nothing after Escape", async () => {
    await drag("Column options", { clientX: 190, clientY: 20 }, "Escape");
    expect(markdown()).toContain(TABLE);
  });

  it("lands on the nearest boundary, counted without the moved line", () => {
    expect(nearestEdge([0, 100, 200, 300], 160)).toBe(2);
    expect([0, 1, 2, 3].map((edge) => indexAfterDrop(1, edge))).toEqual([0, 1, 1, 2]);
  });
});

describe("deleting a row or a column", () => {
  const dialog = () => document.querySelector<HTMLElement>('[role="alertdialog"][data-state="open"]');

  async function ask(handle: string, label: string) {
    await pointer("pointermove", cell("1"), { clientX: 50, clientY: 60 });
    await click(handle);
    await choose(label);
    await vi.waitFor(() => expect(dialog()).not.toBeNull());
  }

  async function answer(label: string) {
    const found = [...dialog()!.querySelectorAll("button")].find((element) => element.textContent === label)!;
    await act(async () => found.click());
  }

  it.each([
    ["Row options", "Delete row", "Delete “1”?", "| A | B |\n| --- | --- |"],
    ["Column options", "Delete column", "Delete “A”?", "| B |\n| --- |\n| 2 |"],
  ])("%s, %s, asks first and names it", async (handle, label, title, expected) => {
    await ask(handle, label);
    expect(dialog()!.textContent).toContain(title);
    expect(markdown()).toContain(TABLE);
    await answer("Delete");
    expect(markdown()).toBe(`${expected}\n\nAfter`);
    expect(dialog()).toBeNull();
  });

  it("changes nothing once canceled", async () => {
    await ask("Column options", "Delete column");
    await answer("Cancel");
    expect(dialog()).toBeNull();
    expect(markdown()).toBe(`${TABLE}\n\nAfter`);
  });

  it("says when the table goes with its last column", async () => {
    await act(async () => { editor.commands.setContent("| A |\n| --- |\n| 1 |\n\nAfter"); });
    await ask("Column options", "Delete column");
    expect(dialog()!.textContent).toContain("the whole table is deleted");
    await answer("Delete");
    expect(markdown()).toBe("After");
  });
});

describe("dragging the bars", () => {
  const press = { clientX: 50, clientY: 90, button: 0, buttons: 1 };
  const size = () => host.querySelector('[role="status"]')?.textContent;
  const rows = () => editor.view.dom.querySelectorAll("tr").length;

  async function grab(label: string) {
    await pointer("pointermove", cell("2"), { clientX: 195, clientY: 75 });
    await pointer("pointerdown", button(label)!, press);
  }

  it("adds the rows the pointer goes through, says the size, and undoes them at once", async () => {
    await grab("Add a row");
    await pointer("pointermove", document.body, { ...press, clientY: 90 + 70 });
    expect(size()).toBe("2 × 4");
    await pointer("pointermove", document.body, { ...press, clientY: 90 + 105 });
    expect(size()).toBe("2 × 5");
    await pointer("pointerup", document.body, press);
    expect(size()).toBeUndefined();
    expect(rows()).toBe(5);
    await act(async () => { editor.commands.undo(); });
    expect(rows()).toBe(2);
    await act(async () => { editor.commands.redo(); });
    expect(rows()).toBe(5);
  });

  it("goes back through empty columns only", async () => {
    await grab("Add a column");
    await pointer("pointermove", document.body, { ...press, clientX: 50 + 112 });
    expect(size()).toBe("4 × 2");
    await pointer("pointermove", document.body, { ...press, clientX: 50 - 300 });
    expect(size()).toBe("2 × 2");
    await pointer("pointerup", document.body, press);
    expect(markdown()).toContain(TABLE);
  });

  it("changes nothing after Escape", async () => {
    await grab("Add a row");
    await pointer("pointermove", document.body, { ...press, clientY: 90 + 70 });
    await act(async () => {
      document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    });
    expect(markdown()).toContain(TABLE);
  });
});

it("keeps the table where it is scrolled when its scrollbar is marked", async () => {
  const frame = editor.view.dom.querySelector(".page-table")!;
  // What lib/scrollbar-activity.ts does as the table scrolls: read as an edit, it had the editor draw a new table.
  frame.setAttribute("data-scrollbar", "active");
  await act(async () => { await new Promise(requestAnimationFrame); });
  expect(editor.view.dom.querySelector(".page-table")).toBe(frame);
});

describe("resizing a column", () => {
  const edge = (name: string) => host.querySelector<HTMLElement>(`[role="separator"][aria-label="Resize ${name}"]`)!;
  const start = { clientX: 100, clientY: 60, button: 0, buttons: 1 };

  it("shows the width while dragging, and writes it once released", async () => {
    await pointer("pointermove", cell("1"), { clientX: 50, clientY: 60 });
    const before = markdown();
    await pointer("pointerdown", edge("A"), start);
    await pointer("pointermove", document.body, { ...start, clientX: 180 });
    await act(async () => { await new Promise(requestAnimationFrame); });
    expect(editor.view.dom.querySelector(".page-table")!.classList.contains("is-sized")).toBe(true);
    expect((cell("A") as HTMLElement).style.getPropertyValue("--column-width")).toBe("180px");
    expect(markdown()).toBe(before);
    await pointer("pointerup", document.body, start);
    expect(editor.view.dom.querySelector(".is-sized")).toBeNull();
    expect(markdown()).toBe(`<!-- column widths: 180, 100 -->\n${TABLE}\n\nAfter`);
    await act(async () => { editor.commands.undo(); });
    expect(markdown()).toBe(before);
  });

  it("keeps on screen the width of a column that was already sized", async () => {
    await act(async () => { setColumnWidths(0, [120, 90])(editor.state, editor.view.dispatch); });
    await pointer("pointermove", cell("1"), { clientX: 50, clientY: 60 });
    await pointer("pointerdown", edge("A"), start);
    await pointer("pointermove", document.body, { ...start, clientX: 180 });
    await act(async () => { await new Promise(requestAnimationFrame); });
    await act(async () => {
      document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    });
    expect(["A", "B"].map((name) => (cell(name) as HTMLElement).style.width)).toEqual(["120px", "90px"]);
  });

  it("leaves the widths alone after Escape", async () => {
    await pointer("pointermove", cell("1"), { clientX: 50, clientY: 60 });
    await pointer("pointerdown", edge("A"), start);
    await pointer("pointermove", document.body, { ...start, clientX: 180 });
    await act(async () => {
      document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    });
    expect(markdown()).toContain(TABLE);
    expect(markdown()).not.toContain("column widths");
    expect(editor.view.dom.querySelector(".is-sized")).toBeNull();
  });

  it("moves with the arrows, and a double click gives the default back", async () => {
    await pointer("pointermove", cell("1"), { clientX: 50, clientY: 60 });
    await act(async () => {
      edge("A").dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    });
    expect(markdown()).toContain("<!-- column widths: 116, 100 -->");
    await act(async () => { edge("A").dispatchEvent(new MouseEvent("dblclick", { bubbles: true })); });
    expect(markdown()).toContain("<!-- column widths: 160, 100 -->");
  });
});
