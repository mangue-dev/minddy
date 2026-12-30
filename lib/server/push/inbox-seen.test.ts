import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

/** Opening the inbox on one device clears its notifications on the others (MIN-1424). */

type Row = Record<string, unknown>;
const H = vi.hoisted(() => ({
  subscriptions: [] as Record<string, unknown>[],
  devices: [] as Record<string, unknown>[],
  unreadable: false,
  apns: true,
  claims: { session_id: "session-mac" } as Record<string, unknown>,
  upsert: vi.fn(),
  rpc: vi.fn(async () => ({ error: null })),
  sendSilent: vi.fn(async () => ({ status: 200, reason: null })),
  background: [] as Promise<void>[],
}));

vi.mock("@/lib/server/capabilities", () => ({ capability: () => ({ configured: H.apns }) }));
vi.mock("./apns", async (importOriginal) => ({
  ...(await importOriginal<typeof import("./apns")>()),
  sendApnsInboxSeen: H.sendSilent,
}));
vi.mock("./content", () => ({ openPush: async (row: unknown) => row }));
vi.mock("@/lib/server/after-safe", () => ({
  afterOrNow: (work: () => Promise<void>) => void H.background.push(work()),
}));
vi.mock("@/lib/server/api-auth", () => ({
  getAuthedUser: async () => ({ ok: true, user: { id: "User-1" }, claims: H.claims }),
}));
vi.mock("next-intl/server", () => ({ getTranslations: async () => (key: string) => key }));
vi.mock("@/lib/supabase-service", () => ({
  getServiceClient: () => ({
    rpc: H.rpc,
    from: (table: string) => {
      const rows: Row[] = table === "push_subscriptions" ? H.subscriptions : H.devices;
      const chain = {
        select: () => chain,
        eq: () => chain,
        upsert: async (row: Row) => { H.upsert(row); return { error: null }; },
        then: (resolve: (value: unknown) => unknown) =>
          Promise.resolve(H.unreadable ? { data: null, error: { message: "down" } } : { data: rows, error: null }).then(resolve),
      };
      return chain;
    },
  }),
}));

const { GET, POST } = await import("@/app/api/account/inbox-seen/route");

const MAC = "Mozilla/5.0 (Macintosh) Chrome/150.0 minddy-desktop/0.61.0 Safari/537.36";
const BROWSER = "Mozilla/5.0 (Macintosh) Chrome/150.0 Safari/537.36";
const request = (userAgent = MAC) =>
  new NextRequest("http://localhost/api/account/inbox-seen", { headers: { "user-agent": userAgent } });
const at = (minute: number) => new Date(Date.UTC(2026, 11, 30, 10, minute)).toISOString();
const phone = (id: string, over: Row = {}) => ({
  id, transport: "apns", endpoint: `apns:${id}`, apns_platform: "ios", apns_environment: "production",
  auth_session_id: `session-${id}`, last_push_at: at(5), ...over,
});

async function open() {
  const response = await POST(request());
  await Promise.all(H.background);
  return response;
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers({ toFake: ["Date"], now: Date.parse(at(10)) });
  Object.assign(H, { subscriptions: [], devices: [], unreadable: false, apns: true, background: [], claims: { session_id: "session-mac" } });
});

describe("POST: the inbox was opened here", () => {
  it("records it for the calling session and broadcasts the time to the account's pages", async () => {
    const response = await open();
    expect(await response.json()).toEqual({ before: Date.parse(at(10)) });
    expect(H.upsert).toHaveBeenCalledExactlyOnceWith({
      session_id: "session-mac", user_id: "User-1", kind: "desktop", inbox_seen_at: at(10),
    });
    expect(H.rpc).toHaveBeenCalledExactlyOnceWith("broadcast_private_realtime", {
      p_topic: "user:user-1", p_event: "inbox_seen", p_payload: { before: Date.parse(at(10)) },
    });
  });

  it("sends a silent push to the other iPhones only, on their own gateway", async () => {
    H.subscriptions = [
      phone("phone"),
      phone("ipad", { apns_environment: "sandbox" }),
      phone("this", { auth_session_id: "session-mac" }),
      phone("other-mac", { apns_platform: "macos" }),
      { ...phone("browser"), transport: "web" },
    ];
    await open();
    expect(H.sendSilent.mock.calls).toEqual([
      ["apns:phone", Date.parse(at(10)), { platform: "ios", environment: "production" }],
      ["apns:ipad", Date.parse(at(10)), { platform: "ios", environment: "sandbox" }],
    ]);
  });

  it("spends no silent push on a phone that received nothing since the inbox was last opened", async () => {
    H.devices = [{ inbox_seen_at: at(6) }, { inbox_seen_at: null }];
    H.subscriptions = [phone("cleared"), phone("never", { last_push_at: null }), phone("waiting", { last_push_at: at(7) })];
    await open();
    expect(H.sendSilent.mock.calls.map(([endpoint]: unknown[]) => endpoint)).toEqual(["apns:waiting"]);
  });

  it("still tells the open pages on a server without APNs", async () => {
    H.apns = false;
    H.subscriptions = [phone("phone")];
    await open();
    expect(H.rpc).toHaveBeenCalledOnce();
    expect(H.sendSilent).not.toHaveBeenCalled();
  });

  it("refuses a caller without a session, and says when it could not be recorded", async () => {
    H.claims = {};
    expect((await open()).status).toBe(400);
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    H.claims = { session_id: "session-mac" };
    H.unreadable = true;
    expect((await open()).status).toBe(500);
    expect(H.rpc).not.toHaveBeenCalled();
    log.mockRestore();
  });
});

describe("GET: a device catches up", () => {
  const before = async (userAgent?: string) => (await (await GET(request(userAgent))).json()).before;

  it("answers the latest opening on any device, or nothing", async () => {
    expect(await before(BROWSER)).toBeNull();
    H.devices = [{ inbox_seen_at: at(3) }, { inbox_seen_at: at(8) }, { inbox_seen_at: null }];
    expect(await before(BROWSER)).toBe(Date.parse(at(8)));
  });

  it("clears nothing on a Mac that received a newer push, which it could not tell apart", async () => {
    H.devices = [{ inbox_seen_at: at(8) }];
    H.subscriptions = [phone("mac", { apns_platform: "macos", last_push_at: at(9) })];
    expect(await before()).toBeNull();
    H.subscriptions = [phone("mac", { apns_platform: "macos", last_push_at: at(7) })];
    expect(await before()).toBe(Date.parse(at(8)));
  });
});
