import "server-only";

import { updateAccountSettings } from "@/lib/server/account-settings";
import { PRODUCT_EMAIL_CATEGORY_META_KEYS } from "@/lib/product-email-prefs";

import type { UnsubscribeGrant } from "./unsubscribe-token";

/**
 * Turns one email list off for the account a verified unsubscribe token
 * names, through the same update as the email switches in Account settings.
 */
export async function applyUnsubscribe(grant: UnsubscribeGrant): Promise<boolean> {
  const result = await updateAccountSettings({
    userId: grant.userId,
    input: { [PRODUCT_EMAIL_CATEGORY_META_KEYS[grant.category]]: false },
  });
  if (!result.ok) console.error("[product-email] unsubscribe_failed");
  return result.ok;
}
