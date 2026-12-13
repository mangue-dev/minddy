import "server-only";

import { NextResponse } from "next/server";
import type { User } from "@supabase/supabase-js";
import { getTranslations } from "next-intl/server";

import { isForgeRelayOptedOut } from "@/lib/forge-relay";
import { getDeploymentEdition } from "@/lib/env";
import { isAdminUser } from "@/lib/server/admin";

/**
 * The answer of a connect route when no forge channel can serve it (MIN-854).
 * Says why and what to do instead of a bare "not available":
 * - `git_relay_unavailable`: the managed relay is the channel but could not
 *   register the instance (Administration → Instance shows the cause);
 * - `git_provider_off`: no operator-owned app and the relay is turned off.
 * An administrator is pointed at the admin dashboard, anyone else at them.
 * minddy Cloud keeps the generic message: its users have no administrator
 * to ask.
 */
export const GIT_RELAY_UNAVAILABLE = "git_relay_unavailable";
export const GIT_PROVIDER_OFF = "git_provider_off";

export async function gitProviderUnavailable(auth: {
  user: Pick<User, "id">;
  claims: Record<string, unknown> | null | undefined;
}): Promise<NextResponse> {
  const t = await getTranslations("ApiErrors");
  if (getDeploymentEdition() === "cloud") {
    return NextResponse.json({ error: t("gitProviderNotConfigured") }, { status: 503 });
  }
  const admin = await isAdminUser(auth.user, auth.claims).catch(() => false);
  const code = isForgeRelayOptedOut(process.env) ? GIT_PROVIDER_OFF : GIT_RELAY_UNAVAILABLE;
  const key = code === GIT_PROVIDER_OFF
    ? admin ? "gitProviderOffAdmin" : "gitProviderOff"
    : admin ? "gitRelayUnavailableAdmin" : "gitRelayUnavailable";
  return NextResponse.json({ error: t(key), code }, { status: 503 });
}
