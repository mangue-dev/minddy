import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import type { ProductEmailCategory } from "@/lib/product-email-prefs";

/**
 * The log of product emails sent (MIN-1217), `product_email_deliveries`.
 *
 * A delivery is CLAIMED before its email leaves: the unique
 * `(user_id, dedupe_key)` makes the second of two overlapping runs give up, so
 * nobody receives the same email twice. A send that fails releases its claim
 * so a later run tries again.
 */

export interface DeliveryClaim {
  userId: string;
  category: ProductEmailCategory;
  kind: string;
  dedupeKey: string;
}

export type ClaimResult = "claimed" | "taken" | "failed";

export async function claimDelivery(service: SupabaseClient, claim: DeliveryClaim): Promise<ClaimResult> {
  const { error } = await service.from("product_email_deliveries").insert({
    user_id: claim.userId,
    category: claim.category,
    kind: claim.kind,
    dedupe_key: claim.dedupeKey,
  });
  if (!error) return "claimed";
  if (error.code === "23505") return "taken";
  console.error("[product-email] delivery_claim_failed", { code: error.code });
  return "failed";
}

export async function releaseDelivery(service: SupabaseClient, userId: string, dedupeKey: string): Promise<void> {
  const { error } = await service
    .from("product_email_deliveries")
    .delete()
    .eq("user_id", userId)
    .eq("dedupe_key", dedupeKey);
  if (error) console.error("[product-email] delivery_release_failed", { code: error.code });
}

/** How many emails of a list the account received since `since`; null when unreadable. */
export async function countDeliveriesSince(
  service: SupabaseClient,
  userId: string,
  category: ProductEmailCategory,
  since: Date,
): Promise<number | null> {
  const { count, error } = await service
    .from("product_email_deliveries")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("category", category)
    .gte("sent_at", since.toISOString());
  if (error) {
    console.error("[product-email] delivery_count_failed", { code: error.code });
    return null;
  }
  return count ?? 0;
}

/**
 * Claim, send, and release the claim when the send fails. Returns whether
 * the email left.
 */
export async function deliverOnce(
  service: SupabaseClient,
  claim: DeliveryClaim,
  send: () => Promise<boolean>,
): Promise<"sent" | "skipped" | "failed"> {
  const claimed = await claimDelivery(service, claim);
  if (claimed === "taken") return "skipped";
  if (claimed === "failed") return "failed";
  let sent = false;
  try {
    sent = await send();
  } finally {
    if (!sent) await releaseDelivery(service, claim.userId, claim.dedupeKey);
  }
  return sent ? "sent" : "failed";
}
