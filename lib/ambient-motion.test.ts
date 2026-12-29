// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AMBIENT_FRAME_MS, driveAmbientAnimations, onAmbientFrame, onAmbientFrameInSight } from "./ambient-motion";

let visibility: DocumentVisibilityState;
function setVisibility(state: DocumentVisibilityState) {
  visibility = state;
  document.dispatchEvent(new Event("visibilitychange"));
}

beforeEach(() => {
  vi.useFakeTimers();
  visibility = "visible";
  vi.spyOn(document, "visibilityState", "get").mockImplementation(() => visibility);
});
afterEach(() => {
  document.body.replaceChildren();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

/** The screen, as the page's observers see it: nothing is on it until `show`. */
function stubScreen() {
  const observers = new Map<Element, IntersectionObserverCallback>();
  vi.stubGlobal("IntersectionObserver", class {
    private element: Element | undefined;
    constructor(private callback: IntersectionObserverCallback) {}
    observe(element: Element) {
      this.element = element;
      observers.set(element, this.callback);
    }
    disconnect() {
      if (this.element) observers.delete(this.element);
    }
  });
  const report = (element: Element, isIntersecting: boolean) =>
    observers.get(element)?.([{ isIntersecting } as IntersectionObserverEntry], {} as IntersectionObserver);
  return {
    show: (element: Element) => report(element, true),
    hide: (element: Element) => report(element, false),
    watched: () => observers.size,
  };
}

describe("the shared slow clock", () => {
  it("runs one timer for all, and none once nothing moves", () => {
    const first = vi.fn();
    const second = vi.fn();
    const stopFirst = onAmbientFrame(first);
    const stopSecond = onAmbientFrame(second);
    expect(vi.getTimerCount()).toBe(1);
    vi.advanceTimersByTime(AMBIENT_FRAME_MS * 3);
    expect(first).toHaveBeenCalledTimes(3);
    expect(second).toHaveBeenCalledTimes(3);
    stopFirst();
    expect(vi.getTimerCount()).toBe(1);
    stopSecond();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("rests while the page is hidden", () => {
    const step = vi.fn();
    const stop = onAmbientFrame(step);
    setVisibility("hidden");
    expect(vi.getTimerCount()).toBe(0);
    setVisibility("visible");
    vi.advanceTimersByTime(AMBIENT_FRAME_MS);
    expect(step).toHaveBeenCalledOnce();
    stop();
    setVisibility("hidden");
    setVisibility("visible");
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe("out of sight", () => {
  it("stops the clock until the element is back on screen", () => {
    const screen = stubScreen();
    const element = document.createElement("span");
    const step = vi.fn();
    const stop = onAmbientFrameInSight(element, step);
    expect(vi.getTimerCount()).toBe(0);
    screen.show(element);
    vi.advanceTimersByTime(AMBIENT_FRAME_MS * 2);
    expect(step).toHaveBeenCalledTimes(2);
    screen.hide(element);
    expect(vi.getTimerCount()).toBe(0);
    screen.show(element);
    stop();
    expect(vi.getTimerCount()).toBe(0);
    expect(screen.watched()).toBe(0);
  });
});

describe("the shimmers", () => {
  function shimmer(animationName: string) {
    const element = document.createElement("span");
    const animation = {
      animationName, currentTime: 0 as number | null, pause: vi.fn(), play: vi.fn(),
    };
    element.getAnimations = () => [animation as unknown as Animation];
    document.body.append(element);
    const send = (type: string) =>
      element.dispatchEvent(Object.assign(new Event(type, { bubbles: true }), { animationName }));
    return { element, animation, send };
  }

  it("move with the clock, and are never moved again once the page cancels them", () => {
    const release = driveAmbientAnimations();
    const label = shimmer("text-shimmer");
    const icon = shimmer("icon-shimmer");
    label.send("animationstart");
    icon.send("animationstart");
    expect(label.animation.pause).toHaveBeenCalledOnce();
    vi.advanceTimersByTime(AMBIENT_FRAME_MS * 2);
    expect(label.animation.currentTime).toBe(AMBIENT_FRAME_MS * 2);
    expect(icon.animation.currentTime).toBe(AMBIENT_FRAME_MS * 2);

    label.animation.currentTime = null;
    icon.animation.currentTime = null;
    vi.advanceTimersByTime(AMBIENT_FRAME_MS);
    expect(label.animation.currentTime).toBeNull();
    expect(icon.animation.currentTime).toBeNull();
    expect(vi.getTimerCount()).toBe(0);
    release();
  });

  it("rest out of sight, and come back where they would have been", () => {
    const screen = stubScreen();
    const release = driveAmbientAnimations();
    const label = shimmer("text-shimmer");
    label.send("animationstart");
    expect(vi.getTimerCount()).toBe(0);
    screen.show(label.element);
    vi.advanceTimersByTime(AMBIENT_FRAME_MS);
    screen.hide(label.element);
    expect(vi.getTimerCount()).toBe(0);
    vi.advanceTimersByTime(AMBIENT_FRAME_MS * 9);
    expect(label.animation.currentTime).toBe(AMBIENT_FRAME_MS);
    screen.show(label.element);
    vi.advanceTimersByTime(AMBIENT_FRAME_MS);
    expect(label.animation.currentTime).toBe(AMBIENT_FRAME_MS * 11);
    release();
    expect(screen.watched()).toBe(0);
  });

  it("are let go when the page cancels them out of sight", () => {
    const screen = stubScreen();
    const release = driveAmbientAnimations();
    const gone = shimmer("text-shimmer");
    gone.send("animationstart");
    gone.animation.currentTime = null;
    shimmer("text-shimmer").send("animationstart");
    expect(screen.watched()).toBe(1);
    release();
  });

  it("leaves other animations alone, and gives the shimmers back", () => {
    const release = driveAmbientAnimations();
    const other = shimmer("auth-rise");
    other.send("animationstart");
    expect(other.animation.pause).not.toHaveBeenCalled();
    const label = shimmer("text-shimmer");
    label.send("animationstart");
    release();
    expect(label.animation.play).toHaveBeenCalledOnce();
    expect(vi.getTimerCount()).toBe(0);
  });
});
