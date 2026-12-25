// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AMBIENT_FRAME_MS, driveAmbientAnimations, onAmbientFrame } from "./ambient-motion";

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
  vi.useRealTimers();
});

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
    return { animation, send };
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
