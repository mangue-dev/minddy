import { NextResponse, type NextRequest } from "next/server";
import { normalizeEmailAddress } from "@/lib/auth-entry";
import { signupMetadata } from "@/lib/auth-signup";
import { UNVERIFIED_ADDRESS_FLAG } from "@/lib/server/address-trust";
import { isPreviewEnv } from "@/lib/env";
import { passwordMeetsPolicy } from "@/lib/password-policy";
import { capability } from "@/lib/server/capabilities";
import { getClientIp } from "@/lib/server/request-ip";
import { rateLimitRefusal } from "@/lib/server/session-rate-limit";
import { supabaseServerFetch } from "@/lib/server/supabase-fetch";
import { findAuthUserByEmail } from "@/lib/server/auth-users";
import { getRuntimeConfig } from "@/lib/runtime-config";
import { getServiceClient } from "@/lib/supabase-service";

/**
 * Sign-up on an instance whose Supabase Auth sends no mail (MIN-855).
 *
 * Supabase Auth's own sign-up waits for a confirmation link that would never
 * arrive, so the account is created here, already confirmed, and the screen
 * then signs in with the password. The address is not verified: that is the
 * documented trust model of an instance without mail (docs/self-hosting-auth.md).
 *
 * The rules of the Auth sign-up still hold: closed sign-ups stay closed (and
 * the desktop app's own local instance closes them whatever Auth says), the
 * password policy applies, and the route is rate-limited per client and per
 * address. With Auth mail on, the route refuses and the screen uses Auth.
 */

const PASSWORD_MAX = 72; // bcrypt truncates past 72 bytes; Auth refuses longer.
type SignupError = "auth_email_on" | "signups_closed" | "invalid_email" | "weak_password" | "exists" | "failed";

function refuse(error: SignupError, status: number) {
  return NextResponse.json({ error }, { status, headers: { "Cache-Control": "private, no-store" } });
}

/** Supabase Auth's `disable_signup`, read from its public settings. Fails closed. */
async function signupsOpen(): Promise<boolean> {
  const { supabaseUrl, supabaseAnonKey } = getRuntimeConfig().public;
  if (!supabaseUrl || !supabaseAnonKey) return false;
  try {
    const response = await supabaseServerFetch(`${supabaseUrl.replace(/\/$/, "")}/auth/v1/settings`, {
      headers: { apikey: supabaseAnonKey },
      cache: "no-store",
    });
    if (!response.ok) return false;
    const settings = (await response.json()) as { disable_signup?: unknown };
    return settings.disable_signup !== true;
  } catch {
    return false;
  }
}

export async function POST(request: NextRequest) {
  // The desktop app's local instance has one account, its owner's (MIN-1163).
  if (getRuntimeConfig().public.signupsClosed) return refuse("signups_closed", 403);
  if (capability("authEmail").configured) return refuse("auth_email_on", 409);
  if (isPreviewEnv()) return refuse("signups_closed", 403);

  const refusedClient = rateLimitRefusal(`ip:${getClientIp(request)}`, "auth-signup", {
    limit: 10,
    windowMs: 10 * 60_000,
  });
  if (refusedClient) return refusedClient;

  let body: { email?: unknown; password?: unknown; data?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }
  const email = normalizeEmailAddress(body.email);
  if (!email) return refuse("invalid_email", 400);
  const password = typeof body.password === "string" ? body.password : "";
  if (password.length > PASSWORD_MAX || !passwordMeetsPolicy(password)) return refuse("weak_password", 400);

  const refusedAddress = rateLimitRefusal(`email:${email}`, "auth-signup", { limit: 5, windowMs: 10 * 60_000 });
  if (refusedAddress) return refusedAddress;

  if (!(await signupsOpen())) return refuse("signups_closed", 403);

  const service = getServiceClient();
  const metadata = signupMetadata(body.data);
  const { error } = await service.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: metadata,
    // Confirmed for Auth so the password signs in, but never proven: no
    // right granted by address follows from it while the instance has mail.
    app_metadata: { [UNVERIFIED_ADDRESS_FLAG]: true },
  });
  if (!error) return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "private, no-store" } });

  if (error.code !== "email_exists") {
    // Auth's own password checks (such as a leaked-password list) answer 422.
    if (error.code === "weak_password") return refuse("weak_password", 400);
    console.error("[auth/signup] account creation failed:", error.code ?? error.status);
    return refuse("failed", 500);
  }

  // An account left unconfirmed by an earlier sign-up, from when Auth still
  // tried to send mail, proves nothing: it is completed with this password.
  // An account confirmed by phone belongs to someone, even with an unconfirmed
  // address: a new password would hand it over (GHSA-r7g6-jjgr-mh3q, fixed in
  // Auth 2.199.0).
  const existing = await findAuthUserByEmail(service, email).catch(() => null);
  if (!existing || existing.email_confirmed_at || existing.phone_confirmed_at) return refuse("exists", 409);
  const { error: updateError } = await service.auth.admin.updateUserById(existing.id, {
    password,
    email_confirm: true,
    user_metadata: { ...existing.user_metadata, ...metadata },
    app_metadata: { [UNVERIFIED_ADDRESS_FLAG]: true },
  });
  if (updateError) {
    console.error("[auth/signup] completing an unconfirmed account failed:", updateError.code ?? updateError.status);
    return refuse(updateError.code === "weak_password" ? "weak_password" : "failed", updateError.code === "weak_password" ? 400 : 500);
  }
  return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "private, no-store" } });
}
