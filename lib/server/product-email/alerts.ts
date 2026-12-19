import "server-only";

import { getTranslations } from "next-intl/server";

import { getServiceClient } from "@/lib/supabase-service";
import { resolveProductEmailPrefs } from "@/lib/product-email-prefs";
import type { Locale } from "@/i18n/config";

import { productEmailEnabled, productEmailOrigin } from "./config";
import { countDeliveriesSince, deliverOnce } from "./deliveries";
import { renderProductEmail, type RenderedProductEmail } from "./layout";
import { emailLocale, productEmailFooter, unsubscribeLinks } from "./recipient";
import { sendProductEmail } from "./send";

/**
 * Usage alerts (MIN-1217): emails an event in the account sends, never a
 * report of what the person did. Each one names the event, what it changes
 * and what the person can do, and nothing else.
 *
 * Three limits keep them rare:
 * - none in the first week after sign-up, while the onboarding email is the
 *   only one the account gets;
 * - at most one usage alert a day, whatever triggered it;
 * - each trigger once per period, through its dedupe key (the usage limit:
 *   once per usage period).
 */

export const ALERTS_QUIET_AFTER_SIGNUP_MS = 7 * 24 * 60 * 60_000;
export const ALERTS_MIN_GAP_MS = 24 * 60 * 60_000;

/** Whether an alert may go to an account, before its own dedupe key. */
export function alertAllowed(params: {
  signedUpAt: Date;
  now: Date;
  alertsInLastGap: number;
}): boolean {
  if (params.now.getTime() - params.signedUpAt.getTime() < ALERTS_QUIET_AFTER_SIGNUP_MS) return false;
  return params.alertsInLastGap === 0;
}

export type UsageLimitSource = "managed" | "instancePlan";

export interface UsageLimitEvent {
  userId: string;
  source: UsageLimitSource;
  /** When the usage period began: one alert per period. */
  periodStart: string;
  /** When the usage resets. */
  periodEnd: string;
}

function formatResetDate(iso: string, locale: Locale): string {
  return new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" }).format(new Date(iso));
}

export async function renderUsageLimitEmail(params: {
  userId: string;
  locale: Locale;
  source: UsageLimitSource;
  periodEnd: string;
  origin?: string;
}): Promise<RenderedProductEmail & { oneClickUnsubscribeUrl: string }> {
  const origin = params.origin ?? productEmailOrigin();
  const t = await getTranslations({ locale: params.locale, namespace: "ProductEmail.usageLimit" });
  const links = unsubscribeLinks(params.userId, "alerts", origin);
  const date = formatResetDate(params.periodEnd, params.locale);
  const managed = params.source === "managed";
  const rendered = renderProductEmail({
    locale: params.locale,
    origin,
    subject: t("subject"),
    preheader: t("preheader", { date }),
    title: t("title"),
    paragraphs: [managed ? t("managedBody", { date }) : t("instanceBody", { date })],
    // A usage plan has nothing to buy: past it, the account's own key keeps
    // its AI going (components/usage-indicator.tsx says the same).
    cta: managed
      ? { label: t("managedCta"), href: `${origin}/billing` }
      : { label: t("instanceCta"), href: `${origin}/settings?tab=ai` },
    footer: await productEmailFooter(params.locale, "alerts", links, origin),
  });
  return { ...rendered, oneClickUnsubscribeUrl: links.oneClick };
}

/**
 * Accounts and periods this process already handled, with the time it may
 * look again: an account past its limit is refused on every AI call, and only
 * the first refusal of a period needs to reach the database. An alert held
 * back by the limits above is looked at again an hour later.
 */
const handled = new Map<string, number>();
const HANDLED_MAX = 5_000;
const RETRY_HELD_MS = 60 * 60_000;

/**
 * Emails the account that it reached its AI usage limit, once per usage
 * period. Best effort: call it outside the request's critical path.
 */
export async function notifyUsageLimitReached(event: UsageLimitEvent, now = new Date()): Promise<void> {
  if (!productEmailEnabled()) return;
  const memo = `${event.userId}:${event.periodStart}`;
  if ((handled.get(memo) ?? 0) > now.getTime()) return;
  if (handled.size >= HANDLED_MAX) handled.clear();
  handled.set(memo, Number.POSITIVE_INFINITY);

  const service = getServiceClient();
  const { data, error } = await service.auth.admin.getUserById(event.userId);
  const user = data?.user;
  if (error || !user?.email || !user.email_confirmed_at) return;
  if (user.app_metadata?.address_unverified === true) return;
  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
  if (!resolveProductEmailPrefs(meta).alerts) return;

  const recent = await countDeliveriesSince(service, event.userId, "alerts", new Date(now.getTime() - ALERTS_MIN_GAP_MS));
  if (recent === null) {
    handled.set(memo, now.getTime() + RETRY_HELD_MS);
    return;
  }
  if (!alertAllowed({ signedUpAt: new Date(user.created_at), now, alertsInLastGap: recent })) {
    // Still in the first week, or another alert went out today: a later
    // refusal in the same period may try again.
    handled.set(memo, now.getTime() + RETRY_HELD_MS);
    return;
  }

  const locale = emailLocale(meta.locale);
  const to = user.email;
  const outcome = await deliverOnce(
    service,
    { userId: event.userId, category: "alerts", kind: "usage_limit", dedupeKey: `usage_limit:${event.periodStart}` },
    async () => {
      const email = await renderUsageLimitEmail({ userId: event.userId, locale, source: event.source, periodEnd: event.periodEnd });
      return sendProductEmail({ to, ...email });
    },
  );
  if (outcome === "failed") handled.set(memo, now.getTime() + RETRY_HELD_MS);
}

/** Tests only: forget what this process handled. */
export function resetUsageLimitMemo(): void {
  handled.clear();
}
