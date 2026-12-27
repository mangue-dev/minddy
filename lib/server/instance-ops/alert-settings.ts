import "server-only";

import type { InstanceAlertsView } from "@/lib/instance-ops";
import { getAppConfigValue, setAppConfigValue } from "@/lib/server/app-config";
import { instanceEmailConfigured } from "@/lib/server/instance-admin-email";
import { getServiceClient } from "@/lib/supabase-service";

/** The one switch of the alerts about this server (MIN-1294), on by default. */
const ENABLED_KEY = "instance_alerts_enabled";

export async function instanceAlertsEnabled(): Promise<boolean> {
  return (await getAppConfigValue(ENABLED_KEY)) !== "0";
}

export async function instanceAlertsView(): Promise<InstanceAlertsView> {
  return { enabled: await instanceAlertsEnabled(), email: instanceEmailConfigured() };
}

/**
 * Turns the alerts on or off for every administrator. Off also forgets the
 * watched problems: one that is still there when the alerts come back on is
 * told again.
 */
export async function setInstanceAlertsEnabled(enabled: boolean): Promise<void> {
  await setAppConfigValue(ENABLED_KEY, enabled ? "1" : "0");
  if (enabled) return;
  const { error } = await getServiceClient().from("instance_alerts").delete().neq("alert", "");
  if (error) throw new Error(`Unable to clear the instance alerts: ${error.message}`);
}
