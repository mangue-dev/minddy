// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { listenForToastWheelSwipe } from "./toast-wheel-swipe";

let toast: HTMLElement;
let stop: () => void;
const closed = vi.fn();

/** Two fingers moving down by `down` pixels, with natural scrolling. */
const move = (down: number, init: WheelEventInit = {}) => {
  const event = new WheelEvent("wheel", { deltaY: -down, bubbles: true, cancelable: true, ...init });
  toast.querySelector("span")!.dispatchEvent(event);
  return event;
};

beforeEach(() => {
  vi.useFakeTimers();
  closed.mockReset();
  vi.stubGlobal("matchMedia", () => ({ matches: true }));
  document.body.innerHTML = '<ol><li data-sonner-toast><button data-close-button></button><span>Saved</span></li></ol>';
  toast = document.querySelector<HTMLElement>("li")!;
  toast.querySelector("button")!.addEventListener("click", closed);
  stop = listenForToastWheelSwipe(document.body);
});
afterEach(() => {
  stop();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("listenForToastWheelSwipe", () => {
  it("closes the toast once pushed down far enough, and once only", () => {
    expect(move(30).defaultPrevented).toBe(true);
    expect(closed).not.toHaveBeenCalled();
    move(30);
    move(30);
    expect(closed).toHaveBeenCalledOnce();
  });

  it("brings back a toast released too early, and ignores an upward move", () => {
    move(30);
    vi.advanceTimersByTime(200);
    move(30);
    expect(closed).not.toHaveBeenCalled();
    vi.advanceTimersByTime(200);
    move(-200);
    expect(closed).not.toHaveBeenCalled();
  });

  it("keeps the gesture on its toast once it has left the pointer", () => {
    move(20);
    for (let i = 0; i < 2; i++) {
      document.body.dispatchEvent(new WheelEvent("wheel", { deltaY: -20, bubbles: true, cancelable: true }));
    }
    expect(closed).toHaveBeenCalledOnce();
  });

  it("moves the toast down only, keeping it where the style sheet centres it", () => {
    toast.style.translate = "-50% 0";
    move(30);
    expect(toast.style.translate).toBe("-50% 30px");
  });

  it("leaves a pinch and a mouse wheel alone", () => {
    expect(move(90, { ctrlKey: true }).defaultPrevented).toBe(false);
    expect(move(90, { deltaMode: 1 }).defaultPrevented).toBe(false);
    expect(closed).not.toHaveBeenCalled();
  });
});
