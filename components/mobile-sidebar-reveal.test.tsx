// @vitest-environment jsdom
import { act, useRef, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { MobileSidebarReveal } from "./mobile-sidebar-reveal";

const layout = vi.hoisted(() => ({ mobile: true }));
vi.mock("@/lib/use-mobile-layout", () => ({ useMobileLayout: () => layout.mobile }));
vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));

const WIDTH = 320;
let host: HTMLDivElement;
let root: Root;
const followed = vi.fn();

function Demo() {
  const [open, setOpen] = useState(false);
  const anchor = useRef<HTMLElement>(null);
  const focus = useRef<HTMLElement>(null);
  return <div className="app-shell">
    <button data-mobile-menu-trigger onClick={() => setOpen(true)}>Menu</button>
    <a data-link onClick={followed}>Link</a>
    <nav ref={anchor} />
    <MobileSidebarReveal open={open} onOpenChange={setOpen} anchor={anchor} focusTarget={focus} label="Navigation">
      <aside ref={focus} tabIndex={-1}><button data-first>First</button><button data-last>Last</button></aside>
    </MobileSidebarReveal>
  </div>;
}

beforeEach(async () => {
  layout.mobile = true;
  followed.mockClear();
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(WIDTH);
  // jsdom lays nothing out: every control counts as visible.
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 100, 40));
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  await act(() => root.render(<Demo />));
});
afterEach(async () => {
  await act(() => root.unmount());
  host.remove();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const page = () => host.querySelector<HTMLElement>(".app-shell")!;
const isOpen = () => page().hasAttribute("data-mobile-sidebar-open");
const at = (x: number, y = 200, identifier = 1) => ({ identifier, clientX: x, clientY: y });

async function touch(selector: string, type: string, x: number, y?: number, fingers = 1) {
  const event = new Event(type, { bubbles: true, cancelable: true });
  const points = Array.from({ length: fingers }, (_, index) => at(x, y, index + 1));
  Object.defineProperties(event, { touches: { value: type === "touchend" ? [] : points }, changedTouches: { value: points } });
  await act(() => { host.querySelector(selector)!.dispatchEvent(event); });
  return event;
}
async function swipe(selector: string, from: number, to: number) {
  await touch(selector, "touchstart", from);
  await touch(selector, "touchmove", from + Math.sign(to - from) * 10);
  await touch(selector, "touchmove", to);
  await touch(selector, "touchend", to);
}

it("slides the page aside from its menu button, out of reach, and hands the focus over and back", async () => {
  await act(() => host.querySelector<HTMLButtonElement>("[data-mobile-menu-trigger]")!.click());
  expect(isOpen()).toBe(true);
  expect(page().inert).toBe(true);
  expect(host.querySelector('[role="dialog"]')?.getAttribute("aria-label")).toBe("Navigation");
  expect(document.activeElement?.tagName).toBe("ASIDE");
  await act(() => { document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true })); });
  expect(isOpen()).toBe(false);
  expect(page().inert).toBe(false);
  expect(document.activeElement?.hasAttribute("data-mobile-menu-trigger")).toBe(true);
});

it("keeps Tab inside the open sidebar", async () => {
  await act(() => host.querySelector<HTMLButtonElement>("[data-mobile-menu-trigger]")!.click());
  const first = host.querySelector<HTMLElement>("[data-first]")!;
  const last = host.querySelector<HTMLElement>("[data-last]")!;
  // The page beside it is the dismiss control, out of the Tab order.
  last.focus();
  await act(() => { last.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", bubbles: true, cancelable: true })); });
  expect(document.activeElement).toBe(first);
  await act(() => { first.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", shiftKey: true, bubbles: true, cancelable: true })); });
  expect(document.activeElement).toBe(last);
});

it("follows a swipe to the right, opens, and closes by a swipe back or a tap on the page", async () => {
  await touch("[data-link]", "touchstart", 100);
  await touch("[data-link]", "touchmove", 110);
  const move = await touch("[data-link]", "touchmove", 210);
  // The page follows the finger and its lists do not scroll meanwhile.
  expect(page().style.transform).toBe("translate3d(100px, 0px, 0px)");
  expect(move.defaultPrevented).toBe(true);
  await touch("[data-link]", "touchmove", 330);
  await touch("[data-link]", "touchend", 330);
  expect(isOpen()).toBe(true);
  expect(page().style.transform).toBe("");
  // The click that ends the swipe does not follow the link under the finger.
  await act(() => host.querySelector<HTMLElement>("[data-link]")!.click());
  expect(followed).not.toHaveBeenCalled();
  await swipe("[data-first]", 300, 20);
  expect(isOpen()).toBe(false);
  await swipe("[data-link]", 60, 380);
  expect(isOpen()).toBe(true);
  await touch("[data-mobile-sidebar-dismiss]", "touchstart", 350);
  await act(() => host.querySelector<HTMLElement>("[data-mobile-sidebar-dismiss]")!.click());
  expect(isOpen()).toBe(false);
});

it("ignores vertical moves, swipes to the left and a second finger", async () => {
  await touch("[data-link]", "touchstart", 100);
  const scroll = await touch("[data-link]", "touchmove", 105, 320);
  await touch("[data-link]", "touchend", 105, 320);
  expect(scroll.defaultPrevented).toBe(false);
  await swipe("[data-link]", 300, 40);
  expect(isOpen()).toBe(false);
  await touch("[data-link]", "touchstart", 60);
  await touch("[data-link]", "touchmove", 70);
  await touch("[data-link]", "touchmove", 300);
  await touch("[data-link]", "touchstart", 300, 200, 2);
  expect(page().style.transform).toBe("");
  await touch("[data-link]", "touchend", 300);
  expect(isOpen()).toBe(false);
});

it("stays out of the desktop layout", async () => {
  layout.mobile = false;
  await act(() => root.render(<Demo />));
  expect(host.querySelector("[data-mobile-sidebar-reveal]")).toBeNull();
});
