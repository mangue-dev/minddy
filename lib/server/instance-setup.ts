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

export interface InstanceSetup {
  /** `null` when the step does not concern the account: minddy Cloud, or not an administrator. */
  step: "pending" | "done" | null;
  /**
   * The account administers this instance but has no second factor yet, and
   * the instance requires one: the onboarding asks for it first (MIN-1223).
   */
  needsTwoFactor: boolean;
}

/** Where this account stands with the administrator's onboarding steps. */
export async function instanceSetupFor(
  user: Pick<User, "id"> | null | undefined,
  claims: Record<string, unknown> | null | undefined,
): Promise<InstanceSetup> {
  if (getDeploymentEdition() === "cloud") return { step: null, needsTwoFactor: false };
  const access = await getAdminAccess(user, claims);
  if (access === "none") return { step: null, needsTwoFactor: false };
  return {
    step: (await getAppConfigValue(INSTANCE_SETUP_CONFIG_KEY)) ? "done" : "pending",
    needsTwoFactor: access === "needsTwoFactor",
  };
}

/** Closes the step for the whole instance; the first stamp is kept. */
export async function completeInstanceSetup(now = new Date()): Promise<void> {
  await insertAppConfigValueIfAbsent(INSTANCE_SETUP_CONFIG_KEY, now.toISOString());
}
