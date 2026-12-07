import "server-only";

import { cookies, headers } from "next/headers";

import type { ShareLinkKind } from "@/lib/share-link-path";
import { SESSION_COOKIE_OPTIONS } from "@/lib/session-cookies";
import { checkSessionRateLimit } from "@/lib/server/session-rate-limit";
import { clientIpFromHeaders } from "@/lib/server/request-ip";
import {
  clearShareUnlockFailures,
  consumeShareUnlockAttempt,
} from "@/lib/server/share-unlock-attempts";
import {
  SHARE_UNLOCK_COOKIE,
  findShareByToken,
  shareUnlockCookieName,
  unlockCookieMatches,
  unlockCookieValue,
  verifySharePassword,
} from "@/lib/server/view-shares";

/**
 * UNLOCK a password-protected share — just once,
 * for all its targets (MIN-283).
 *
 * One form and one action reach it (lib/share-unlock-action.ts), whether the
 * link opens a view (`/share/[token]`) or a page (`/p/[token]`). Everything
 * related to the secret is here: the limit of attempts, the bound before
 * scrypt, the comparison in constant time, the value of the cookie.
 *
 * What is left for the caller: the redirection. `redirect()` raises, and
 * calling it here would hide the result of this function.
 *
 * ── Two counters, not one (MIN-347) ─────────────────────────── ───────────
 *
 * The memory limit cuts the hammering for nothing, but it only sees one
 * instance and starts from scratch on each deployment: on the only door of the product
 * whose secret is a hand-chosen password, it was not a brake,
 * it was a delay. Failures are therefore stored in base
 * ([share-unlock-attempts.ts](./share-unlock-attempts.ts)), and read BEFORE scrypt.
 */

/** Key for the i18n PublicShare namespace, rendered under the form. */
export type ShareUnlockError = "wrongPassword" | "tooManyAttempts";

export type ShareUnlockResult =
  /** Unlocked (cookie set), or already public: there is nothing to unlock.
      `kind` says what the link opens, so the caller knows where it lives. */
  | { ok: true; kind: ShareLinkKind }
  | { ok: false; error: ShareUnlockError };

/** Bound before scrypt: beyond that, there's no point in deriving — it's wrong. Aligned with
 sharing PUT routes (MIN-118). */
const MAX_PASSWORD_LENGTH = 256;

export async function unlockShareWithPassword({
  token,
  password,
}: {
  token: string;
  password: unknown;
}): Promise<ShareUnlockResult> {
  // Use the visitor IP supplied by the last trusted proxy, never the caller-
  // controlled first entry in x-forwarded-for.
  const ip = clientIpFromHeaders(await headers());
  const { allowed } = checkSessionRateLimit(ip, `share-unlock:${token}`, {
    limit: 10,
  });
  if (!allowed) return { ok: false, error: "tooManyAttempts" };

  const share = await findShareByToken(token);
  if (!share) return { ok: false, error: "wrongPassword" };

  // If the share became public in the meantime, there is nothing left to unlock.
  const kind: ShareLinkKind = share.page_id ? "page" : "view";
  if (share.level !== "password" || !share.password_salt || !share.password_hash) {
    return { ok: true, kind };
  }

  // Reserve the attempt in shared storage before scrypt. The reservation RPC
  // serializes both counters, so parallel requests cannot all pass a stale read.
  if (!(await consumeShareUnlockAttempt(share.id, ip))) {
    return { ok: false, error: "tooManyAttempts" };
  }

  if (
    typeof password !== "string" ||
    password.length > MAX_PASSWORD_LENGTH ||
    !verifySharePassword(password, share.password_salt, share.password_hash)
  ) {
    return { ok: false, error: "wrongPassword" };
  }
  await clearShareUnlockFailures(share.id, ip);

  (await cookies()).set(
    shareUnlockCookieName(share.token),
    unlockCookieValue(share.token, share.password_hash, share.generation),
    {
      httpOnly: true,
      sameSite: "lax",
      secure: SESSION_COOKIE_OPTIONS.secure,
      path: "/",
      maxAge: 7 * 24 * 3600,
    }
  );
  return { ok: true, kind };
}

/** What deciding an unlock needs from a share row. */
export interface UnlockableShare {
  level: "password" | "public";
  token: string;
  password_hash: string | null;
  generation?: number;
}

/**
 * The same decision as `isShareUnlocked`, from any cookie reader: a route
 * handler reads its request's cookies, a page reads `cookies()`.
 *
 * Two cookies open a protected share: the one named after it (MIN-1065), and
 * the path-scoped one that links unlocked before it still carry. Both hold
 * the same proof, so neither is weaker than the other.
 */
export function shareUnlockedBy(
  share: UnlockableShare,
  readCookie: (name: string) => string | undefined
): boolean {
  if (share.level === "public") return true;
  if (!share.password_hash) return false;
  const generation = share.generation ?? 1;
  return unlockCookieMatches(readCookie(shareUnlockCookieName(share.token)),
      share.token, share.password_hash, generation)
    || unlockCookieMatches(readCookie(SHARE_UNLOCK_COOKIE),
      share.token, share.password_hash, generation);
}

/**
 * Does the visitor have the right to see THIS share?
 *
 * A “public” share is open; a “password” sharing reveals NOTHING —
 * not even the name of what it protects — as long as the cookie does not match.
 * The value of the cookie is deterministic on (token, fingerprint, generation):
 * changing the password or what the link grants invalidates all cookies in
 * circulation without holding the slightest session.
 */
export async function isShareUnlocked(share: UnlockableShare): Promise<boolean> {
  if (share.level === "public") return true;
  const jar = await cookies();
  return shareUnlockedBy(share, (name) => jar.get(name)?.value);
}
