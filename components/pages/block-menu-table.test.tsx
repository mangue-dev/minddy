// @vitest-environment jsdom
//
// “Convert to database” in the block menu (MIN-1260): where it is offered,
// and what choosing it does to the table.
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { Editor } from "@tiptap/core";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { BlockSelectionExtension } from "@/components/editor/block-selection";
import { selectBlockAt } from "@/components/pages/block-actions";
import { pageExtensions } from "@/components/pages/page-extensions";
import { PagesLookupProvider, type PagesLookup } from "@/components/pages/pages-lookup";
import { BlockMenu } from "./block-menu";

vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key, useLocale: () => "en" }));
vi.mock("@/lib/use-ask-numo-about-selection", () => ({ useAskNumoAboutSelection: () => null }));
vi.mock("@/components/agent/custom-prompt-dialog", () => ({ CustomPromptDialog: () => null }));
vi.mock("@/components/mcp-agent-logo", () => ({ McpAgentLogo: () => null }));

const DATABASE = "3f2a9c81-1111-4222-8333-444455556666";
let editor: Editor;
let root: Root | undefined;

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  Range.prototype.getClientRects = () => Object.assign([], { item: () => null }) as unknown as DOMRectList;
  Range.prototype.getBoundingClientRect = () => new DOMRect();
  const element = document.body.appendChild(document.createElement("div"));
  editor = new Editor({
    element,
    content: "## Budget\n\n| Name | Cost |\n| --- | --- |\n| Desk | 120 |",
    extensions: [...pageExtensions({ trailingNode: false }), BlockSelectionExtension] as never,
  });
});
afterEach(async () => {
  await act(async () => root?.unmount());
  root = undefined;
  await act(async () => new Promise((resolve) => setTimeout(resolve, 0)));
  editor.destroy();
  document.body.replaceChildren();
  vi.unstubAllGlobals();
});

async function openMenu(block: number, lookup: Partial<PagesLookup>) {
  let pos = 0;
  editor.state.doc.forEach((_, offset, index) => { if (index === block) pos = offset; });
  selectBlockAt(editor, pos);
  const container = document.body.appendChild(document.createElement("div"));
  root = createRoot(container);
  await act(async () => root!.render(
    createElement(PagesLookupProvider, {
      value: lookup as PagesLookup,
      children: createElement(BlockMenu, { editor, open: true, onOpenChange: () => {}, children: createElement("button") } as never),
    })
  ));
}
const entry = () =>
  [...document.querySelectorAll<HTMLElement>('[role="menuitem"]')].find((item) => item.textContent === "tableToDatabase");

it("turns the table into a database named after its section, and opens it", async () => {
  const createDatabase = vi.fn(async () => DATABASE);
  const opened = vi.fn();
  await openMenu(1, { createDatabase, opened });
  await act(async () => entry()!.click());
  expect(createDatabase).toHaveBeenCalledWith({ title: "Budget", table: { headers: ["Name", "Cost"], rows: [["Desk", "120"]] } });
  expect(JSON.stringify(editor.getJSON())).not.toContain("Desk");
  expect(JSON.stringify(editor.getJSON())).toContain(DATABASE);
  expect(opened).toHaveBeenCalledWith(DATABASE);
});

it("leaves the table as it is when the database could not be made", async () => {
  await openMenu(1, { createDatabase: async () => null });
  const before = JSON.stringify(editor.getJSON());
  await act(async () => entry()!.click());
  expect(JSON.stringify(editor.getJSON())).toBe(before);
});

it("is offered on a table only, where a database can be made", async () => {
  await openMenu(0, { createDatabase: async () => null });
  expect(entry()).toBeUndefined();
  await act(async () => root!.unmount());
  await openMenu(1, {});
  expect(document.querySelector('[role="menuitem"]')).not.toBeNull();
  expect(entry()).toBeUndefined();
});
