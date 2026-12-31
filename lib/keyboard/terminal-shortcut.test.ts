import { afterEach, describe, expect, it, vi } from "vitest";
import { isTerminalShortcut } from "./terminal-shortcut";

const press = (over: Partial<KeyboardEvent>) => isTerminalShortcut({
  key: "`", code: "Backquote", repeat: false, metaKey: false, ctrlKey: true, shiftKey: false, altKey: false, ...over,
} as KeyboardEvent);

afterEach(() => vi.unstubAllGlobals());

describe("isTerminalShortcut", () => {
  it("is Control and the backtick alone", () => {
    expect(press({})).toBe(true);
    for (const other of [{ ctrlKey: false }, { metaKey: true }, { shiftKey: true }, { altKey: true }, { repeat: true }]) {
      expect(press(other)).toBe(false);
    }
    expect(press({ key: "j", code: "KeyJ" })).toBe(false);
  });

  it("takes the key under Escape on layouts that type something else there", () => {
    expect(press({ key: "²" })).toBe(true);
    // The French Apple keyboard: "@" under Escape, the backtick next to Return.
    vi.stubGlobal("navigator", { platform: "MacIntel" });
    expect(press({ key: "@", code: "IntlBackslash" })).toBe(true);
    expect(press({ key: "`", code: "Backslash" })).toBe(true);
    // On a PC that code is the "<" key.
    vi.stubGlobal("navigator", { platform: "Win32" });
    expect(press({ key: "<", code: "IntlBackslash" })).toBe(false);
  });
});
