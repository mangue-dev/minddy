// @vitest-environment jsdom

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { runInNewContext } from "node:vm";
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { DesktopBridge } from "@/lib/desktop/bridge";
import type { PushPayload } from "@/lib/server/push/payload";
import { useClearInboxNotifications } from "./use-clear-inbox-notifications";

interface Shown { title: string; data: unknown; close: () => void }

/** What the browser keeps in its notification center. */
let shown: Shown[];
let visibility: DocumentVisibilityState;
let root: Root;
const serviceWorker = new EventTarget();
const titles = () => shown.map(({ title }) => title);

/** Delivers a push through the real service worker, up to its message to the page. */
async function push(payload?: Pick<PushPayload, "title" | "url" | "channel">) {
  const listeners = new Map<string, (event: unknown) => void>();
  runInNewContext(readFileSync(join(process.cwd(), "public/sw.js"), "utf8"), {
    URL, console,
    self: {
      location: { origin: "https://minddy.test" },
      addEventListener: (type: string, listener: (event: unknown) => void) => listeners.set(type, listener),
      registration: {
        showNotification: async (title: string, { data }: { data: unknown }) => {
          const entry: Shown = { title, data, close: () => { shown = shown.filter((other) => other !== entry); } };
          shown.push(entry);
        },
      },
      clients: {
        matchAll: async () => [{
          postMessage: (data: unknown) => serviceWorker.dispatchEvent(new MessageEvent("message", { data })),
        }],
      },
    },
  });
  let work: unknown;
  listeners.get("push")!({ data: { json: () => payload ?? JSON.parse("unreadable") }, waitUntil: (promise: unknown) => (work = promise) });
  await work;
  await settle();
}

const settle = () => act(async () => { await new Promise((resolve) => setTimeout(resolve, 0)); });
const INBOX = { title: "Ana", url: "/projects/p?issue=i", channel: "inbox" as const };
const AGENT = { title: "Claude", url: "/agents?session=s", channel: "agents" as const };

function Host({ open }: { open: boolean }) {
  useClearInboxNotifications(open);
  return null;
}
async function render(open: boolean) {
  act(() => root.render(createElement(Host, { open })));
  await settle();
}

beforeEach(() => {
  shown = [];
  visibility = "visible";
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("Notification", { permission: "granted" });
  vi.stubGlobal("fetch", vi.fn(async () => Response.json({})));
  vi.spyOn(document, "visibilityState", "get").mockImplementation(() => visibility);
  Object.defineProperty(navigator, "serviceWorker", {
    configurable: true,
    value: Object.assign(serviceWorker, {
      getRegistration: async () => ({ getNotifications: async () => [...shown] }),
    }),
  });
  root = createRoot(document.createElement("div"));
});
afterEach(() => {
  act(() => root.unmount());
  Reflect.deleteProperty(navigator, "serviceWorker");
  delete window.minddy;
  delete window.Capacitor;
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("clearing the inbox's notifications (MIN-1424)", () => {
  it("clears every inbox notification when the inbox opens, and keeps the agents' alerts", async () => {
    await render(false);
    await push(INBOX);
    await push({ ...INBOX, title: "Sam", url: "/projects/p/pages/x" });
    await push(AGENT);
    expect(titles()).toEqual(["Ana", "Sam", "Claude"]);
    await render(true);
    expect(titles()).toEqual(["Claude"]);
  });

  it("clears the notification shown for a push that could not be read", async () => {
    await push();
    expect(titles()).toEqual(["minddy"]);
    await render(true);
    expect(titles()).toEqual([]);
  });

  it("clears a push that lands on the open inbox, but not behind another tab until the person is back", async () => {
    await render(true);
    await push(INBOX);
    expect(titles()).toEqual([]);

    visibility = "hidden";
    await push(INBOX);
    expect(titles()).toEqual(["Ana"]);
    visibility = "visible";
    document.dispatchEvent(new Event("visibilitychange"));
    await settle();
    expect(titles()).toEqual([]);
  });

  it("asks each app to clear its own when the inbox opens and when it closes", async () => {
    const desktop = vi.fn();
    const mobile = vi.fn(async () => {});
    window.minddy = { clearInboxNotifications: desktop } as unknown as DesktopBridge;
    window.Capacitor = {
      isNativePlatform: () => true,
      getPlatform: () => "ios",
      Plugins: { MinddyShell: { clearInboxNotifications: mobile } as never },
    };
    await render(true);
    expect([desktop.mock.calls.length, mobile.mock.calls.length]).toEqual([1, 1]);
    // Apple does not tell the page about a push received meanwhile.
    await render(false);
    expect([desktop.mock.calls.length, mobile.mock.calls.length]).toEqual([2, 2]);
  });

  it("tells the other devices when the inbox opens or is back on screen, not when it closes", async () => {
    visibility = "hidden";
    await render(true);
    expect(fetch).not.toHaveBeenCalled();
    visibility = "visible";
    document.dispatchEvent(new Event("visibilitychange"));
    await render(false);
    expect(vi.mocked(fetch).mock.calls.map(([url, init]) => [url, init?.method])).toEqual([["/api/account/inbox-seen", "POST"]]);
  });

  it("leaves an installed app without the function alone", async () => {
    window.minddy = {} as DesktopBridge;
    window.Capacitor = { isNativePlatform: () => true, getPlatform: () => "ios", Plugins: { MinddyShell: {} as never } };
    await push(INBOX);
    await render(true);
    expect(titles()).toEqual([]);
  });
});
