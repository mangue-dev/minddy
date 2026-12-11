import "server-only";

import type { User } from "@supabase/supabase-js";

import { NextResponse, type NextRequest } from "next/server";
import { getAuthedUserAlongside, type AuthedResult } from "@/lib/server/api-auth";
import { getServiceClient } from "@/lib/supabase-service";
import { hasTrustedAddress } from "@/lib/server/address-trust";
import { hasMfaEnabled } from "@/lib/mfa";
import { hasFreshAal2Verification, hasFreshPrimaryAuthentication } from "@/lib/server/reauth";
import { resolveLocalOwnerAdmin } from "@/lib/local-owner-admin";
import { BACKEND_REQUEST_TIMEOUT_MS } from "@/lib/backend-availability";

async function withBackendDeadline<T>(operation: Promise<T>): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      operation,
      new Promise<never>((_resolve, reject) => {
        timer = setTimeout(
          () => reject(new Error("live authorization check timed out")),
          BACKEND_REQUEST_TIMEOUT_MS,
        );
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/** Central authorization gate for the admin dashboard and every admin API. */
export function adminEmailAllowlist(): string[] {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
}

/** Whether an address is currently present in `ADMIN_EMAILS`. */
export function isAdminEmail(email: string | null | undefined): boolean {
  return !!email && adminEmailAllowlist().includes(email.trim().toLowerCase());
}

/** Whether signed application metadata grants the admin role. */
export function hasAdminRole(
  user: Pick<User, "app_metadata"> | null | undefined
): boolean {
  return (user?.app_metadata as { role?: string } | undefined)?.role === "admin";
}

const SESSION_ID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * Where an account stands with the admin dashboard. `needsTwoFactor`: it
 * would be an administrator but has no verified TOTP factor yet, so the
 * dashboard explains how to enable one instead of sending it home (MIN-857).
 */
export type AdminAccess = "admin" | "needsTwoFactor" | "none";

let refusedMarkerReported = false;

/**
 * Whether administrators may skip the second factor: only on the desktop
 * app's own local instance (`lib/local-owner-admin.ts`). Read on every call,
 * like the allowlist. A marker found where it may not apply is logged once.
 */
export function secondFactorWaived(): boolean {
  const state = resolveLocalOwnerAdmin({
    MINDDY_LOCAL_OWNER_ADMIN: process.env.MINDDY_LOCAL_OWNER_ADMIN,
    MINDDY_EDITION: process.env.MINDDY_EDITION,
    MINDDY_PUBLIC_APP_URL: process.env.MINDDY_PUBLIC_APP_URL,
  });
  if (state === "refused" && !refusedMarkerReported) {
    refusedMarkerReported = true;
    console.warn(
      "[admin] MINDDY_LOCAL_OWNER_ADMIN is ignored: it applies only to a self-hosted instance served on a loopback address.",
    );
  }
  return state === "active";
}

/**
 * Whether an administrator's session may make a change that hands out or
 * takes back administration: a second factor presented in the last minutes,
 * or, where the waiver applies to an account without one, a recent sign-in.
 */
export function hasFreshAdminFactor(claims: Record<string, unknown>): boolean {
  if (hasFreshAal2Verification(claims)) return true;
  return secondFactorWaived() && !hasMfaEnabled(claims.app_metadata) && hasFreshPrimaryAuthentication(claims);
}

/** A signed session for this user, with a session id the live lookup can check. */
function hasSessionClaims(
  user: Pick<User, "id"> | null | undefined,
  claims: Record<string, unknown> | null | undefined,
): user is Pick<User, "id"> {
  const sessionId = typeof claims?.session_id === "string" ? claims.session_id : "";
  return !!user?.id && claims?.sub === user.id && SESSION_ID_PATTERN.test(sessionId);
}

/** Claims an admin session must carry before any live lookup is worth making. */
function hasAdminSessionClaims(
  user: Pick<User, "id"> | null | undefined,
  claims: Record<string, unknown> | null | undefined,
  waived: boolean,
): user is Pick<User, "id"> {
  return hasSessionClaims(user, claims) && (waived || claims?.aal === "aal2");
}

/** Where the live Auth account stands: allowlisted or holding the role, unbanned, enrolled. */
function accountAdminAccess(
  user: Pick<User, "id">,
  account: User | null | undefined,
  waived: boolean,
): AdminAccess {
  const bannedUntil = account?.banned_until
    ? Date.parse(account.banned_until)
    : Number.NaN;
  if (!account || account.id !== user.id || (Number.isFinite(bannedUntil) && bannedUntil > Date.now()))
    return "none";
  // An address created without mail confirmation (MIN-855) grants nothing
  // once the instance has mail to prove it with.
  const eligible = hasAdminRole(account) || (hasTrustedAddress(account) && isAdminEmail(account.email));
  if (!eligible) return "none";
  if (waived) return "admin";
  const hasVerifiedFactor = account.factors?.some((factor) => factor.status === "verified");
  return hasMfaEnabled(account.app_metadata) && hasVerifiedFactor ? "admin" : "needsTwoFactor";
}

/** Whether the live Auth account is an enrolled, unbanned, allowlisted admin. */
function isAdminAccount(user: Pick<User, "id">, account: User | null | undefined, waived: boolean): boolean {
  return accountAdminAccess(user, account, waived) === "admin";
}

/** The account and session lookups, with the live session and MFA state enforced. */
async function liveAccount(
  user: Pick<User, "id">,
  claims: Record<string, unknown>,
): Promise<User | null> {
  const service = getServiceClient();
  const [accountResult, sessionResult] = await withBackendDeadline(
    Promise.all([
      service.auth.admin.getUserById(user.id),
      service.rpc("auth_authorization_state", {
        p_user: user.id,
        p_session: claims.session_id as string,
        p_aal: claims.aal,
        p_amr: Array.isArray(claims.amr) ? claims.amr : [],
      }),
    ]),
  );
  if (accountResult.error) throw new Error(accountResult.error.message);
  if (sessionResult.error) throw new Error(sessionResult.error.message);
  const liveState = sessionResult.data;
  if (
    !liveState ||
    typeof liveState !== "object" ||
    Array.isArray(liveState) ||
    liveState.sessionActive !== true ||
    liveState.mfaAllowed !== true
  )
    return null;
  return accountResult.data?.user ?? null;
}

/**
 * Revalidates every privileged request against the live Auth account and live
 * session. Access-token claims can remain cryptographically valid after role,
 * MFA, password, or session revocation, so no positive admin result is cached.
 */
export async function isAdminUser(
  user: Pick<User, "id"> | null | undefined,
  claims: Record<string, unknown> | null | undefined,
): Promise<boolean> {
  const waived = secondFactorWaived();
  if (!hasAdminSessionClaims(user, claims, waived)) return false;
  try {
    return isAdminAccount(user, await liveAccount(user, claims!), waived);
  } catch (error) {
    console.error("[admin] live authorization check failed:", (error as Error).message);
    return false;
  }
}

/**
 * Where the signed-in person stands with the admin dashboard, for the
 * dashboard's own gate and the sidebar entry. Unlike `isAdminUser`, an AAL1
 * session is looked up too, so an administrator without a second factor is
 * told to enable one; for such a session the lookup runs only when the signed
 * claims name an admin address or role. Never authorizes anything: admin APIs use
 * `isAdminUser` or `getAuthedAdmin`.
 */
export async function getAdminAccess(
  user: Pick<User, "id"> | null | undefined,
  claims: Record<string, unknown> | null | undefined,
): Promise<AdminAccess> {
  if (!hasSessionClaims(user, claims)) return "none";
  const waived = secondFactorWaived();
  // A session `isAdminUser` would look up is looked up here too; any other
  // is worth a lookup only when its claims name an admin address or role.
  const candidate =
    hasAdminSessionClaims(user, claims, waived) ||
    hasAdminRole({ app_metadata: (claims!.app_metadata ?? {}) as User["app_metadata"] }) ||
    isAdminEmail(typeof claims!.email === "string" ? claims!.email : null);
  if (!candidate) return "none";
  try {
    const access = accountAdminAccess(user, await liveAccount(user, claims!), waived);
    // An enrolled account on an AAL1 session still has its challenge to pass.
    if (access === "admin" && !waived && claims!.aal !== "aal2") return "none";
    return access;
  } catch (error) {
    console.error("[admin] live authorization check failed:", (error as Error).message);
    return "none";
  }
}

/**
 * Whether the live Auth account is still an instance admin, with no session
 * to check (MIN-944). Background Numo runs while the user is away, so it has
 * no live session: it needs an admin account that still has two-factor
 * authentication enabled and a verified factor (unless the local owner
 * waiver applies), and is not banned. Never
 * cached, and any failure denies. Never use it to authorize a request a
 * person makes: those carry a session, and `isAdminUser` checks it.
 */
export async function isAdminAccountLive(userId: string): Promise<boolean> {
  if (!SESSION_ID_PATTERN.test(userId)) return false;
  try {
    const { data, error } = await withBackendDeadline(getServiceClient().auth.admin.getUserById(userId));
    if (error) throw new Error(error.message);
    return isAdminAccount({ id: userId }, data?.user, secondFactorWaived());
  } catch (error) {
    console.error("[admin] live account check failed:", (error as Error).message);
    return false;
  }
}

/**
 * Authenticate and authorize an admin API request with ONE authorization
 * lookup. `getAuthedUser` already makes the live session and MFA lookup
 * (`auth_authorization_state`, with the same parameters `isAdminUser` sends),
 * so the Auth account read runs alongside it and the lookup is not repeated.
 * The outcome is that of `getAuthedUser` followed by `isAdminUser`: the same
 * 401, 403 MFA and 503 responses, then 403 unless the signed claims carry an
 * AAL2 session and the live account is an admin. Any failure denies.
 */
export async function getAuthedAdmin(
  request: NextRequest,
): Promise<Extract<AuthedResult, { ok: true }> | { ok: false; response: NextResponse }> {
  const waived = secondFactorWaived();
  const auth = await getAuthedUserAlongside(request, async ({ user, claims }) => {
    // Nothing to look up for a session that cannot be an admin session.
    if (!hasAdminSessionClaims(user, claims, waived)) return null;
    return withBackendDeadline(getServiceClient().auth.admin.getUserById(user.id));
  });
  if (!auth.ok) return auth;
  const { alongside, ...authed } = auth;
  const forbidden = {
    ok: false as const,
    response: NextResponse.json({ error: "Forbidden" }, { status: 403 }),
  };
  if ("error" in alongside) {
    console.error("[admin] live authorization check failed:", (alongside.error as Error)?.message);
    return forbidden;
  }
  const accountResult = alongside.value;
  if (!accountResult) return forbidden;
  if (accountResult.error) {
    console.error("[admin] live authorization check failed:", accountResult.error.message);
    return forbidden;
  }
  // The live session and MFA state were enforced by the shared lookup above,
  // which is the one `isAdminUser` would repeat.
  return isAdminAccount(authed.user, accountResult.data?.user, waived) ? authed : forbidden;
}
