import { NextResponse, type NextRequest } from "next/server";
import { getTranslations } from "next-intl/server";

import { hasMfaEnabled } from "@/lib/mfa";
import { passwordMeetsPolicy } from "@/lib/password-policy";
import { countAccountAccess } from "@/lib/server/account-access";
import { getAuthedUser } from "@/lib/server/api-auth";
import { expireRunnerPairings } from "@/lib/server/code-sessions/runners";
import {
  REAUTH_REQUIRED_CODE,
  hasFreshAal2Verification,
  hasFreshRecoveryOrPrimaryAuthentication,
} from "@/lib/server/reauth";

/**
 * Completes a password reset behind the same verified-session and MFA boundary
 * as every other authenticated API mutation. A recovery link only creates an
 * AAL1 session; accounts protected by MFA must elevate it to AAL2 first.
 *
 * The session must come from the recovery link, or another sign-in, of the
 * last 15 minutes (MIN-1106): any open session could otherwise set a new
 * password, and that password then confirms an account deletion. The other
 * sessions are signed out once the password changed.
 *
 * Runners, connected apps and API keys keep their access (MIN-1282): the
 * answer counts them in `access`, so that the page can offer to cut them
 * (`DELETE /api/account/access`). `access` is null when they could not be
 * counted. Only a pairing code nobody used yet ends here: whoever asked for it
 * could otherwise still connect a machine.
 */
export async function POST(request: NextRequest) {
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;
  if (!hasFreshRecoveryOrPrimaryAuthentication(auth.claims)) {
    const t = await getTranslations("Auth");
    return NextResponse.json(
      { error: t("resetExpiredBody"), code: REAUTH_REQUIRED_CODE },
      { status: 403 }
    );
  }
  if (
    hasMfaEnabled(auth.claims.app_metadata) &&
    !hasFreshAal2Verification(auth.claims)
  ) {
    const t = await getTranslations("ApiErrors");
    return NextResponse.json(
      { error: t("mfaReauthTooOld"), code: REAUTH_REQUIRED_CODE },
      { status: 403 }
    );
  }

  let password: string;
  try {
    const body: unknown = await request.json();
    if (!body || typeof body !== "object") throw new Error("not an object");
    const candidate = (body as { password?: unknown }).password;
    if (typeof candidate !== "string" || !passwordMeetsPolicy(candidate)) {
      return NextResponse.json({ error: "Invalid password" }, { status: 400 });
    }
    password = candidate;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const { error } = await auth.supabase.auth.updateUser({ password });
  if (error) {
    const status =
      typeof error.status === "number" && error.status >= 400 && error.status < 500
        ? error.status
        : 500;
    return NextResponse.json(
      { error: error.message, code: error.code },
      { status }
    );
  }

  // Whoever held another session no longer holds the account. Best effort:
  // the password is already changed, and the refresh tokens expire anyway.
  try {
    await auth.supabase.auth.signOut({ scope: "others" });
  } catch {
    console.warn("[password-reset] other_sessions_sign_out_failed");
  }

  try {
    await expireRunnerPairings(auth.user.id);
  } catch {
    console.warn("[password-reset] pairing_codes_expiry_failed");
  }

  const access = await countAccountAccess(auth.user.id).catch(() => {
    console.warn("[password-reset] access_count_failed");
    return null;
  });
  return NextResponse.json({ ok: true, access });
}
