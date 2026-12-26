import { describe, expect, it } from "vitest";
import { isSendShortcut } from "@/lib/keyboard/send-shortcut";

type Ev = Parameters<typeof isSendShortcut>[0];

const ev = (over: Partial<Ev> = {}): Ev => ({
  key: "Enter",
  metaKey: false,
  ctrlKey: false,
  shiftKey: false,
  altKey: false,
  ...over,
});

describe("isSendShortcut", () => {
  describe("IME composition", () => {
    it("never sends on the Enter that confirms a candidate", () => {
      expect(isSendShortcut(ev({ isComposing: true }), true)).toBe(false);
      expect(isSendShortcut(ev({ nativeEvent: { isComposing: true } }), true)).toBe(false);
      // Safari: composition already over, but the key is still the IME's.
      expect(isSendShortcut(ev({ keyCode: 229 }), true)).toBe(false);
      expect(isSendShortcut(ev({ nativeEvent: { keyCode: 229 }, metaKey: true }))).toBe(false);
    });

    it("sends again once the composition is done", () => {
      expect(isSendShortcut(ev({ isComposing: false, keyCode: 13 }), true)).toBe(true);
    });
  });

  describe("a long text", () => {
    it("sends on ⌘Enter as on Ctrl+Enter", () => {
      expect(isSendShortcut(ev({ metaKey: true }))).toBe(true);
      expect(isSendShortcut(ev({ ctrlKey: true }))).toBe(true);
    });

    it("lets plain Enter break the line", () => {
      expect(isSendShortcut(ev())).toBe(false);
    });

    it("ignores another key, modified or not", () => {
      expect(isSendShortcut(ev({ key: "k", metaKey: true }))).toBe(false);
      expect(isSendShortcut(ev({ key: "a" }))).toBe(false);
    });
  });

  describe("a message", () => {
    it("sends on plain Enter", () => {
      expect(isSendShortcut(ev(), true)).toBe(true);
    });

    it("sends on ⌘/Ctrl+Enter too", () => {
      expect(isSendShortcut(ev({ metaKey: true }), true)).toBe(true);
      expect(isSendShortcut(ev({ ctrlKey: true }), true)).toBe(true);
    });

    it("leaves ⌥Enter to the editor", () => {
      expect(isSendShortcut(ev({ altKey: true }), true)).toBe(false);
    });
  });

  it("never sends on Shift+Enter", () => {
    expect(isSendShortcut(ev({ shiftKey: true }))).toBe(false);
    expect(isSendShortcut(ev({ shiftKey: true }), true)).toBe(false);
    expect(isSendShortcut(ev({ shiftKey: true, metaKey: true }))).toBe(false);
    expect(isSendShortcut(ev({ shiftKey: true, ctrlKey: true }), true)).toBe(false);
  });

  it("accepts an event without shiftKey or altKey (partial native events)", () => {
    expect(isSendShortcut({ key: "Enter", metaKey: true, ctrlKey: false })).toBe(true);
  });
});
