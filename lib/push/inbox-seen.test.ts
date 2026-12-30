// @vitest-environment jsdom

import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { InboxSeen } from "./inbox-seen-contract";
import { receiveInboxSeen, useInboxSeenCatchUp } from "./inbox-seen";

const T = Date.parse("2026-12-30T10:00:00Z");
let shown: { title: string; data: unknown; close: () => void }[];
let visibility: DocumentVisibilityState;
let answer: InboxSeen;
let root: Root;
const titles = () => shown.map(({ title }) => title);
const show = (title: string, data: unknown) => {
  const entry = { title, data, close: () => { shown = shown.filter((other) => other !== entry); } };
  shown.push(entry);
};
const flush = () => act(async () => void await vi.advanceTimersByTimeAsync(0));

function Host() {
  useInboxSeenCatchUp();
  return null;
}
async function mount() {
  act(() => root.render(createElement(Host)));
  await flush();
}
async function comeBack() {
  document.dispatchEvent(new Event("visibilitychange"));
  await flush();
}

beforeEach(() => {
  vi.useFakeTimers();
  shown = [];
  visibility = "visible";
  answer = { before: T };
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("Notification", { permission: "granted" });
  vi.stubGlobal("fetch", vi.fn(async () => Response.json(answer)));
  vi.spyOn(document, "visibilityState", "get").mockImplementation(() => visibility);
  Object.defineProperty(navigator, "serviceWorker", {
    configurable: true,
    value: { getRegistration: async () => ({ getNotifications: async () => [...shown] }) },
  });
  root = createRoot(document.createElement("div"));
});
afterEach(() => {
  act(() => root.unmount());
  Reflect.deleteProperty(navigator, "serviceWorker");
  delete window.Capacitor;
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("an inbox opened on another device (MIN-1424)", () => {
  it("clears what was sent until then, even in a hidden page, and keeps what came later", async () => {
    visibility = "hidden";
    show("Older", { channel: "inbox", sentAt: T - 1 });
    show("Newer", { channel: "inbox", sentAt: T + 1 });
    show("Undated", { channel: "inbox" });
    show("Agent", { channel: "agents", sentAt: T - 1 });
    receiveInboxSeen({ before: T });
    await flush();
    expect(titles()).toEqual(["Newer", "Agent"]);
  });

  it("gives the iOS app the same limit", async () => {
    const clear = vi.fn(async () => {});
    window.Capacitor = {
      isNativePlatform: () => true, getPlatform: () => "ios",
      Plugins: { MinddyShell: { clearInboxNotifications: clear } as never },
    };
    receiveInboxSeen({ before: T });
    await flush();
    expect(clear).toHaveBeenCalledExactlyOnceWith({ before: T });
  });

  it("ignores a message without a time", async () => {
    show("Older", { channel: "inbox", sentAt: T - 1 });
    for (const payload of [null, {}, { before: null }, { before: "now" }]) receiveInboxSeen(payload);
    await flush();
    expect(titles()).toEqual(["Older"]);
  });

  it("catches up at start and on return, at most once a minute", async () => {
    show("Older", { channel: "inbox", sentAt: T - 1 });
    await mount();
    expect(titles()).toEqual([]);
    await comeBack();
    expect(fetch).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(60_000);
    visibility = "hidden";
    await comeBack();
    expect(fetch).toHaveBeenCalledTimes(1);
    visibility = "visible";
    await comeBack();
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it("asks again after a failure, and never where no notification can show", async () => {
    vi.mocked(fetch).mockRejectedValueOnce(new Error("offline"));
    await mount();
    await comeBack();
    expect(fetch).toHaveBeenCalledTimes(2);

    vi.stubGlobal("Notification", { permission: "default" });
    await vi.advanceTimersByTimeAsync(60_000);
    await comeBack();
    expect(fetch).toHaveBeenCalledTimes(2);
  });
});
