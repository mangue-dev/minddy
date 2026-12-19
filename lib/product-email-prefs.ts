// Account preferences for product email (MIN-1217): which kinds of email
// minddy may send about the product itself. Stored in the account's auth
// `user_metadata` like the Inbox switches (lib/notification-prefs.ts): one key
// per category, and only an explicit `false` turns a category off. Server
// safe: the unsubscribe route, the senders and the settings screen share this
// resolver.

export const EMAIL_ONBOARDING_META_KEY = "email_onboarding";
export const EMAIL_ALERTS_META_KEY = "email_alerts";
export const EMAIL_ANNOUNCEMENTS_META_KEY = "email_announcements";

/**
 * Three lists, each with its own switch and its own unsubscribe link:
 * - `onboarding`: the email sent an hour after sign-up;
 * - `alerts`: emails an event in the account sends, such as reaching the AI
 *   usage limit;
 * - `announcements`: major releases and betas.
 *
 * The order is the settings screen's.
 */
export const PRODUCT_EMAIL_CATEGORIES = ["onboarding", "alerts", "announcements"] as const;

export type ProductEmailCategory = (typeof PRODUCT_EMAIL_CATEGORIES)[number];

export type ProductEmailPrefs = Record<ProductEmailCategory, boolean>;

export const PRODUCT_EMAIL_CATEGORY_META_KEYS: Record<ProductEmailCategory, string> = {
  onboarding: EMAIL_ONBOARDING_META_KEY,
  alerts: EMAIL_ALERTS_META_KEY,
  announcements: EMAIL_ANNOUNCEMENTS_META_KEY,
};

export function isProductEmailCategory(value: unknown): value is ProductEmailCategory {
  return typeof value === "string" && (PRODUCT_EMAIL_CATEGORIES as readonly string[]).includes(value);
}

/** Read the product email preferences from a user's auth user_metadata. */
export function resolveProductEmailPrefs(
  meta: Record<string, unknown> | null | undefined,
): ProductEmailPrefs {
  return {
    onboarding: meta?.[EMAIL_ONBOARDING_META_KEY] !== false,
    alerts: meta?.[EMAIL_ALERTS_META_KEY] !== false,
    announcements: meta?.[EMAIL_ANNOUNCEMENTS_META_KEY] !== false,
  };
}
