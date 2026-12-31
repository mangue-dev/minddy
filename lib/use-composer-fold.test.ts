// @vitest-environment jsdom

import { act, createElement, useRef } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { composerWraps, createFoldGuard, useComposerFold } from "./use-composer-fold";

const card = { expanded: true, blocks: 1, multiLine: false, rowRoom: 100 };

describe("composerWraps", () => {
  it("leaves the row once the text takes a second line", () => {
    expect(composerWraps({ ...card, expanded: false, multiLine: false, lineWidth: 0 })).toBe(false);
    expect(composerWraps({ ...card, expanded: false, multiLine: true, lineWidth: 0 })).toBe(true);
  });

  it("keeps the card while the text has several blocks", () => {
    expect(composerWraps({ ...card, blocks: 2, lineWidth: 10 })).toBe(true);
  });

  it("keeps the card while short lines are broken with Shift+Enter", () => {
    expect(composerWraps({ ...card, multiLine: true, lineWidth: 10 })).toBe(true);
  });

  it("folds back only when the line fits the row with room to spare", () => {
    expect(composerWraps({ ...card, lineWidth: 90 })).toBe(false);
    // At the edge of the row the card stays: folding there would wrap the
    // line again and switch layouts in a loop.
    expect(composerWraps({ ...card, lineWidth: 97 })).toBe(true);
    expect(composerWraps({ ...card, lineWidth: 100 })).toBe(true);
  });

  it("lets the height decide when the line has no inline content", () => {
    expect(composerWraps({ ...card, lineWidth: 0, multiLine: true })).toBe(true);
    expect(composerWraps({ ...card, lineWidth: 0, multiLine: false })).toBe(false);
  });
});

describe("createFoldGuard", () => {
  it("does not retry a fold the row refused until the text or its room changes", () => {
    const guard = createFoldGuard();
    expect(guard.card(false, "300:hello")).toBe(false);
    guard.row(true);
    expect(guard.card(false, "300:hello")).toBe(true);
    expect(guard.card(false, "320:hello")).toBe(false);
  });

  it("folds the same text again when the row had kept it", () => {
    const guard = createFoldGuard();
    expect(guard.card(false, "300:hello")).toBe(false);
    guard.row(false);
    // A longer text wraps, then the same text comes back.
    guard.row(true);
    expect(guard.card(true, "300:hello you")).toBe(true);
    expect(guard.card(false, "300:hello")).toBe(false);
  });
});

describe("useComposerFold", () => {
  let root: Root;
  let container: HTMLDivElement;
  /** What the row and the card each measure, by the text they hold. */
  const measures = { rowHeight: 20, lineWidth: 50 };

  function Composer({ value }: { value: string }) {
    const gridRef = useRef<HTMLDivElement>(null);
    const textRef = useRef<HTMLDivElement>(null);
    const expanded = useComposerFold({ gridRef, textRef, controlRefs: [], value });
    return createElement("div", { ref: gridRef, "data-layout": expanded ? "card" : "row" },
      createElement("div", { ref: textRef },
        createElement("div", { contentEditable: true, suppressContentEditableWarning: true },
          createElement("p", null, value))));
  }

  const layout = () => container.querySelector("[data-layout]")?.getAttribute("data-layout");
  const render = (value: string) => act(async () => { root.render(createElement(Composer, { value })); });

  beforeEach(() => {
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
    vi.stubGlobal("ResizeObserver", class {
      observe() {}
      unobserve() {}
      disconnect() {}
    });
    vi.spyOn(window, "getComputedStyle").mockReturnValue({
      lineHeight: "20px", paddingLeft: "0px", paddingRight: "0px",
    } as CSSStyleDeclaration);
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(300);
    vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockImplementation(() =>
      layout() === "row" ? measures.rowHeight : 20);
    Range.prototype.getBoundingClientRect = () => ({ width: measures.lineWidth }) as DOMRect;
    container = document.createElement("div");
    document.body.append(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("settles on the card when the row wraps a text the card says would fit", async () => {
    Object.assign(measures, { rowHeight: 40, lineWidth: 50 });
    await render("Thanks.");
    expect(layout()).toBe("card");
    // The next text fits both: the composer folds back.
    measures.rowHeight = 20;
    await render("Thanks");
    expect(layout()).toBe("row");
  });
});
