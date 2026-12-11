// @vitest-environment jsdom
// With tickets selected, the field keys act on the selection even when no
// card is under the pointer; a hovered card still takes them first.
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { useIssueFieldShortcuts } from "@/components/issue-field-shortcuts";
import { acquireSelectionKeys } from "@/lib/keyboard/selection-keys";

let container: HTMLDivElement;
let root: Root;
let release: (() => void) | null = null;

function Card({ name, selected }: { name: string; selected: boolean }) {
  const { containerProps, menuState } = useIssueFieldShortcuts(true, undefined, undefined, selected);
  return <div {...containerProps} data-testid={name} data-field={menuState?.field ?? ""} />;
}

const field = (name: string) =>
  container.querySelector(`[data-testid="${name}"]`)!.getAttribute("data-field");

const nativeMatches = Element.prototype.matches;
function hover(name: string | null) {
  vi.spyOn(Element.prototype, "matches").mockImplementation(function (this: Element, selector: string) {
    if (selector !== ":hover") return nativeMatches.call(this, selector);
    return name !== null && this.getAttribute("data-testid") === name;
  });
}

function press(key: string, target: EventTarget = document.body, init: KeyboardEventInit = {}) {
  const event = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...init });
  act(() => {
    target.dispatchEvent(event);
  });
  return event;
}

beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  // jsdom lays nothing out: every card counts as shown.
  Element.prototype.checkVisibility = () => true;
  Element.prototype.scrollIntoView = () => {};
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
  act(() =>
    root.render(
      <>
        <Card name="plain" selected={false} />
        <Card name="first" selected />
        <Card name="second" selected />
      </>,
    ),
  );
});

afterEach(() => {
  release?.();
  release = null;
  vi.restoreAllMocks();
  act(() => root.unmount());
  container.remove();
});

it("opens the picker on the first selected card when no card is hovered", () => {
  release = acquireSelectionKeys();
  hover(null);
  expect(press("p").defaultPrevented).toBe(true);
  expect(field("first")).toBe("priority");
  expect(field("second")).toBe("");
  expect(field("plain")).toBe("");
});

it("leaves the hovered card in charge", () => {
  release = acquireSelectionKeys();
  hover("plain");
  // The hovered card anchors its picker at the pointer's last position.
  act(() => {
    container.querySelector('[data-testid="plain"]')!.dispatchEvent(
      new MouseEvent("mousemove", { bubbles: true, clientX: 10, clientY: 10 }),
    );
  });
  press("s");
  expect(field("plain")).toBe("status");
  expect(field("first")).toBe("");
});

it("does nothing without a selection, while typing or with a modifier", () => {
  hover(null);
  expect(press("p").defaultPrevented).toBe(false);
  release = acquireSelectionKeys();
  const input = document.createElement("input");
  document.body.append(input);
  expect(press("p", input).defaultPrevented).toBe(false);
  input.remove();
  expect(press("P", document.body, { shiftKey: true }).defaultPrevented).toBe(false);
  expect(field("first")).toBe("");
});
