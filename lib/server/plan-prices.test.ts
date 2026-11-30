import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { defaultPlanPrices } from "@/lib/billing-plans";
import { getPlanPrices, resetPlanPricesCache } from "./plan-prices";

/**
 * The displayed prices follow Stripe, which is what charges the buyer. These
 * cases cover the two ways that can go wrong: showing a figure Stripe does not
 * charge, and failing to render a pricing page when Stripe cannot answer.
 */

const fetchMock = vi.fn();

const STRIPE_PRICES: Record<string, { amount: number; interval: string; currency?: string }> = {
  price_go_month: { amount: 900, interval: "month" },
  price_go_year: { amount: 9900, interval: "year" },
  price_pro_month: { amount: 2400, interval: "month" },
  price_pro_year: { amount: 26400, interval: "year" },
};

function answerFromStripe() {
  fetchMock.mockImplementation(async (url: URL) => {
    const id = url.pathname.split("/").pop() ?? "";
    const price = STRIPE_PRICES[id];
    return new Response(
      JSON.stringify({
        id,
        active: true,
        currency: price.currency ?? "eur",
        unit_amount: price.amount,
        recurring: { interval: price.interval, interval_count: 1 },
      }),
    );
  });
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubEnv("MINDDY_EDITION", "cloud");
  vi.stubEnv("MINDDY_MANAGED_BILLING", "1");
  vi.stubEnv("STRIPE_SECRET_KEY", "sk_test_fixture");
  vi.stubEnv("STRIPE_WEBHOOK_SECRET", "whsec_fixture");
  vi.stubEnv("STRIPE_PRICE_ID_GO", "price_go_month");
  vi.stubEnv("STRIPE_PRICE_ID_PRO", "price_pro_month");
  vi.stubEnv("STRIPE_PRICE_ID_GO_YEARLY", "price_go_year");
  vi.stubEnv("STRIPE_PRICE_ID_PRO_YEARLY", "price_pro_year");
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
  vi.spyOn(console, "error").mockImplementation(() => {});
  resetPlanPricesCache();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("getPlanPrices", () => {
  it("returns the amounts of the configured Stripe prices, in euros", async () => {
    answerFromStripe();

    const prices = await getPlanPrices();

    expect(prices.go).toEqual({ month: 9, year: 99 });
    expect(prices.pro).toEqual({ month: 24, year: 264 });
    expect(prices.free).toEqual({ month: 0, year: 0 });
  });

  it("reads Stripe once while the prices are fresh, then again after they expire", async () => {
    answerFromStripe();

    await getPlanPrices();
    await getPlanPrices();
    expect(fetchMock).toHaveBeenCalledTimes(4);

    vi.advanceTimersByTime(11 * 60 * 1000);
    await getPlanPrices();
    expect(fetchMock).toHaveBeenCalledTimes(8);
  });

  it("falls back to the default prices when Stripe cannot be reached", async () => {
    fetchMock.mockRejectedValue(new Error("network down"));

    expect(await getPlanPrices()).toEqual(defaultPlanPrices());
  });

  it("keeps the last Stripe prices through a later outage", async () => {
    answerFromStripe();
    await getPlanPrices();

    vi.advanceTimersByTime(11 * 60 * 1000);
    fetchMock.mockRejectedValue(new Error("network down"));

    expect((await getPlanPrices()).pro).toEqual({ month: 24, year: 264 });
  });

  it("refuses a price it cannot display as a monthly or yearly EUR amount", async () => {
    STRIPE_PRICES.price_pro_month.currency = "usd";
    answerFromStripe();

    try {
      expect(await getPlanPrices()).toEqual(defaultPlanPrices());
    } finally {
      delete STRIPE_PRICES.price_pro_month.currency;
    }
  });

  it("does not call Stripe on an instance without managed billing", async () => {
    vi.stubEnv("MINDDY_MANAGED_BILLING", "");

    expect(await getPlanPrices()).toEqual(defaultPlanPrices());
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
