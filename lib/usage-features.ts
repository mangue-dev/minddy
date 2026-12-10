import {
  BILLABLE_FEATURES,
  FEATURE_LABEL_KEYS as REGISTRY_LABEL_KEYS,
  USER_BILLED_INTERNAL_FEATURES,
  type BillableFeature,
  type UserBilledInternalFeature,
} from "@/lib/ai-features";
import type { MessageKey } from "@/lib/i18n-keys";

/**
 * The name a user reads on a line of their usage history.
 *
 * The budget bar speaks in SEGMENTS (`USAGE_SEGMENTS`): six families, six
 * colours, because a bar with eighteen shares cannot be read. The history shows
 * gestures: one line is one run, and "Automations" does not say what happened.
 * Smart Assign and Smart Fill share a segment, so the segment keeps the icon
 * and colour and the label names the exact feature.
 *
 * `import_map` and `brief_split` are part of it although they are absent from
 * `BILLABLE_FEATURES`: they are charged to a user (`billTo: userId`), so they
 * appear in their history, and without a label they would fall back to
 * "Numo". They stay out of the bar, which `BILLABLE_FEATURES` fills.
 *
 * `landing_demo` is not here: it is billed to the platform, so no account has a
 * line for it.
 */
export const USAGE_HISTORY_FEATURES = [
  ...BILLABLE_FEATURES,
  ...USER_BILLED_INTERNAL_FEATURES,
] as const;

export type UsageHistoryFeature = BillableFeature | UserBilledInternalFeature;

/**
 * Label of each feature, USER side: the vocabulary of the product, not that of
 * the ledger. The finance admin has its own, deliberately technical table
 * (`Admin.finance.features`): there you read a margin, here you recall a gesture.
 * Typed with `MessageKey` so a wrong key does not compile.
 */
export const FEATURE_LABEL_KEYS: Record<UsageHistoryFeature, MessageKey<"Billing">> = REGISTRY_LABEL_KEYS;

/**
 * The feature of a ledger line, if the user has a word for it.
 *
 * Returns `null` for anything unnameable (a feature removed from the code but
 * still stored, `landing_demo` that landed there by accident): the caller falls
 * back to the segment name, which stays true. Never build an i18n key from a
 * stored value without going through here, or the raw key shows on screen.
 */
export function toUsageHistoryFeature(feature: string): UsageHistoryFeature | null {
  return (USAGE_HISTORY_FEATURES as readonly string[]).includes(feature)
    ? (feature as UsageHistoryFeature)
    : null;
}
