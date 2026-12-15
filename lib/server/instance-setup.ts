import "server-only";

import { getDeploymentEdition } from "@/lib/env";
import { getAdminAccess } from "@/lib/server/admin";
import { getAppConfigValue, insertAppConfigValueIfAbsent } from "@/lib/server/app-config";
import type { User } from "@supabase/supabase-js";

/**
 * The "Set up your instance" step of a self-hosted instance's onboarding
 * (MIN-1167). It belongs to the instance, not to an account: the first
 * administrator who finishes or skips it closes it for every administrator.
 * The stamp is an `app_config` row holding the moment it was closed.
 */
export const INSTANCE_SETUP_CONFIG_KEY = "instance_setup_completed_at";

/**
 * Where this account stands with the step: `null` when it does not concern
 * it (minddy Cloud, or not an administrator). An administrator who still has
 * to enable two-factor authentication sees the step too: the step tells them
 * to enable it before changing the settings.
 */
export type InstanceSetupStep = "pending" | "done";

export async function instanceSetupStepFor(
  user: Pick<User, "id"> | null | undefined,
  claims: Record<string, unknown> | null | undefined,
): Promise<InstanceSetupStep | null> {
  if (getDeploymentEdition() === "cloud") return null;
  if ((await getAdminAccess(user, claims)) === "none") return null;
  return (await getAppConfigValue(INSTANCE_SETUP_CONFIG_KEY)) ? "done" : "pending";
}

/** Closes the step for the whole instance; the first stamp is kept. */
export async function completeInstanceSetup(now = new Date()): Promise<void> {
  await insertAppConfigValueIfAbsent(INSTANCE_SETUP_CONFIG_KEY, now.toISOString());
}
