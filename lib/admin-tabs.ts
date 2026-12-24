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
import type { InstanceVariableTheme } from "@/lib/instance-variables";

export type AdminTabId = "accounts" | "costs" | "ai" | "instance" | "variables";

export const ADMIN_TABS: AdminTabId[] = ["accounts", "costs", "ai", "instance", "variables"];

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
 * The instance variables had a section of the Instance tab before they got
 * their own tab (MIN-1185): a link of that time, `?tab=instance#instance-variables`
 * or to one variable's row, opens the Variables tab.
 */
export function movedToVariablesTab(tab: AdminTabId | null, hash: string): boolean {
  return tab === "instance" && /^#instance-variables?(?:-|$)/.test(hash);
}

/**
 * Tabs present in the rail. The “Costs” screen reads the OpenRouter
 * ledger, so an instance without shared AI (Minddy Cloud's included AI or
 * the instance AI, MIN-860) has nothing to show there and the tab disappears.
 */
export function visibleAdminTabs(
  sharedAiConfigured: boolean | null,
  cloud: boolean | null = null,
  instanceOverrides = false,
): AdminTabId[] {
  // The Instance tab shows the instance's health everywhere (MIN-1146). The
  // Variables tab configures the server: minddy Cloud shows it only when its
  // environment file turns editing on (MIN-654).
  return ADMIN_TABS.filter((tab) =>
    (tab !== "costs" || sharedAiConfigured !== false) &&
    (tab !== "variables" || cloud !== true || instanceOverrides));
}

/** Sections that act on the server itself, which minddy Cloud does not show. */
// The instance AI's providers (MIN-852) and its usage plans (MIN-864) are
// self-hosted settings too.
const SERVER_SECTIONS = new Set(["ai-providers", "costs-usage-plans", "instance-backups", "instance-git", "instance-jobs", "instance-maintenance", "instance-updates"]);

/** The model of each role, which a self-hosted instance without a provider does not show (MIN-1297). */
const ROLE_SECTIONS = new Set(["models-assistant", "models-embeddings", "models-voice", "models-decision"]);

/**
 * Whether the AI tab offers a model per role: a role runs on a provider, so a
 * self-hosted instance has none to choose until one is added. Unknown (`null`)
 * keeps them, like every other section.
 */
export function modelRolesVisible(instance: { cloud: boolean; sharedAi: boolean | null }): boolean {
  return instance.cloud || instance.sharedAi !== false;
}

/**
 * Whether a search section has a destination: its tab is shown, minddy Cloud
 * shows no server operations, and an instance without an AI provider shows no
 * model roles. The Variables tab always opens on a
 * self-hosted instance, if only to say how to turn editing on (MIN-1185).
 */
export function adminSectionVisible(
  section: { id: string; tab: AdminTabId },
  tabs: readonly AdminTabId[],
  instance: { cloud: boolean; sharedAi: boolean | null },
): boolean {
  if (!tabs.includes(section.tab)) return false;
  if (ROLE_SECTIONS.has(section.id) && !modelRolesVisible(instance)) return false;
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
 * The group of the Variables tab that holds each capability's variables
 * (MIN-1185); the group's header shows the capability's state. The others are
 * set in the configuration file alone (the database, storage, the scheduler)
 * or by minddy Cloud itself. The instance AI's providers are added in the AI
 * tab, but its group holds where the recommended models come from.
 */
export const CAPABILITY_VARIABLE_THEMES: Partial<Record<CapabilityId, InstanceVariableTheme>> = {
  authEmail: "email",
  transactionalEmail: "email",
  github: "forges",
  gitlab: "forges",
  instanceAi: "ai",
  analytics: "analytics",
};

/** The capabilities a group of the Variables tab configures, in the Instance tab's order. */
export function themeCapabilities(theme: InstanceVariableTheme): CapabilityId[] {
  return instanceFeatureOrder(false).filter((id) => CAPABILITY_VARIABLE_THEMES[id] === theme);
}

/** The anchor of a group of the Variables tab. */
export function variableThemeAnchor(theme: InstanceVariableTheme): string {
  return `instance-theme-${theme}`;
}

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
