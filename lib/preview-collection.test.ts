import { describe, expect, it, vi } from "vitest";
import { previewNavigation } from "./preview-collection";

describe("previewNavigation", () => {
  const files = ["a.png", "b.pdf", "c.txt"];

  it("opens the neighbours of the current file", () => {
    const open = vi.fn();
    const navigation = previewNavigation(files, (file) => file === "b.pdf", open);
    navigation?.onPrevious?.();
    navigation?.onNext?.();
    expect(open.mock.calls).toEqual([["a.png"], ["c.txt"]]);
  });

  it("does not wrap around at either end", () => {
    const first = previewNavigation(files, (file) => file === "a.png", vi.fn());
    const last = previewNavigation(files, (file) => file === "c.txt", vi.fn());
    expect(first?.onPrevious).toBeUndefined();
    expect(first?.onNext).toBeTypeOf("function");
    expect(last?.onPrevious).toBeTypeOf("function");
    expect(last?.onNext).toBeUndefined();
  });

  it("offers no moves for a single file or a file that left the list", () => {
    expect(previewNavigation(["a.png"], () => true, vi.fn())).toBeUndefined();
    expect(previewNavigation(files, (file) => file === "gone.png", vi.fn())).toBeUndefined();
  });
});
