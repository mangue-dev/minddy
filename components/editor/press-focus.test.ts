// @vitest-environment jsdom
//
// The press that brings the focus back to an editor (press-focus.ts). jsdom
// neither scrolls nor lays out: what is checked is the native caret WebKit
// reads when it takes the focus.
import { afterEach, expect, it, vi } from "vitest";
import { Editor } from "@tiptap/core";
import { pageExtensions } from "@/components/pages/page-extensions";
import { PressFocus, placeCaretBeforeFocus } from "./press-focus";

let editor: Editor | null = null;
afterEach(() => {
  editor?.destroy();
  editor = null;
  vi.restoreAllMocks();
  document.body.innerHTML = "";
});

/** An editor without focus, and a press that lands in its second paragraph. */
function mount() {
  const e = (editor = new Editor({
    element: document.body.appendChild(document.createElement("div")),
    content: "<p>First</p><p>Second</p>",
    extensions: pageExtensions({ headless: true, blocks: "page" }),
  }));
  vi.spyOn(e.view, "posAtCoords").mockReturnValue({ pos: 10, inside: 7, affinity: 1 });
  document.getSelection()!.removeAllRanges();
  return e;
}

const caret = () => {
  const native = document.getSelection()!;
  return native.anchorNode ? [native.anchorNode.textContent, native.anchorOffset] : null;
};
const press = (button = 0) => new MouseEvent("mousedown", { button });

it("moves the native caret from its old place to where the press lands", () => {
  const e = mount();
  document.getSelection()!.collapse(e.view.dom.querySelector("p")!.firstChild, 1);
  vi.spyOn(e.view, "hasFocus").mockReturnValue(false);
  placeCaretBeforeFocus(e.view, press());
  expect(caret()).toEqual(["Second", 2]);
});

it("does nothing in a focused editor, nor for another button", () => {
  const e = mount();
  placeCaretBeforeFocus(e.view, press(2));
  expect(caret()).toBeNull();
  vi.spyOn(e.view, "hasFocus").mockReturnValue(true);
  placeCaretBeforeFocus(e.view, press());
  expect(caret()).toBeNull();
});

it("runs in WebKit only", () => {
  const plugins = (vendor: string) => {
    vi.spyOn(navigator, "vendor", "get").mockReturnValue(vendor);
    const e = new Editor({ extensions: [...pageExtensions({ headless: true, blocks: "page" }), PressFocus] });
    const keys = e.state.plugins.map((plugin) => (plugin as unknown as { key: string }).key);
    e.destroy();
    return keys.some((key) => key.startsWith("pressFocus$"));
  };
  expect(plugins("Apple Computer, Inc.")).toBe(true);
  expect(plugins("Google Inc.")).toBe(false);
});
