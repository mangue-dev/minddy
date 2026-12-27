import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";

import type { PushSubscriptionRow } from "./send";

const H = vi.hoisted(() => ({ configured: { webPush: true, apns: true, wns: true } as Record<string, boolean> }));
vi.mock("@/lib/server/capabilities", () => ({ capability: (id: string) => ({ configured: H.configured[id] }) }));

const { deviceKindFromUserAgent, notificationDevicesOf, rankNotificationDevices, recordDeviceReport } = await import("./routing");
type Device = Parameters<typeof rankNotificationDevices>[0][number];

const NOW = Date.parse("2026-12-28T10:00:00Z");
const minutesAgo = (minutes: number) => NOW - minutes * 60_000;
const iso = (minutes: number) => new Date(minutesAgo(minutes)).toISOString();

const device = (id: string, kind: Device["kind"], usedMinutesAgo: number | null, seenMinutesAgo = 0): Device => ({
  id, kind, showsItself: false, subscription: null, seenAt: minutesAgo(seenMinutesAgo),
  activeAt: usedMinutesAgo === null ? null : minutesAgo(usedMinutesAgo),
});
const order = (...devices: Device[]) => rankNotificationDevices(devices, NOW).map(({ id }) => id);

describe("rankNotificationDevices", () => {
  it("prefers the desktop app, then the phone, then the browser, among devices in use", () => {
    expect(order(device("web", "web", 0), device("phone", "mobile", 0), device("mac", "desktop", 1)))
      .toEqual(["mac", "phone", "web"]);
    expect(order(device("web", "web", 0), device("phone", "mobile", 1))).toEqual(["phone", "web"]);
  });

  it("follows the person to the phone they picked up after leaving the computer", () => {
    expect(order(device("mac", "desktop", 4), device("phone", "mobile", 0))).toEqual(["phone", "mac"]);
  });

  it("reaches the browser in use before a phone nobody is holding", () => {
    expect(order(device("phone", "mobile", 60), device("web", "web", 0), device("mac", "desktop", 90)))
      .toEqual(["web", "phone", "mac"]);
  });

  it("goes to the phone when nobody is in front of any device", () => {
    expect(order(device("web", "web", 6), device("mac", "desktop", 30), device("phone", "mobile", 600)))
      .toEqual(["phone", "mac", "web"]);
    // Locked, or never reported: nothing says when it was used.
    expect(order(device("mac", "desktop", null), device("phone", "mobile", null))).toEqual(["phone", "mac"]);
  });

  it("keeps the most recently used of two devices of one kind", () => {
    expect(order(device("old", "mobile", null, 9_000), device("new", "mobile", null, 10))).toEqual(["new", "old"]);
    expect(order(device("office", "desktop", 1), device("home", "desktop", 0))).toEqual(["home", "office"]);
  });

  it("has nothing to choose without devices", () => {
    expect(order()).toEqual([]);
  });
});

describe("deviceKindFromUserAgent", () => {
  it.each([
    ["Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Chrome/150.0 minddy-desktop/0.61.0 Safari/537.36", "desktop"],
    ["Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 minddy-mobile/1.4.0", "mobile"],
    ["Mozilla/5.0 (iPhone; CPU iPhone OS 27_0 like Mac OS X) Version/27.0 Safari/604.1", "mobile"],
    ["Mozilla/5.0 (Linux; Android 17) Chrome/150.0 Mobile Safari/537.36", "mobile"],
    ["Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Chrome/150.0 Safari/537.36", "web"],
    [null, "web"],
  ])("reads %s as %s", (userAgent, kind) => {
    expect(deviceKindFromUserAgent(userAgent)).toBe(kind);
  });
});

const sub = (id: string, transport: PushSubscriptionRow["transport"], over: Partial<PushSubscriptionRow> = {}) => ({
  id, transport, endpoint: `${transport}:${id}`, p256dh: "k", auth: "a", auth_session_id: `session-${id}`,
  last_seen_at: iso(60), ...over,
});
const report = (id: string, kind: string, over: Record<string, unknown> = {}) => ({
  id: `device-${id}`, session_id: `session-${id}`, kind, active_at: iso(0), seen_at: iso(0),
  shows_inbox: false, shows_agents: false, ...over,
});

function database(subscriptions: unknown[], reports: unknown[] | "unreadable") {
  const upserts: unknown[] = [];
  const service = {
    from: (table: string) => {
      const answer = table === "push_subscriptions" ? { data: subscriptions, error: null }
        : reports === "unreadable" ? { data: null, error: { message: "down" } } : { data: reports, error: null };
      const chain: Record<string, unknown> = {
        select: () => chain,
        eq: () => chain,
        upsert: (row: unknown) => {
          upserts.push(row);
          return chain;
        },
        single: async () => ({ data: { id: "device-new" }, error: null }),
        then: (resolve: (value: unknown) => unknown) => Promise.resolve(answer).then(resolve),
      };
      return chain;
    },
  } as unknown as SupabaseClient;
  return { service, upserts };
}

beforeEach(() => {
  H.configured = { webPush: true, apns: true, wns: true };
});

describe("notificationDevicesOf", () => {
  const read = (subscriptions: unknown[], reports: unknown[] | "unreadable", channel: "inbox" | "agents" = "inbox") =>
    notificationDevicesOf(database(subscriptions, reports).service, "user", channel, NOW);

  it("matches a push subscription with the report of its session", async () => {
    const devices = await read(
      [sub("phone", "apns", { apns_platform: "ios" }), sub("mac", "apns")],
      [report("phone", "mobile", { active_at: iso(30) }), report("mac", "desktop")],
    );
    expect(devices.map(({ id, kind, subscription }) => [id, kind, subscription?.id])).toEqual([
      ["device-mac", "desktop", "mac"], ["device-phone", "mobile", "phone"],
    ]);
  });

  it("counts an open desktop app that shows its own banners, for what it shows only", async () => {
    const windows = report("windows", "desktop", { shows_inbox: true });
    expect((await read([], [windows]))[0]).toMatchObject({ id: "device-windows", showsItself: true, subscription: null });
    expect(await read([], [windows], "agents")).toEqual([]);
    // The app is closed, or its computer sleeps.
    expect(await read([], [{ ...windows, seen_at: iso(3) }])).toEqual([]);
  });

  it("lets an open macOS app show an agent's notice itself while its inbox comes by push", async () => {
    const mac = [report("mac", "desktop", { shows_agents: true })];
    expect((await read([sub("mac", "apns")], mac))[0].showsItself).toBe(false);
    expect((await read([sub("mac", "apns")], mac, "agents"))[0].showsItself).toBe(true);
  });

  it("leaves out a browser that cannot be notified, and a transport this server lacks", async () => {
    H.configured.apns = false;
    expect(await read([sub("phone", "apns", { apns_platform: "ios" })], [report("phone", "mobile"), report("tab", "web")]))
      .toEqual([]);
  });

  it("falls back to the subscriptions alone when the reports cannot be read", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const devices = await read([sub("mac", "apns"), sub("phone", "apns", { apns_platform: "ios" })], "unreadable");
    expect(devices.map(({ subscription }) => subscription?.id)).toEqual(["phone", "mac"]);
    log.mockRestore();
  });
});

describe("recordDeviceReport", () => {
  const desktop = "Chrome/150.0 minddy-desktop/0.61.0";

  it("stores when the device was used, on its own session", async () => {
    const { service, upserts } = database([], []);
    await expect(recordDeviceReport(service, { userId: "user", sessionId: "s", userAgent: desktop },
      { idleMs: 120_000, showsInbox: true, showsAgents: true }, NOW)).resolves.toBe("device-new");
    expect(upserts).toEqual([{
      session_id: "s", user_id: "user", kind: "desktop", active_at: iso(2), seen_at: iso(0), shows_inbox: true, shows_agents: true,
    }]);
  });

  it("forgets the use of a locked computer, and never believes a browser that claims banners", async () => {
    const { service, upserts } = database([], []);
    await recordDeviceReport(service, { userId: "user", sessionId: "s", userAgent: "Chrome/150.0" },
      { idleMs: null, showsInbox: true, showsAgents: true }, NOW);
    expect(upserts[0]).toMatchObject({ kind: "web", active_at: null, shows_inbox: false, shows_agents: false });
  });
});
