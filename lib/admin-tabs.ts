/**
 * Visibility rules of the admin dashboard (MIN-416, MIN-829): which tabs and
 * sections exist on THIS instance. Pure functions, tested — the components
 * only wire them to the capabilities hook.
 *
 * Convention: a capability state of `null` means "not known yet" (the
 * capabilities query has not resolved) and everything stays visible — no
 * flicker on first paint, and the server re-checks every route anyway.
 */

import type { CapabilityId } from "@/lib/capabilities";

export type AdminTabId = "accounts" | "costs" | "ai" | "instance";

export const ADMIN_TABS: AdminTabId[] = ["accounts", "costs", "ai", "instance"];

export const DEFAULT_ADMIN_TAB: AdminTabId = "accounts";

/**
 * Tab values of earlier releases. `finances` is a CONTRACT: the spend-guard
 * push notification still opens `/admin?tab=finances`, so it must land on the
 * cost tracking that replaced it. Overview and Users merged into Accounts;
 * Models became AI when it took the instance AI's providers (MIN-852).
 */
const LEGACY_TABS: Record<string, AdminTabId> = {
  finances: "costs",
  models: "ai",
  overview: "accounts",
  users: "accounts",
};

/** The tab a `?tab=` value names today, or `null` when it names none. */
export function resolveAdminTab(value: string | null | undefined): AdminTabId | null {
  if (!value) return null;
  if ((ADMIN_TABS as string[]).includes(value)) return value as AdminTabId;
  return LEGACY_TABS[value] ?? null;
}

/**
 * Tabs present in the rail. The “Costs” screen reads the OpenRouter
 * ledger, so an instance without shared AI (Minddy Cloud's included AI or
 * the instance AI, MIN-860) has nothing to show there and the tab disappears.
 */
export function visibleAdminTabs(sharedAiConfigured: boolean | null): AdminTabId[] {
  // The Instance tab shows the instance's health everywhere (MIN-1146); its
  // variables section is the part that depends on the instance (below).
  return ADMIN_TABS.filter((tab) => tab !== "costs" || sharedAiConfigured !== false);
}

/** Sections that act on the server itself, which minddy Cloud does not show. */
// The instance AI's providers (MIN-852) and its usage plans (MIN-864) are
// self-hosted settings too.
const SERVER_SECTIONS = new Set(["ai-providers", "costs-usage-plans", "instance-backups", "instance-git", "instance-jobs", "instance-maintenance", "instance-updates"]);

/**
 * Whether a search section has a destination: its tab is shown, the instance
 * variables (MIN-847) exist only where the environment file lets the admin
 * dashboard override them, and minddy Cloud shows no server operations.
 */
export function adminSectionVisible(
  section: { id: string; tab: AdminTabId },
  tabs: readonly AdminTabId[],
  instance: { overrides: boolean; cloud: boolean },
): boolean {
  if (!tabs.includes(section.tab)) return false;
  if (section.id === "instance-variables") return instance.overrides;
  return !(instance.cloud && SERVER_SECTIONS.has(section.id));
}

/**
 * Whether the “Gift a plan” section renders for an account. Gifting needs
 * something to gift: Stripe or the paid plans must be configured. An
 * override already in progress always keeps its section — otherwise there
 * would be no way to take it back.
 */
export function giftSectionVisible(
  managedBillingConfigured: boolean | null,
  hasOverride: boolean,
): boolean {
  return managedBillingConfigured !== false || hasOverride;
}

const INSTANCE_FEATURES: CapabilityId[] = [
  "supabase", "storage", "scheduler", "authEmail", "transactionalEmail", "managedAi", "instanceAi", "github", "gitlab",
  "webPush", "apns", "wns", "analytics", "managedBilling",
];

/**
 * The features the Instance tab's health lists, in order. One shared AI per
 * edition (MIN-860): minddy Cloud's included AI, or the instance AI of a
 * self-hosted instance. A self-hosted instance can never turn on minddy's
 * billing or reach the iOS, macOS and Windows apps (APNs and WNS need
 * minddy's own credentials), so it doesn't list them as off (MIN-1151).
 */
export function instanceFeatureOrder(cloud: boolean): CapabilityId[] {
  const hidden: CapabilityId[] = cloud ? ["instanceAi"] : ["managedAi", "managedBilling", "apns", "wns"];
  return INSTANCE_FEATURES.filter((id) => !hidden.includes(id));
}
