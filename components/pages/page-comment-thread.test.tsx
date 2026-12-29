// @vitest-environment jsdom
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import type { Editor } from "@tiptap/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { Popover, PopoverContent } from "@/components/ui/popover";
import { BLOCK_ID_ATTRIBUTE } from "@/components/pages/blocks/types";
import { COMMENTED_PASSAGE_CLASS } from "@/components/pages/block-comments";
import { PassageAnchor } from "./page-comment-thread";

vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key, useLocale: () => "en" }));

const BLOCK_ID = "block-1";
/** Where the passage is drawn, by the element that draws it. */
const boxes = new WeakMap<Element, DOMRect>();

function drawBlock(root: HTMLElement, left: number) {
  root.innerHTML = `<p><span class="${COMMENTED_PASSAGE_CLASS}">passage</span></p>`;
  boxes.set(root.querySelector("span")!, new DOMRect(left, 40, 60, 20));
}

function mount() {
  const listeners = new Set<() => void>();
  const pane = document.createElement("div");
  pane.style.overflowY = "auto";
  const root = document.createElement("div");
  pane.append(root);
  drawBlock(root, 100);
  const host = document.createElement("div");
  document.body.append(pane, host);
  const editor = {
    isDestroyed: false,
    // The document holds the one block, as long as the page still draws it.
    state: {
      doc: {
        descendants: (visit: (node: unknown, pos: number) => void) => {
          if (root.firstChild) visit({ attrs: { [BLOCK_ID_ATTRIBUTE]: BLOCK_ID } }, 0);
        },
      },
    },
    view: { dom: root, nodeDOM: () => root.firstChild },
    on: (_event: string, listener: () => void) => listeners.add(listener),
    off: (_event: string, listener: () => void) => listeners.delete(listener),
  } as unknown as Editor;
  return {
    root,
    listeners,
    react: createRoot(host),
    transaction: () => listeners.forEach((listener) => listener()),
    tree: (
      <Popover open>
        <PassageAnchor editor={editor} blockId={BLOCK_ID} />
        <PopoverContent side="bottom" align="start" avoidCollisions={false}>Thread</PopoverContent>
      </Popover>
    ),
  };
}

const left = () =>
  /translate\((-?[\d.]+)px/.exec(
    document.querySelector<HTMLElement>("[data-radix-popper-content-wrapper]")!.style.transform,
  )?.[1];
const settle = () => act(async () => { await vi.advanceTimersByTimeAsync(100); });

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "requestAnimationFrame", "cancelAnimationFrame"] });
  vi.stubGlobal("React", React);
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  const measure = Element.prototype.getBoundingClientRect;
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
    return boxes.get(this) ?? measure.call(this);
  });
});

afterEach(() => {
  document.body.innerHTML = "";
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it("follows a passage pushed along its line, and a block drawn again", async () => {
  const page = mount();
  await act(async () => page.react.render(page.tree));
  await settle();
  expect(left()).toBe("100");

  boxes.set(page.root.querySelector("span")!, new DOMRect(148, 40, 60, 20));
  page.transaction();
  await settle();
  expect(left()).toBe("148");

  drawBlock(page.root, 220);
  page.transaction();
  await settle();
  expect(left()).toBe("220");

  await act(async () => page.react.unmount());
});

it("places the thread in the frame that draws the keystroke", async () => {
  const page = mount();
  await act(async () => page.react.render(page.tree));
  await settle();
  boxes.set(page.root.querySelector("span")!, new DOMRect(148, 40, 60, 20));
  page.transaction();
  vi.advanceTimersToNextFrame();
  for (let i = 0; i < 20; i++) await Promise.resolve();
  expect(left()).toBe("148");
  await act(async () => page.react.unmount());
});

it("stays where it was when the block leaves the page", async () => {
  const page = mount();
  await act(async () => page.react.render(page.tree));
  await settle();
  page.root.innerHTML = "";
  page.transaction();
  await settle();
  expect(left()).toBe("100");
  await act(async () => page.react.unmount());
});

it("asks for no frame while nothing moves, and lets go when it closes", async () => {
  const page = mount();
  await act(async () => page.react.render(page.tree));
  await settle();
  const frames = vi.spyOn(window, "requestAnimationFrame");
  await act(async () => { await vi.advanceTimersByTimeAsync(5_000); });
  expect(frames).not.toHaveBeenCalled();
  expect(page.listeners.size).toBe(1);
  await act(async () => page.react.unmount());
  expect(page.listeners.size).toBe(0);
});
