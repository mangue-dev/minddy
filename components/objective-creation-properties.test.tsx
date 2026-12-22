// @vitest-environment jsdom

import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import en from "@/messages/en.json";
import { TooltipProvider } from "@/components/ui/tooltip";
import { CATEGORY_COLORS, CATEGORY_COLOR_NAMES } from "@/lib/category-colors";
import type { Member } from "@/lib/types";

vi.mock("next-intl", () => ({
  useLocale: () => "en",
  useTranslations: (namespace: string) => (key: string) =>
    (namespace.split(".").reduce<unknown>((node, part) => (node as Record<string, unknown>)[part], en) as Record<string, string>)[key] ?? key,
}));
vi.mock("@hugeicons/react", () => ({ HugeiconsIcon: () => null }));
vi.mock("@/lib/use-mobile-layout", () => ({ useMobileLayout: () => false }));
vi.mock("@/lib/use-ordered-objectives", () => ({ useOrderedObjectives: <T,>(objectives: T[]) => objectives }));
vi.mock("@/components/user-avatar", () => ({ UserAvatar: () => null }));

import { AddObjectivePropertyMenu } from "@/components/objective-creation-properties";

const camille = { user_id: "user-camille", full_name: "Camille Roy", email: "camille@example.com" } as Member;
const handlers = {
  onOpenPicker: vi.fn(), onLeadChange: vi.fn(), onColorChange: vi.fn(),
  onRelationRequest: vi.fn(), onNameRequest: vi.fn(), onNameFocus: vi.fn(),
};

let host: HTMLDivElement;
let root: Root;

function Menu() {
  const [open, setOpen] = React.useState(false);
  return (
    <AddObjectivePropertyMenu
      {...handlers}
      open={open}
      onOpenChange={setOpen}
      groups={{ manual: ["lead", "relation"], smartFill: ["title", "targetDate", "color"] }}
      members={[camille]}
      relationKinds={["blocks", "related"]}
    />
  );
}

function key(target: Element, name: string, init: KeyboardEventInit = {}) {
  act(() => {
    target.dispatchEvent(new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true, ...init }));
  });
}
const names = () => [...document.querySelectorAll('[role="menuitem"]')].map((element) => element.querySelector(".truncate")?.textContent?.trim());
/** Finds an entry or a value and runs it, once the menu has closed. */
async function choose(query: string) {
  key(document.body, "f", { ctrlKey: true, shiftKey: true });
  const search = document.querySelector<HTMLInputElement>('[role="menu"] input')!;
  act(() => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(search, query);
    search.dispatchEvent(new Event("input", { bubbles: true }));
  });
  const first = document.querySelector<HTMLElement>('[role="menuitem"]')!;
  act(() => first.click());
  await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
}

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  // Wide viewport: submenus are Radix flyouts, not the mobile inline rows.
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: false, media: query, addEventListener: () => {}, removeEventListener: () => {},
  }));
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  Element.prototype.scrollIntoView ??= () => {};
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  act(() => root.render(<TooltipProvider><Menu /></TooltipProvider>));
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
  document.body.innerHTML = "";
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

it("lists an objective's properties under who fills them", () => {
  key(document.body, "f", { ctrlKey: true, shiftKey: true });
  expect(names()).toEqual(["Lead", "Relations", "Title", "Target date", "Color"]);
  const text = document.querySelector('[role="menu"]')!.textContent!;
  expect(text.indexOf(en.IssueUI.addPropertyManualGroup)).toBeLessThan(text.indexOf("Lead"));
  expect(text.indexOf(en.IssueUI.addPropertySmartFillGroup)).toBeGreaterThan(text.indexOf("Relations"));
});

it("sets a lead or a color found by name", async () => {
  await choose("camille");
  expect(handlers.onLeadChange).toHaveBeenCalledWith("user-camille");
  await choose("green");
  const green = CATEGORY_COLORS.find((hex) => CATEGORY_COLOR_NAMES[hex] === "green");
  expect(handlers.onColorChange).toHaveBeenCalledWith(green);
});

it("opens the target date's own picker, and a relation type's targets", async () => {
  await choose("target date");
  expect(handlers.onOpenPicker).toHaveBeenCalledWith("targetDate");
  await choose(en.Relations.blocks);
  expect(handlers.onRelationRequest).toHaveBeenCalledWith("blocks");
});
