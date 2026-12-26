import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

/**
 * Product email delivery (MIN-1217): an email is claimed before it leaves,
 * so two runs never send it twice, and a usage alert respects the account's
 * switch, its first week and the one-a-day limit.
 */

const h = vi.hoisted(() => ({
  enabled: true,
  user: null as Record<string, unknown> | null,
  rows: [] as Array<Record<string, unknown>>,
  recentAlerts: 0,
  rpc: vi.fn(),
  send: vi.fn(),
  unsubscribe: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("next-intl/server", () => ({
  getTranslations: async () => (key: string) => key,
}));
vi.mock("@/lib/server/app-origin", () => ({ oauthAppOrigin: () => "https://app.example.test" }));
vi.mock("./config", () => ({
  productEmailEnabled: () => h.enabled,
  productEmailOrigin: () => "https://app.example.test",
  productEmailTransport: () => ({ kind: "resend", apiKey: "test-key", from: "minddy <hello@example.test>" }),
}));
vi.mock("./send", () => ({ sendProductEmail: h.send }));
vi.mock("./unsubscribe", () => ({ applyUnsubscribe: h.unsubscribe }));

function deliveriesTable() {
  return {
    insert: async (row: Record<string, unknown>) => {
      if (h.rows.some((r) => r.user_id === row.user_id && r.dedupe_key === row.dedupe_key)) {
        return { error: { code: "23505" } };
      }
      h.rows.push(row);
      return { error: null };
    },
    delete: () => {
      const filter: Record<string, unknown> = {};
      const chain = {
        eq: (column: string, value: unknown) => {
          filter[column] = value;
          if (Object.keys(filter).length === 2) {
            h.rows = h.rows.filter((r) => !(r.user_id === filter.user_id && r.dedupe_key === filter.dedupe_key));
            return Promise.resolve({ error: null });
          }
          return chain;
        },
      };
      return chain;
    },
    select: () => {
      const chain = {
        eq: () => chain,
        gte: async () => ({ count: h.recentAlerts, error: null }),
      };
      return chain;
    },
  };
}

vi.mock("@/lib/supabase-service", () => ({
  getServiceClient: () => ({
    from: (table: string) => {
      if (table !== "product_email_deliveries") throw new Error(`unexpected table ${table}`);
      return deliveriesTable();
    },
    rpc: h.rpc,
    auth: { admin: { getUserById: async () => ({ data: { user: h.user }, error: null }) } },
  }),
}));

const { notifyUsageLimitReached, resetUsageLimitMemo } = await import("./alerts");
const { deliverOnce } = await import("./deliveries");
const { sendDueOnboardingEmails } = await import("./onboarding");
const { getServiceClient } = await import("@/lib/supabase-service");

const USER = "3f2a9c81-0000-4000-8000-000000000001";
const NOW = new Date("2026-12-19T12:00:00Z");
const EVENT = {
  userId: USER,
  source: "managed" as const,
  periodStart: "2026-12-01T00:00:00.000Z",
  periodEnd: "2027-01-01T00:00:00.000Z",
};

beforeEach(() => {
  vi.clearAllMocks();
  resetUsageLimitMemo();
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "a".repeat(64));
  vi.stubEnv("MINDDY_DATA_ROOT_KEY", "");
  h.enabled = true;
  h.rows = [];
  h.recentAlerts = 0;
  h.send.mockResolvedValue(true);
  h.user = {
    id: USER,
    email: "camille@example.test",
    email_confirmed_at: "2026-11-01T00:00:00Z",
    created_at: "2026-11-01T00:00:00Z",
    app_metadata: {},
    user_metadata: {},
  };
});

describe("deliverOnce", () => {
  it("sends a claimed email once, and gives the claim back when the send fails", async () => {
    const service = getServiceClient();
    const claim = { userId: USER, category: "announcements" as const, kind: "announcement", dedupeKey: "announcement:beta" };
    const failing = vi.fn().mockResolvedValue(false);
    expect(await deliverOnce(service, claim, failing)).toBe("failed");
    expect(h.rows).toHaveLength(0);

    const sending = vi.fn().mockResolvedValue(true);
    expect(await deliverOnce(service, claim, sending)).toBe("sent");
    expect(await deliverOnce(service, claim, sending)).toBe("skipped");
    expect(sending).toHaveBeenCalledTimes(1);
  });
});

describe("sendProductEmail", async () => {
  const { sendProductEmail } = await vi.importActual<typeof import("./send")>("./send");
  const message = {
    to: "camille@example.test",
    subject: "subject",
    text: "text",
    html: "<p>text</p>",
    oneClickUnsubscribeUrl: "https://app.example.test/api/email/unsubscribe?token=t",
  };

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it.each([
    ["a documented error", JSON.stringify({ name: "validation_error", message: "refused for camille@example.test" }), "validation_error"],
    ["an undocumented error", JSON.stringify({ name: "camille@example.test" }), "unknown"],
    ["a body that is not JSON", "<html>camille@example.test</html>", "unknown"],
  ])("logs why the provider refused, never the address: %s", async (_case, body, error) => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(body, { status: 403 })));
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await sendProductEmail(message)).toBe(false);
    expect(log.mock.calls).toEqual([["[product-email] provider_request_refused", { status: 403, error }]]);
  });
});

describe("notifyUsageLimitReached", () => {
  it("emails the account once per usage period", async () => {
    await notifyUsageLimitReached(EVENT, NOW);
    await notifyUsageLimitReached(EVENT, NOW);
    resetUsageLimitMemo(); // another server process
    await notifyUsageLimitReached(EVENT, NOW);
    expect(h.send).toHaveBeenCalledTimes(1);
    expect(h.send.mock.calls[0][0]).toMatchObject({ to: "camille@example.test", subject: "subject" });
    expect(h.rows).toEqual([expect.objectContaining({ category: "alerts", dedupe_key: "usage_limit:2026-12-01T00:00:00.000Z" })]);
  });

  it("respects the account's switch, its first week and the daily limit", async () => {
    h.user = { ...h.user, user_metadata: { email_alerts: false } };
    await notifyUsageLimitReached(EVENT, NOW);

    resetUsageLimitMemo();
    h.user = { ...h.user, user_metadata: {}, created_at: "2026-12-15T00:00:00Z" };
    await notifyUsageLimitReached(EVENT, NOW);

    resetUsageLimitMemo();
    h.user = { ...h.user, created_at: "2026-11-01T00:00:00Z" };
    h.recentAlerts = 1;
    await notifyUsageLimitReached(EVENT, NOW);

    expect(h.send).not.toHaveBeenCalled();
  });

  it("skips an address nobody proved, and does nothing while product email is off", async () => {
    h.user = { ...h.user, app_metadata: { address_unverified: true } };
    await notifyUsageLimitReached(EVENT, NOW);
    resetUsageLimitMemo();
    h.user = { ...h.user, app_metadata: {} };
    h.enabled = false;
    await notifyUsageLimitReached(EVENT, NOW);
    expect(h.send).not.toHaveBeenCalled();
  });
});

describe("sendDueOnboardingEmails", () => {
  it("reads nothing while product email is off", async () => {
    h.enabled = false;
    expect(await sendDueOnboardingEmails(NOW)).toEqual({ candidates: 0, sent: 0, skipped: 0, failed: 0 });
    expect(h.rpc).not.toHaveBeenCalled();
  });

  it("asks for accounts that signed up between two days and one hour ago, and sends each one email", async () => {
    h.rpc.mockResolvedValue({
      data: [
        { user_id: USER, email: "camille@example.test", locale: "fr", project_count: 0, created_issue_count: 0, writable_project_id: null },
      ],
      error: null,
    });
    const first = await sendDueOnboardingEmails(NOW);
    const second = await sendDueOnboardingEmails(NOW);
    expect(h.rpc).toHaveBeenCalledWith("product_email_onboarding_candidates", {
      p_signed_up_after: "2026-12-17T12:00:00.000Z",
      p_signed_up_before: "2026-12-19T11:00:00.000Z",
      p_limit: 100,
    });
    expect(first).toMatchObject({ candidates: 1, sent: 1 });
    expect(second).toMatchObject({ candidates: 1, sent: 0, skipped: 1 });
    expect(h.rows).toEqual([expect.objectContaining({ kind: "onboarding_project", dedupe_key: "onboarding:welcome" })]);
  });
});

describe("POST /api/email/unsubscribe", async () => {
  const { POST } = await import("@/app/api/email/unsubscribe/route");
  const { mintUnsubscribeToken } = await import("./unsubscribe-token");

  beforeEach(() => {
    h.unsubscribe.mockResolvedValue(true);
  });

  it("answers a mail client's one-click unsubscribe", async () => {
    const token = mintUnsubscribeToken({ userId: USER, category: "alerts" });
    const response = await POST(new NextRequest(`https://app.example.test/api/email/unsubscribe?token=${encodeURIComponent(token)}`, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: "List-Unsubscribe=One-Click",
    }));
    expect(response.status).toBe(200);
    expect(h.unsubscribe).toHaveBeenCalledWith({ userId: USER, category: "alerts" });
  });

  it("sends the confirmation form back to its page", async () => {
    const token = mintUnsubscribeToken({ userId: USER, category: "onboarding" });
    const response = await POST(new NextRequest("https://app.example.test/api/email/unsubscribe", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ token, from: "page" }).toString(),
    }));
    expect(response.status).toBe(303);
    const location = new URL(response.headers.get("location")!);
    expect(location.pathname).toBe("/email/unsubscribe");
    expect(location.searchParams.get("token")).toBe(token);
    expect(location.searchParams.has("state")).toBe(false);
  });

  it("changes nothing for a forged token", async () => {
    const response = await POST(new NextRequest("https://app.example.test/api/email/unsubscribe?token=u1.e30.forged", { method: "POST" }));
    expect(response.status).toBe(400);
    expect(h.unsubscribe).not.toHaveBeenCalled();
  });
});
