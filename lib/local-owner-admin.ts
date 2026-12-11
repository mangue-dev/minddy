/**
 * Administration without a second factor on the desktop app's own local
 * instance (MIN-857).
 *
 * Everywhere else an administrator needs a verified TOTP factor and an AAL2
 * session. On the minddy the desktop app installed on this computer, that
 * factor protects nothing: whoever can use the computer can already read the
 * instance's service key in its folder. The installer therefore writes
 * `MINDDY_LOCAL_OWNER_ADMIN=1` into the instance's `.env.local`, and its
 * administrators reach the dashboard with their password alone.
 *
 * The marker counts only when the edition is self-hosted and the instance's
 * public address is a loopback address. Copied to a server, it is refused:
 * the server keeps the usual rule, and the self-hosted doctor reports the
 * marker. The key is never read from the database (`lib/instance-variables.ts`).
 *
 * Isomorphic and pure, so the server gate and its tests share it.
 */

import { resolveDeploymentEdition } from "@/lib/env";

/** The variable the desktop installer writes; only `1` turns it on. */
export const LOCAL_OWNER_ADMIN_KEY = "MINDDY_LOCAL_OWNER_ADMIN";

/**
 * `off`: no marker, the usual rule. `active`: the marker applies. `refused`:
 * a marker is present where it may not apply, so the usual rule stays.
 */
export type LocalOwnerAdmin = "off" | "active" | "refused";

export interface LocalOwnerAdminEnvironment {
  MINDDY_LOCAL_OWNER_ADMIN?: string;
  MINDDY_EDITION?: string;
  MINDDY_PUBLIC_APP_URL?: string;
}

/** Whether an origin points at this computer only: localhost, 127.0.0.0/8 or ::1. */
export function isLoopbackOrigin(value: string | undefined): boolean {
  if (!value?.trim()) return false;
  let hostname: string;
  try {
    const url = new URL(value.trim());
    if (url.protocol !== "http:" && url.protocol !== "https:") return false;
    hostname = url.hostname.toLowerCase();
  } catch {
    return false;
  }
  if (hostname === "localhost" || hostname === "[::1]") return true;
  return /^127\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(hostname);
}

export function resolveLocalOwnerAdmin(env: LocalOwnerAdminEnvironment): LocalOwnerAdmin {
  const marker = env.MINDDY_LOCAL_OWNER_ADMIN?.trim();
  if (!marker || marker === "0") return "off";
  if (marker !== "1") return "refused";
  let edition;
  try {
    edition = resolveDeploymentEdition(env);
  } catch {
    return "refused";
  }
  return edition === "self-hosted" && isLoopbackOrigin(env.MINDDY_PUBLIC_APP_URL) ? "active" : "refused";
}
