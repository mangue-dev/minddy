import { describe, expect, it } from "vitest";
import {
  DEFAULT_SEND_MODE,
  SEND_MODE_META_KEY,
  isBackgroundSendShortcut,
  isSendShortcut,
  resolveSendMode,
} from "@/lib/keyboard/send-shortcut";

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
      expect(isSendShortcut(ev({ isComposing: true }), "enter")).toBe(false);
      expect(isSendShortcut(ev({ nativeEvent: { isComposing: true } }), "enter")).toBe(false);
      // Safari: composition already over, but the key is still the IME's.
      expect(isSendShortcut(ev({ keyCode: 229 }), "enter")).toBe(false);
      expect(isSendShortcut(ev({ nativeEvent: { keyCode: 229 }, metaKey: true }))).toBe(false);
    });

    it("sends again once the composition is done", () => {
      expect(isSendShortcut(ev({ isComposing: false, keyCode: 13 }), "enter")).toBe(true);
    });
  });

  describe("a long text (no mode)", () => {
    it("sends on ⌘Enter as on Ctrl+Enter", () => {
      expect(isSendShortcut(ev({ metaKey: true }))).toBe(true);
      expect(isSendShortcut(ev({ ctrlKey: true }))).toBe(true);
    });

    it("lets plain Enter break the line, whatever the default for messages", () => {
      expect(isSendShortcut(ev())).toBe(false);
    });

    it("ignores another key, modified or not", () => {
      expect(isSendShortcut(ev({ key: "k", metaKey: true }))).toBe(false);
      expect(isSendShortcut(ev({ key: "a" }))).toBe(false);
    });
  });

  describe("a message sent with Enter", () => {
    it("sends on plain Enter", () => {
      expect(isSendShortcut(ev(), "enter")).toBe(true);
    });

    it("sends on ⌘/Ctrl+Enter too", () => {
      expect(isSendShortcut(ev({ metaKey: true }), "enter")).toBe(true);
      expect(isSendShortcut(ev({ ctrlKey: true }), "enter")).toBe(true);
    });

    it("leaves ⌥Enter to the editor", () => {
      expect(isSendShortcut(ev({ altKey: true }), "enter")).toBe(false);
    });
  });

  it("never sends on Shift+Enter, in any mode", () => {
    expect(isSendShortcut(ev({ shiftKey: true }))).toBe(false);
    expect(isSendShortcut(ev({ shiftKey: true }), "enter")).toBe(false);
    expect(isSendShortcut(ev({ shiftKey: true, metaKey: true }))).toBe(false);
    expect(isSendShortcut(ev({ shiftKey: true, ctrlKey: true }), "enter")).toBe(false);
  });

  it("accepts an event without shiftKey or altKey (partial native events)", () => {
    expect(isSendShortcut({ key: "Enter", metaKey: true, ctrlKey: false })).toBe(true);
  });
});

describe("isBackgroundSendShortcut", () => {
  it("is ⌘/Ctrl+Enter where Enter sends", () => {
    expect(isBackgroundSendShortcut(ev({ metaKey: true }), "enter")).toBe(true);
    expect(isBackgroundSendShortcut(ev({ ctrlKey: true }), "enter")).toBe(true);
    expect(isBackgroundSendShortcut(ev(), "enter")).toBe(false);
    expect(isBackgroundSendShortcut(ev({ metaKey: true, shiftKey: true }), "enter")).toBe(false);
  });

  it("adds Shift where ⌘/Ctrl+Enter is already the send key", () => {
    expect(isBackgroundSendShortcut(ev({ metaKey: true }), "mod-enter")).toBe(false);
    expect(isBackgroundSendShortcut(ev({ metaKey: true, shiftKey: true }), "mod-enter")).toBe(true);
    expect(isBackgroundSendShortcut(ev({ shiftKey: true }), "mod-enter")).toBe(false);
  });

  it("leaves an IME composition alone", () => {
    expect(isBackgroundSendShortcut(ev({ metaKey: true, isComposing: true }), "enter")).toBe(false);
  });
});

describe("resolveSendMode", () => {
  it("sends messages with Enter for an account that chose nothing", () => {
    expect(DEFAULT_SEND_MODE).toBe("enter");
    expect(resolveSendMode(undefined)).toBe("enter");
    expect(resolveSendMode(null)).toBe("enter");
    expect(resolveSendMode({})).toBe("enter");
  });

  it("reads the chosen mode", () => {
    expect(resolveSendMode({ [SEND_MODE_META_KEY]: "enter" })).toBe("enter");
    expect(resolveSendMode({ [SEND_MODE_META_KEY]: "mod-enter" })).toBe("mod-enter");
  });

  it("ignores a value that is not a mode", () => {
    expect(resolveSendMode({ [SEND_MODE_META_KEY]: "shift-enter" })).toBe(DEFAULT_SEND_MODE);
    expect(resolveSendMode({ [SEND_MODE_META_KEY]: true })).toBe(DEFAULT_SEND_MODE);
  });
});
