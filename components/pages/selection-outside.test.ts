// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { pressedOutsideEditor } from "@/components/pages/selection-outside";

/** An issue's panel, itself a dialog, with its editor; `floating` is beside it. */
function screen(floating = "") {
  document.body.innerHTML = `
    <div role="dialog" id="panel">
      <div class="page-editor"><button id="handle"></button><div id="editor"><p id="text"></p></div></div>
      <button id="status"></button>
    </div>${floating}`;
  const at = (id: string) => document.getElementById(id)!;
  return (id: string) => pressedOutsideEditor(at(id), at("editor"));
}

afterEach(() => document.body.replaceChildren());

describe("pressedOutsideEditor", () => {
  it("counts the rest of the panel around the editor as outside, not its own handles", () => {
    const outside = screen();
    expect(outside("status")).toBe(true);
    expect(outside("text")).toBe(false);
    expect(outside("handle")).toBe(false);
  });

  it.each([
    ["a menu", `<div role="menu"><button id="target"></button></div>`],
    ["a dialog", `<div role="dialog"><button id="target"></button></div>`],
    // The confirmation that deletes a table's column acts on the selected one.
    ["a confirmation", `<div role="alertdialog"><button id="target"></button></div>`],
    ["the scrim of a confirmation", `<div data-slot="alert-dialog-overlay" id="target"></div>`],
  ])("keeps the selection for a press in %s the editor opened", (_, floating) => {
    expect(screen(floating)("target")).toBe(false);
  });
});
