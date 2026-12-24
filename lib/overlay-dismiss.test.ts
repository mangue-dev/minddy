// @vitest-environment jsdom
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { ignoreRepeatedPress, isRepeatedPress, listenOutsideClick, oncePerPress } from "./overlay-dismiss";

let content: HTMLElement;
let outside: HTMLElement;
let stop: () => void;
let onOutside: ReturnType<typeof vi.fn<(event: MouseEvent) => void>>;

function press(target: Element) {
  target.dispatchEvent(new Event("pointerdown", { bubbles: true }));
  target.dispatchEvent(new MouseEvent("click", { bubbles: true }));
}

beforeEach(() => {
  document.body.innerHTML = `
    <div data-slot="dialog-content"><p id="in-dialog"></p></div>
    <button id="trigger" aria-controls="pop"><span id="trigger-label"></span></button>
    <div id="outside"></div>
    <div data-slot="popover-content" id="pop"><span id="inside"></span></div>
    <div data-slot="popover-content" id="above"><span id="in-above"></span></div>`;
  content = document.getElementById("pop")!;
  outside = document.getElementById("outside")!;
  onOutside = vi.fn<(event: MouseEvent) => void>();
  stop = listenOutsideClick(content, onOutside);
});
afterEach(() => stop());

describe("listenOutsideClick", () => {
  it("reports a press outside the popover", () => {
    press(outside);
    expect(onOutside).toHaveBeenCalledTimes(1);
  });

  it("reports it even when the page stops the click", () => {
    outside.addEventListener("click", (event) => event.stopPropagation());
    outside.addEventListener("pointerdown", (event) => event.stopPropagation());
    press(outside);
    expect(onOutside).toHaveBeenCalledTimes(1);
  });

  it("ignores the popover itself, its trigger and a layer opened above it", () => {
    press(document.getElementById("inside")!);
    press(document.getElementById("trigger-label")!);
    press(document.getElementById("in-above")!);
    expect(onOutside).not.toHaveBeenCalled();
  });

  it("leaves the popover open when the press dismisses a list it opened", () => {
    const list = document.createElement("div");
    list.setAttribute("data-slot", "select-content");
    list.setAttribute("data-state", "open");
    // jsdom lays nothing out: say the list is on screen.
    list.checkVisibility = () => true;
    document.body.appendChild(list);
    press(outside);
    expect(onOutside).not.toHaveBeenCalled();
    // The list is gone: the next press outside closes the popover.
    list.remove();
    press(outside);
    expect(onOutside).toHaveBeenCalledTimes(1);
  });

  it("still closes when a list is open under the popover, not above it", () => {
    const below = document.createElement("div");
    below.setAttribute("data-slot", "dropdown-menu-content");
    below.setAttribute("data-state", "open");
    below.checkVisibility = () => true;
    document.body.insertBefore(below, content);
    press(outside);
    expect(onOutside).toHaveBeenCalledTimes(1);
  });

  it("closes on a click elsewhere in a dialog below it", () => {
    press(document.getElementById("in-dialog")!);
    expect(onOutside).toHaveBeenCalledTimes(1);
  });

  it("ignores a press begun in the popover that a nested list ends on the page", () => {
    // A select opened inside covers its trigger: the click lands on `body`.
    document.getElementById("inside")!.dispatchEvent(new Event("pointerdown", { bubbles: true }));
    document.body.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    document.getElementById("in-above")!.dispatchEvent(new Event("pointerdown", { bubbles: true }));
    document.body.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    expect(onOutside).not.toHaveBeenCalled();
    press(outside);
    expect(onOutside).toHaveBeenCalledTimes(1);
  });

  it("ignores the click that ends the press which opened it", () => {
    outside.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    expect(onOutside).not.toHaveBeenCalled();
  });
});

describe("the second press of a double-click (MIN-1297)", () => {
  // One clock for them all: each test starts far from the presses of the last.
  beforeAll(() => vi.useFakeTimers({ toFake: ["performance"] }));
  beforeEach(() => vi.advanceTimersByTime(5_000));
  afterAll(() => vi.useRealTimers());

  /** A press as a browser reports it, with the click that ends it. */
  const pointerPress = (at: { x?: number; y?: number; pointerType?: string; button?: number } = {}) => {
    const init = { bubbles: true, clientX: at.x ?? 100, clientY: at.y ?? 100, button: at.button ?? 0 };
    const down = Object.assign(new MouseEvent("pointerdown", init), { pointerType: at.pointerType ?? "mouse" });
    outside.dispatchEvent(down);
    return { down, click: new MouseEvent("click", { ...init, detail: 1 }) };
  };

  it("is a press soon after the first one, in the same place", () => {
    expect(isRepeatedPress(pointerPress().down)).toBe(false);
    vi.advanceTimersByTime(200);
    expect(isRepeatedPress(pointerPress({ x: 104 }).down)).toBe(true);
    // Half a second after the first press, a click counts again.
    vi.advanceTimersByTime(350);
    expect(isRepeatedPress(pointerPress().down)).toBe(false);
  });

  it("is not a press elsewhere, except as far as a finger wanders", () => {
    pointerPress();
    expect(isRepeatedPress(pointerPress({ x: 118, pointerType: "touch" }).down)).toBe(true);
    expect(isRepeatedPress(pointerPress({ x: 118 }).down)).toBe(false);
  });

  it("never swallows a click from the keyboard, nor a right-click", () => {
    pointerPress();
    expect(isRepeatedPress(pointerPress({ button: 2 }).down)).toBe(false);
    pointerPress();
    expect(isRepeatedPress(new MouseEvent("click", { detail: 0 }))).toBe(false);
  });

  it("toggles once", () => {
    const toggle = vi.fn();
    const onClick = oncePerPress<{ nativeEvent: Event }>(toggle);
    onClick({ nativeEvent: pointerPress().click });
    onClick({ nativeEvent: pointerPress().click });
    expect(toggle).toHaveBeenCalledOnce();
  });

  it("leaves open the overlay and the popover that the first press opened", () => {
    const caller = vi.fn();
    const dismissed = (originalEvent: Event) => {
      const event = new CustomEvent("dismiss", { cancelable: true, detail: { originalEvent } });
      ignoreRepeatedPress(caller)(event);
      return !event.defaultPrevented;
    };
    pointerPress();
    const second = pointerPress();
    outside.dispatchEvent(second.click);
    expect(dismissed(second.down)).toBe(false);
    expect(caller).toHaveBeenCalledOnce();
    // The popover was listening for the second press only: the first opened it.
    expect(onOutside).toHaveBeenCalledTimes(0);

    vi.advanceTimersByTime(600);
    const later = pointerPress();
    outside.dispatchEvent(later.click);
    expect(dismissed(later.down)).toBe(true);
    expect(onOutside).toHaveBeenCalledOnce();
  });
});
