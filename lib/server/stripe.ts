import "server-only";

import crypto from "node:crypto";
import { isManagedBillingEnabled } from "@/lib/managed-services";
import {
  coerceBillingPlanId,
  type BillingInterval,
  type BillingPlanId,
} from "@/lib/billing-plans";

/**
 * Minimal Stripe client in raw fetch (no SDK).
 *
 * minddy Cloud sells its Cloud plan, monthly and yearly, through Stripe
 * Managed Payments: Stripe (under its Link brand) is the merchant of record. It
 * computes, collects and remits the tax, sends the receipts and handles
 * disputes and purchase support. The subscription stays an ordinary Stripe
 * Billing object, so minddy still reads it, cancels it and receives its
 * webhooks.
 *
 * The price IDs come from the environment (`STRIPE_PRICE_ID_*`). The amount
 * charged is the one of the Stripe price, tax included and the same in every
 * country (`tax_behavior: inclusive`); the amounts in lib/billing-plans.ts are only what the interface
 * displays.
 */

/**
 * The API version every request is pinned to. Managed Payments needs
 * `2026-04-22.dahlia` or later, and pinning keeps the object shapes this file
 * and the webhook read (item-level billing period, `invoice.parent`)
 * independent of the account's default version. The webhook endpoint must be
 * created at the same version.
 */
export const STRIPE_API_VERSION = "2026-04-22.dahlia";

export interface StripeCustomer {
  id: string;
  email: string | null;
}

export interface StripeCheckoutSession {
  id: string;
  url: string | null;
  customer: string | null;
  subscription: string | null;
  metadata?: Record<string, string>;
  managed_payments?: { enabled: boolean } | null;
}

export interface StripePortalSession {
  id: string;
  url: string;
}

export interface StripeSubscriptionItem {
  price: { id: string };
  /** “Flexible” model (API ≥ 2025-03-31): the current period is carried
 * by the subscription item, plus by the root. */
  current_period_start?: number;
  current_period_end?: number;
}

export interface StripeSubscription {
  id: string;
  customer: string;
  status: string;
  cancel_at_period_end: boolean;
  /** Fallback for older API versions (root-borne period). */
  current_period_start?: number;
  current_period_end?: number;
  items: { data: StripeSubscriptionItem[] };
  metadata?: Record<string, string>;
}

export interface StripePrice {
  id: string;
  active: boolean;
  currency: string;
  /** Amount in the currency's smallest unit; null for tiered or custom prices. */
  unit_amount: number | null;
  recurring: { interval: string; interval_count: number } | null;
  /** Managed Payments adds tax on top of the amount unless this is `inclusive`. */
  tax_behavior: "inclusive" | "exclusive" | "unspecified" | null;
}

export interface StripeEvent<T = unknown> {
  id: string;
  type: string;
  created: number;
  livemode: boolean;
  data: { object: T };
}

function getStripeSecretKey(): string {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("Missing STRIPE_SECRET_KEY");
  return key;
}

export function isStripeConfigured(): boolean {
  return isManagedBillingEnabled();
}

export function getStripeWebhookSecret(): string {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) throw new Error("Missing STRIPE_WEBHOOK_SECRET");
  return secret;
}

export function getStripePriceIdForPlan(
  planId: BillingPlanId,
  interval: BillingInterval = "month"
): string | null {
  const yearly = interval === "year";
  switch (planId) {
    case "cloud":
      return (
        (yearly ? process.env.STRIPE_PRICE_ID_CLOUD_YEARLY : process.env.STRIPE_PRICE_ID_CLOUD) ??
        null
      );
    case "free":
      return null;
  }
}

/** Recognizes the monthly AND annual price IDs of a plan. */
export function getPlanIdForStripePrice(
  priceId: string | null | undefined
): BillingPlanId | null {
  if (!priceId) return null;
  if (
    priceId === process.env.STRIPE_PRICE_ID_CLOUD ||
    priceId === process.env.STRIPE_PRICE_ID_CLOUD_YEARLY
  ) {
    return "cloud";
  }
  return null;
}

export function coerceStripePlanId(value: unknown): BillingPlanId | null {
  return coerceBillingPlanId(value);
}

/**
 * An error by Stripe, with what Stripe says about it — not just its sentence.
 *
 * The message alone cannot be reread: `code` and `param` are what allow
 * to distinguish "this client does not exist" from a failure, and to repair rather than
 * to return a 500. Cf. `isMissingCustomerError`.
 */
export class StripeApiError extends Error {
  constructor(
    message: string,
    readonly code: string | null,
    readonly param: string | null,
    readonly status: number
  ) {
    super(message);
    this.name = "StripeApiError";
  }
}

/**
 * Does the customer ID that we keep no longer designate anything?
 *
 * **It happens for real, and not just in development.** A customer
 * deleted from the Stripe dashboard, a key that changes account
 * Stripe (test → other test, test → live): the identifier remains written with us
 * and is no longer worth anything with them. Seen locally with a `cus_…` from an old test account
 * — the billing page returned a 500 on a simple click "upgrade
 * to the higher plan", while the right gesture is to redo a customer.
 */
export function isMissingCustomerError(error: unknown): boolean {
  return (
    error instanceof StripeApiError &&
    error.code === "resource_missing" &&
    (error.param === "customer" || /No such customer/i.test(error.message))
  );
}

type StripeRequestTarget =
  | { resource: "customers" }
  | { resource: "checkoutSessions" }
  | { resource: "checkoutSession"; sessionId: string; action?: "expire" }
  | { resource: "portalSessions" }
  | { resource: "subscription"; subscriptionId: string }
  | { resource: "customerSubscriptions"; customerId: string }
  | { resource: "price"; priceId: string };

function stripeRequestUrl(target: StripeRequestTarget): URL {
  switch (target.resource) {
    case "customers":
      return new URL("https://api.stripe.com/v1/customers");
    case "checkoutSessions":
      return new URL("https://api.stripe.com/v1/checkout/sessions");
    case "checkoutSession":
      return new URL(
        `https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(target.sessionId)}` +
          (target.action ? `/${target.action}` : ""),
      );
    case "portalSessions":
      return new URL("https://api.stripe.com/v1/billing_portal/sessions");
    case "price":
      return new URL(
        `https://api.stripe.com/v1/prices/${encodeURIComponent(target.priceId)}`,
      );
    case "customerSubscriptions": {
      const url = new URL("https://api.stripe.com/v1/subscriptions");
      url.searchParams.set("customer", target.customerId);
      url.searchParams.set("status", "all");
      url.searchParams.set("limit", "100");
      return url;
    }
    case "subscription":
      return new URL(
        `https://api.stripe.com/v1/subscriptions/${encodeURIComponent(target.subscriptionId)}`,
      );
  }
}

async function stripeRequest<T>(
  target: StripeRequestTarget,
  body?: URLSearchParams,
  /** Forced only where the verb is not deduced from the body (DELETE). */
  method?: "GET" | "POST" | "DELETE"
): Promise<T> {
  // The key alone never constitutes consent to use the Stripe account of
  // the operator. Routes already check this flag for their UI/HTTP, but
  // the adapter keeps its own boundary so that a new caller cannot
  // not introduce an implicit cost by forgetting this guard.
  if (!isStripeConfigured()) {
    throw new Error(
      "Managed Stripe billing is disabled or incomplete; enable MINDDY_MANAGED_BILLING=1 with the full Stripe configuration.",
    );
  }
  const url = stripeRequestUrl(target);
  const response = await fetch(url, {
    method: method ?? (body ? "POST" : "GET"),
    headers: {
      Authorization: `Bearer ${getStripeSecretKey()}`,
      "Stripe-Version": STRIPE_API_VERSION,
      ...(body ? { "Content-Type": "application/x-www-form-urlencoded" } : {}),
    },
    body: body?.toString(),
  });

  const data = (await response.json()) as T & {
    error?: { message?: string; code?: string; param?: string };
  };
  if (!response.ok) {
    throw new StripeApiError(
      data.error?.message || `Stripe request failed: ${url.pathname}`,
      data.error?.code ?? null,
      data.error?.param ?? null,
      response.status
    );
  }
  return data as T;
}

export async function createStripeCustomer(params: {
  email?: string | null;
  userId: string;
}): Promise<StripeCustomer> {
  const body = new URLSearchParams();
  if (params.email) body.set("email", params.email);
  body.set("metadata[user_id]", params.userId);
  return stripeRequest<StripeCustomer>({ resource: "customers" }, body);
}

/*
 * There was a `findStripeCustomerByEmail` here, which the checkout used to
 * “find” the customer of an account without a registered reference. Removed by
 * MIN-344, and not only from its caller: an address does not identify anyone
 * at Stripe, and attaching a minddy account to the first customer who carries the same
 * opened up the subscription, invoices and portal of another. The only authentic link
 * is `billing_accounts.stripe_customer_id`, written by us.
 */

export async function createStripeCheckoutSession(params: {
  customerId: string;
  planId: BillingPlanId;
  interval?: BillingInterval;
  userId: string;
  successUrl: string;
  cancelUrl: string;
}): Promise<StripeCheckoutSession> {
  const priceId = getStripePriceIdForPlan(params.planId, params.interval ?? "month");
  if (!priceId) {
    throw new Error(`Missing Stripe price for plan ${params.planId}`);
  }

  const body = new URLSearchParams();
  body.set("mode", "subscription");
  // Stripe sells the subscription as merchant of record. It then owns the tax,
  // payment method, invoice and shipping settings of the session: none of
  // `automatic_tax`, `tax_id_collection`, `payment_method_types`,
  // `invoice_creation` or `subscription_data[invoice_settings]` may be sent.
  body.set("managed_payments[enabled]", "true");
  // Stripe updates this customer's name and billing address from what the
  // buyer enters, since it needs both to compute the tax.
  body.set("customer", params.customerId);
  body.set("success_url", params.successUrl);
  body.set("cancel_url", params.cancelUrl);
  body.set("client_reference_id", params.userId);
  body.set("line_items[0][price]", priceId);
  body.set("line_items[0][quantity]", "1");
  // metadata.user_id on the session AND the subscription: this is what allows the
  // webhook to attach the event to the minddy account without fragile lookup.
  body.set("metadata[user_id]", params.userId);
  body.set("metadata[plan_id]", params.planId);
  body.set("subscription_data[metadata][user_id]", params.userId);
  body.set("subscription_data[metadata][plan_id]", params.planId);

  return stripeRequest<StripeCheckoutSession>({ resource: "checkoutSessions" }, body);
}

export async function createStripePortalSession(params: {
  customerId: string;
  returnUrl: string;
}): Promise<StripePortalSession> {
  const body = new URLSearchParams();
  body.set("customer", params.customerId);
  body.set("return_url", params.returnUrl);
  return stripeRequest<StripePortalSession>({ resource: "portalSessions" }, body);
}

export async function fetchStripePrice(priceId: string): Promise<StripePrice> {
  return stripeRequest<StripePrice>({ resource: "price", priceId });
}

/**
 * Closes an earlier checkout session before a new one opens (MIN-1106): each
 * stayed payable for 24 hours, and paying two left two subscriptions while
 * the account tracked only the last. Returns `complete` when that session was
 * already paid, so the caller opens no second one; a session Stripe no longer
 * knows, or one already expired, reads `closed`.
 */
export async function closeStripeCheckoutSession(
  sessionId: string,
): Promise<"closed" | "complete"> {
  try {
    await stripeRequest({ resource: "checkoutSession", sessionId, action: "expire" },
      new URLSearchParams());
    return "closed";
  } catch (error) {
    if (!(error instanceof StripeApiError)) throw error;
    if (error.status === 404) return "closed";
    const session = await stripeRequest<{ status?: string | null }>(
      { resource: "checkoutSession", sessionId });
    return session.status === "complete" ? "complete" : "closed";
  }
}

/** Subscriptions of a customer that still bill, whichever one the account tracks. */
export async function listLiveStripeSubscriptionIds(customerId: string): Promise<string[]> {
  const list = await stripeRequest<{ data?: Array<{ id: string; status: string }> }>(
    { resource: "customerSubscriptions", customerId });
  return (list.data ?? [])
    .filter((s) => s.status !== "canceled" && s.status !== "incomplete_expired")
    .map((s) => s.id);
}

export async function fetchStripeSubscription(
  subscriptionId: string
): Promise<StripeSubscription> {
  return stripeRequest<StripeSubscription>(
    { resource: "subscription", subscriptionId },
  );
}

/**
 * IMMEDIATE termination of a subscription (MIN-119) — not `cancel_at_period_end`.
 *
 * Called when someone deletes their account: you cannot let a
 * subscription whose holder no longer exists, nor continue to charge a
 * person who left. The loss of the remaining period is assumed, it is
 * the user who chooses the moment.
 *
 * Stripe for its part keeps the invoicing documents for the duration of the obligation
 * accounting: termination stops the debit, it does not erase the history.
 */
export async function cancelStripeSubscription(
  subscriptionId: string
): Promise<StripeSubscription> {
  return stripeRequest<StripeSubscription>(
    { resource: "subscription", subscriptionId },
    undefined,
    "DELETE"
  );
}

/**
 * Termination at the END OF PERIOD, and its cancellation (MIN-296).
 *
 * This is the ordinary termination, the one that is triggered from the app: the
 * period already paid is due, we do not take it back — we stop the renewal.
 * Its opposite (`resume: true`) restarts the subscription until the date
 * has passed, and this is the half that makes the gesture safe: a
 * termination that cannot be undone anywhere other than Stripe is not a
 * reversible gesture.
 *
 * Not to be confused with `cancelStripeSubscription`, which cuts IMMEDIATELY —
 * this one is only called when the account is deleted, where there is no longer
 * anyone to whom the end of its period can be left.
 */
export async function setStripeCancelAtPeriodEnd(
  subscriptionId: string,
  cancel: boolean
): Promise<StripeSubscription> {
  const body = new URLSearchParams();
  body.set("cancel_at_period_end", cancel ? "true" : "false");
  return stripeRequest<StripeSubscription>(
    { resource: "subscription", subscriptionId },
    body
  );
}

export function stripeUnixToIso(value: number | null | undefined): string | null {
  if (!value) return null;
  return new Date(value * 1000).toISOString();
}

/**
 * Current billing period for a subscription. Since API 2025-03-31
 * (“flexible” billing), `current_period_*` is carried by the item, no longer by the
 * root — we read the item first, the root falls back for old accounts.
 */
export function getStripeSubscriptionPeriod(subscription: StripeSubscription): {
  start: number | null;
  end: number | null;
} {
  const item = subscription.items.data[0];
  return {
    start: item?.current_period_start ?? subscription.current_period_start ?? null,
    end: item?.current_period_end ?? subscription.current_period_end ?? null,
  };
}

function parseStripeSignature(header: string): {
  timestamp: string | null;
  signatures: string[];
} {
  const parts = header.split(",");
  const timestamp = parts.find((part) => part.startsWith("t="))?.slice(2) ?? null;
  const signatures = parts
    .filter((part) => part.startsWith("v1="))
    .map((part) => part.slice(3));
  return { timestamp, signatures };
}

/** Verifies the `Stripe-Signature` signature (HMAC-SHA256, tolerance 300 s). */
export function verifyStripeWebhookSignature(
  payload: string,
  signatureHeader: string | null,
  secret: string
): StripeEvent {
  if (!signatureHeader) throw new Error("Missing Stripe-Signature header");

  const { timestamp, signatures } = parseStripeSignature(signatureHeader);
  if (!timestamp || signatures.length === 0) {
    throw new Error("Invalid Stripe-Signature header");
  }

  const ageSeconds = Math.abs(Math.floor(Date.now() / 1000) - Number(timestamp));
  if (!Number.isFinite(ageSeconds) || ageSeconds > 300) {
    throw new Error("Stripe webhook timestamp is outside the allowed tolerance");
  }

  const expected = crypto
    .createHmac("sha256", secret)
    .update(`${timestamp}.${payload}`, "utf8")
    .digest("hex");

  const isValid = signatures.some((signature) => {
    try {
      return crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
    } catch {
      return false;
    }
  });
  if (!isValid) throw new Error("Invalid Stripe webhook signature");

  return JSON.parse(payload) as StripeEvent;
}
