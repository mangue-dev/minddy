import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import {
  STRIPE_API_VERSION,
  closeStripeCheckoutSession,
  createStripeCheckoutSession,
  fetchStripeSubscription,
  listLiveStripeSubscriptionIds,
} from "./stripe";

/**
 * The Checkout Session minddy opens under Stripe Managed Payments.
 *
 * Stripe sells the subscription as merchant of record, so it rejects a session
 * that sets the tax, payment method or invoice parameters it now owns. The
 * webhook, for its part, resolves the minddy account from the metadata sent
 * here. Both halves are requests the type checker cannot see.
 */

const fetchMock = vi.fn();

function lastRequest(): { url: string; headers: Record<string, string>; body: URLSearchParams } {
  const [url, init] = fetchMock.mock.calls.at(-1) as [URL, RequestInit];
  return {
    url: url.toString(),
    headers: init.headers as Record<string, string>,
    body: new URLSearchParams(String(init.body ?? "")),
  };
}

beforeEach(() => {
  vi.stubEnv("MINDDY_EDITION", "cloud");
  vi.stubEnv("MINDDY_MANAGED_BILLING", "1");
  vi.stubEnv("STRIPE_SECRET_KEY", "sk_test_fixture");
  vi.stubEnv("STRIPE_WEBHOOK_SECRET", "whsec_fixture");
  vi.stubEnv("STRIPE_PRICE_ID_CLOUD", "price_cloud_month");
  vi.stubEnv("STRIPE_PRICE_ID_CLOUD_YEARLY", "price_cloud_year");
  fetchMock.mockReset();
  fetchMock.mockResolvedValue(
    new Response(JSON.stringify({ id: "cs_1", url: "https://checkout.stripe.com/c/cs_1" })),
  );
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

const params = {
  customerId: "cus_1",
  planId: "cloud",
  userId: "user-1",
  successUrl: "https://app.example/billing?billing=success",
  cancelUrl: "https://app.example/billing?billing=cancelled",
} as const;

describe("createStripeCheckoutSession", () => {
  it("opens a Managed Payments subscription session at the pinned API version", async () => {
    await createStripeCheckoutSession({ ...params, interval: "year" });

    const { url, headers, body } = lastRequest();
    expect(url).toBe("https://api.stripe.com/v1/checkout/sessions");
    expect(headers["Stripe-Version"]).toBe(STRIPE_API_VERSION);
    expect(body.get("managed_payments[enabled]")).toBe("true");
    expect(body.get("mode")).toBe("subscription");
    expect(body.get("customer")).toBe("cus_1");
    expect(body.get("line_items[0][price]")).toBe("price_cloud_year");
  });

  it("carries the account on the session and on the subscription for the webhook", async () => {
    await createStripeCheckoutSession(params);

    const { body } = lastRequest();
    expect(body.get("client_reference_id")).toBe("user-1");
    expect(body.get("metadata[user_id]")).toBe("user-1");
    expect(body.get("metadata[plan_id]")).toBe("cloud");
    expect(body.get("subscription_data[metadata][user_id]")).toBe("user-1");
    expect(body.get("subscription_data[metadata][plan_id]")).toBe("cloud");
  });

  it("sends none of the parameters Stripe owns under Managed Payments", async () => {
    await createStripeCheckoutSession(params);

    const sent = [...lastRequest().body.keys()];
    const forbidden = [
      "automatic_tax",
      "tax_id_collection",
      "payment_method_types",
      "payment_method_configuration",
      "customer_update",
      "invoice_creation",
      "shipping_address_collection",
      "shipping_options",
      "adaptive_pricing",
      "subscription_data[default_tax_rates]",
      "subscription_data[invoice_settings]",
      "allow_promotion_codes",
    ];
    for (const name of forbidden) {
      expect(sent.filter((key) => key === name || key.startsWith(`${name}[`))).toEqual([]);
    }
  });
});

describe("stripeRequest", () => {
  it("pins the API version on reads too, so object shapes do not follow the account default", async () => {
    fetchMock.mockResolvedValueOnce(new Response(JSON.stringify({ id: "sub_1" })));
    await fetchStripeSubscription("sub_1");

    expect(lastRequest().headers["Stripe-Version"]).toBe(STRIPE_API_VERSION);
  });
});

// MIN-1106: an earlier checkout stayed payable, and paying both left two
// subscriptions the account could not follow.
describe("closeStripeCheckoutSession", () => {
  it("expires the earlier session", async () => {
    expect(await closeStripeCheckoutSession("cs_old")).toBe("closed");
    expect(lastRequest().url).toBe("https://api.stripe.com/v1/checkout/sessions/cs_old/expire");
  });

  it("reports a session that was already paid", async () => {
    fetchMock
      .mockResolvedValueOnce(new Response(JSON.stringify({ error: { message: "not open" } }), { status: 400 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ id: "cs_old", status: "complete" })));
    expect(await closeStripeCheckoutSession("cs_old")).toBe("complete");
  });

  it("treats a session Stripe no longer knows as closed", async () => {
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify({ error: { message: "No such checkout session" } }), { status: 404 }));
    expect(await closeStripeCheckoutSession("cs_gone")).toBe("closed");
  });
});

describe("listLiveStripeSubscriptionIds", () => {
  it("lists every subscription of the customer that still bills", async () => {
    fetchMock.mockResolvedValueOnce(new Response(JSON.stringify({ data: [
      { id: "sub_1", status: "active" },
      { id: "sub_2", status: "canceled" },
      { id: "sub_3", status: "past_due" },
    ] })));
    expect(await listLiveStripeSubscriptionIds("cus_1")).toEqual(["sub_1", "sub_3"]);
    expect(lastRequest().url).toContain("customer=cus_1");
  });
});
