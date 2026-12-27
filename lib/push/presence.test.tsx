// @vitest-environment jsdom

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { DevicePresence } from "@/components/device-presence";
import type { DesktopBridge, DesktopComputerUse } from "@/lib/desktop/bridge";
import type { PushTransportCapabilities } from "@/lib/push-devices-api";
import { isAgentNoticeHere } from "./presence";

const state = vi.hoisted(() => ({ capabilities: null as PushTransportCapabilities | null }));
vi.mock("@/lib/auth-context", () => ({ useAuthOptional: () => ({ user: { id: "user" } }) }));
vi.mock("@/lib/use-push-devices-query", () => ({ usePushDevicesQuery: () => ({ capabilities: state.capabilities }) }));

const answer = vi.fn((): Response => Response.json({ deviceId: "this-device", chosen: true }));
const reports = () => vi.mocked(fetch).mock.calls.map(([, init]) => JSON.parse(String(init?.body)) as Record<string, unknown>);

let root: Root;
const mount = () => act(async () => root.render(<DevicePresence />));
const wait = (ms: number) => act(async () => void await vi.advanceTimersByTimeAsync(ms));

let use: DesktopComputerUse;
let changed: () => void;
function desktop(over: Partial<DesktopBridge> = {}, backgroundTransport: "apns" | null = "apns") {
  window.minddy = {
    showLocalNotification: () => {},
    notificationCapabilities: { localNativeBanners: true, backgroundTransport },
    code: {},
    computerUse: async () => use,
    onComputerUseChange: (handler: () => void) => {
      changed = handler;
      return () => {};
    },
    ...over,
  } as unknown as DesktopBridge;
}

beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  vi.useFakeTimers();
  vi.stubGlobal("fetch", vi.fn(async () => answer()));
  answer.mockClear();
  vi.spyOn(document, "hasFocus").mockReturnValue(true);
  state.capabilities = { web: true, apns: true, wns: false };
  use = { idleMs: 0, away: false };
  root = createRoot(document.createElement("div"));
});
afterEach(async () => {
  await act(async () => root.unmount());
  delete window.minddy;
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("DevicePresence", () => {
  it("reports a browser tab once a minute while it is used, and nothing after", async () => {
    await mount();
    expect(reports()).toEqual([{ idleMs: 0, showsInbox: false, showsAgents: false }]);
    await wait(45_000);
    window.dispatchEvent(new Event("pointerdown"));
    await wait(15_000);
    expect(reports()).toHaveLength(2);
    await wait(10 * 60_000);
    expect(reports().length).toBeLessThanOrEqual(3);
  });

  it("says nothing for a tab behind another window", async () => {
    vi.spyOn(document, "hasFocus").mockReturnValue(false);
    await mount();
    await wait(120_000);
    expect(reports()).toEqual([]);
  });

  it("reports the computer's own idle time from the desktop app, and a lock at once", async () => {
    desktop();
    use.idleMs = 90_000;
    await mount();
    // The server pushes the inbox to this macOS app; agents' banners stay its own.
    expect(reports()).toEqual([{ idleMs: 90_000, showsInbox: false, showsAgents: true }]);
    use.away = true;
    await act(async () => changed());
    expect(reports()[1]).toMatchObject({ idleMs: null });
  });

  it("reports the return to the computer without waiting a minute", async () => {
    desktop();
    use.idleMs = 20 * 60_000;
    await mount();
    use.idleMs = 1_000;
    await wait(15_000);
    expect(reports().map(({ idleMs }) => idleMs)).toEqual([20 * 60_000, 1_000]);
  });

  it("shows the inbox's banners itself where the server has no push for it", async () => {
    state.capabilities = { web: true, apns: false, wns: false };
    desktop();
    await mount();
    expect(reports()[0]).toMatchObject({ showsInbox: true });
  });

  it("counts an older desktop app as used while it is open, and says when it closes", async () => {
    desktop({ computerUse: undefined, onComputerUseChange: undefined }, null);
    await mount();
    expect(reports()[0]).toEqual({ idleMs: 0, showsInbox: true, showsAgents: true });
    window.dispatchEvent(new Event("pagehide"));
    expect(reports()[1]).toEqual({ idleMs: null, showsInbox: false, showsAgents: false });
  });
});

describe("isAgentNoticeHere", () => {
  it("asks the server, and shows the banner when it cannot answer", async () => {
    desktop();
    expect(await isAgentNoticeHere()).toBe(true);
    expect(reports()[0]).toMatchObject({ idleMs: 0, ask: "agents" });
    answer.mockReturnValueOnce(Response.json({ deviceId: "this-device", chosen: false }));
    expect(await isAgentNoticeHere()).toBe(false);
    answer.mockReturnValueOnce(new Response("", { status: 503 }));
    expect(await isAgentNoticeHere()).toBe(true);
  });
});
