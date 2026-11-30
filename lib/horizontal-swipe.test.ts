import { describe, expect, it } from "vitest";
import { SWIPE_DISTANCE, swipeDirection } from "./horizontal-swipe";

describe("swipeDirection", () => {
  it("reads a long, slow sideways drag as a swipe toward the finger's travel", () => {
    expect(swipeDirection({ dx: -SWIPE_DISTANCE - 4, dy: 6, duration: 900 })).toBe("left");
    expect(swipeDirection({ dx: SWIPE_DISTANCE + 4, dy: -6, duration: 900 })).toBe("right");
  });

  it("reads a short flick as a swipe", () => {
    expect(swipeDirection({ dx: -32, dy: 2, duration: 60 })).toBe("left");
  });

  it("ignores a short, slow drag and a tremor", () => {
    expect(swipeDirection({ dx: -40, dy: 0, duration: 600 })).toBeNull();
    expect(swipeDirection({ dx: 10, dy: 0, duration: 10 })).toBeNull();
  });

  it("leaves a slanted vertical scroll alone", () => {
    expect(swipeDirection({ dx: -80, dy: 70, duration: 200 })).toBeNull();
  });
});
