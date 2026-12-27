// @vitest-environment jsdom

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { BUBBLE_MAX_HEIGHT, ClampedBubble } from "./clamped-bubble";

vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));

let root: Root;
let host: HTMLElement;
beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  host = document.createElement("div");
  root = createRoot(host);
});
afterEach(async () => {
  await act(async () => root.unmount());
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

async function render(height: number) {
  vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(height);
  await act(async () => root.render(<ClampedBubble>Long text</ClampedBubble>));
}

it("leaves a message that fits, or barely overflows, whole", async () => {
  await render(BUBBLE_MAX_HEIGHT + 20);
  expect(host.querySelector("button")).toBeNull();
});

it("folds a long message, and unfolds it on demand", async () => {
  await render(2_000);
  const button = host.querySelector("button")!;
  const box = host.firstElementChild as HTMLElement;
  expect(box.style.maxHeight).toBe(`${BUBBLE_MAX_HEIGHT}px`);
  expect(button.textContent).toBe("showMore");
  await act(async () => button.click());
  expect(box.style.maxHeight).toBe("");
  expect(button.getAttribute("aria-expanded")).toBe("true");
  await act(async () => button.click());
  expect(box.style.maxHeight).toBe(`${BUBBLE_MAX_HEIGHT}px`);
});
