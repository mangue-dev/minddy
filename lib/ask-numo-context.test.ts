// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { isShiftAt } from "./ask-numo-context";

const press = (init: KeyboardEventInit) => isShiftAt(new KeyboardEvent("keydown", { shiftKey: true, ...init }));

describe("⇧@, the code agent's shortcut on an issue", () => {
  it("is the @ key with Shift where @ is a bare key", () => {
    expect(press({ key: "#", code: "Backquote" })).toBe(true);
    expect(press({ key: "#", code: "IntlBackslash" })).toBe(true);
    // The # of a US keyboard, and the bare key, which is Numo's.
    expect(press({ key: "#", code: "Digit3" })).toBe(false);
    expect(press({ key: "@", code: "Backquote", shiftKey: false })).toBe(false);
  });

  it("is Option and Shift with the 2 key where @ already takes one of them", () => {
    expect(press({ key: "€", code: "Digit2", altKey: true })).toBe(true);
    expect(press({ key: "@", code: "Digit2" })).toBe(false);
  });

  it("leaves the combinations of ⌘ and Ctrl alone", () => {
    expect(press({ key: "#", code: "Backquote", metaKey: true })).toBe(false);
    expect(press({ key: "€", code: "Digit2", altKey: true, ctrlKey: true })).toBe(false);
  });
});
