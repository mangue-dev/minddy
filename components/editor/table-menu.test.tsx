// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { Editor } from "@tiptap/core";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import en from "@/messages/en.json";
import { TableMenu } from "@/components/editor/table-menu";
import { pageExtensions } from "@/components/pages/page-extensions";
import { TooltipProvider } from "@/components/ui/tooltip";

const TABLE = "| A | B |\n| --- | --- |\n| 1 | 2 |";

let root: Root;
let host: HTMLDivElement;
let editor: Editor;

beforeEach(async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  // jsdom lays nothing out: ProseMirror measures the caret to scroll to it.
  Range.prototype.getClientRects = () => [] as unknown as DOMRectList;
  Range.prototype.getBoundingClientRect = () => new DOMRect();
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
      <TooltipProvider><TableMenu editor={editor} /></TooltipProvider>
    </NextIntlClientProvider>
  ));
});

afterEach(async () => {
  await act(async () => root.unmount());
  editor.destroy();
  document.body.replaceChildren();
  vi.unstubAllGlobals();
});

const markdown = () =>
  (editor.storage as unknown as { markdown: { getMarkdown(): string } }).markdown.getMarkdown();
const button = () => host.querySelector<HTMLButtonElement>('button[aria-label="Table options"]');

async function caretIn(text: string): Promise<void> {
  let at = 0;
  editor.state.doc.descendants((node, pos) => { if (node.text === text) at = pos; });
  await act(async () => {
    editor.view.dom.focus();
    editor.commands.setTextSelection(at + 1);
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}

async function choose(label: string): Promise<void> {
  const items = () => [...document.querySelectorAll<HTMLElement>('[data-state="open"] [role^="menuitem"]')];
  // The menu used just before gives the focus back on the next frames; the
  // focus leaving a menu closes it.
  await act(async () => {
    for (let frame = 0; frame < 3; frame += 1) await new Promise(requestAnimationFrame);
  });
  await act(async () => {
    editor.view.dom.dispatchEvent(new KeyboardEvent("keydown", { key: "F10", altKey: true, bubbles: true }));
  });
  const item = await vi.waitFor(() => {
    const found = items().find((element) => element.textContent?.includes(label));
    if (!found) throw new Error(`no menu item ${label}`);
    return found;
  });
  await act(async () => item.click());
}

it("shows its button only while the caret is in a table", async () => {
  expect(button()).toBeNull();
  await caretIn("1");
  expect(button()).not.toBeNull();
  await caretIn("After");
  expect(button()).toBeNull();
});

it.each([
  ["Insert row above", "| A | B |\n| --- | --- |\n| | |\n| 1 | 2 |"],
  ["Insert row below", "| A | B |\n| --- | --- |\n| 1 | 2 |\n| | |"],
  ["Insert column left", "| | A | B |\n| --- | --- | --- |\n| | 1 | 2 |"],
  ["Insert column right", "| A | | B |\n| --- | --- | --- |\n| 1 | | 2 |"],
  ["Align right", "| A | B |\n| ---: | --- |\n| 1 | 2 |"],
  ["Delete row", "| A | B |\n| --- | --- |"],
  ["Delete column", "| B |\n| --- |\n| 2 |"],
])("%s acts on the caret's cell", async (label, expected) => {
  await caretIn("1");
  await choose(label);
  expect(markdown()).toBe(`${expected}\n\nAfter`);
});

it("deletes the table, alone or with its last column", async () => {
  await caretIn("1");
  await choose("Delete column");
  await caretIn("2");
  await choose("Delete column");
  expect(markdown()).toBe("After");
  await act(async () => { editor.commands.undo(); });
  await act(async () => { editor.commands.undo(); });
  expect(markdown()).toContain("| 2 |");
});
