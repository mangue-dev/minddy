import "server-only";

import type { SupabaseClient, User } from "@supabase/supabase-js";
import { authenticationProof } from "@/lib/server/encryption/auth-proof";
import { capability } from "@/lib/server/capabilities";
import { timingSafeEqual } from "node:crypto";

/**
 * Whether an account's address proves who holds it (MIN-855).
 *
 * An account created on an instance whose Auth sends no mail never confirmed
 * its address: `/api/auth/signup` marks it with `app_metadata.address_unverified`,
 * which only the service role can write. Its address grants nothing that is
 * granted by address (`ADMIN_EMAILS`, invitations sent to the address) while
 * the instance has a way to verify it, that is any mail: Auth mail or
 * application email. With no mail at all, there is nothing to verify with and
 * the typed address is trusted, the documented trust model of such an
 * instance (docs/self-hosting-auth.md).
 */

export const UNVERIFIED_ADDRESS_FLAG = "address_unverified";

/** Whether the account was created without confirming its address. */
export function isAddressUnverified(user: { app_metadata?: User["app_metadata"] } | null | undefined): boolean {
  return (user?.app_metadata as Record<string, unknown> | undefined)?.[UNVERIFIED_ADDRESS_FLAG] === true;
}

/** Whether the application can send its own email (Resend, or the dev console). */
export function applicationEmailAvailable(): boolean {
  const consoleEmail = process.env.EMAIL_PROVIDER?.trim() === "console" && process.env.NODE_ENV !== "production";
  return capability("transactionalEmail").configured || consoleEmail;
}

/** Whether the instance has any mail to verify an address with. */
export function instanceHasMail(): boolean {
  return capability("authEmail").configured || applicationEmailAvailable();
}

/**
 * Whether the account's address may grant what is granted by address. A
 * confirmed address always does, except a mail-less one once mail exists.
 */
export function hasTrustedAddress(
  user: { email_confirmed_at?: string | null; app_metadata?: User["app_metadata"] } | null | undefined,
): boolean {
  if (!user?.email_confirmed_at) return false;
  return !isAddressUnverified(user) || !instanceHasMail();
}

/** Lifts the mark once the address is proven. Throws on failure. */
export async function markAddressVerified(service: SupabaseClient, userId: string): Promise<void> {
  const { error } = await service.auth.admin.updateUserById(userId, {
    app_metadata: { [UNVERIFIED_ADDRESS_FLAG]: false },
  });
  if (error) throw new Error(`address verification not saved: ${error.code ?? error.status}`);
}

/** How long a verification link stays valid. */
export const ADDRESS_LINK_TTL_MS = 24 * 60 * 60 * 1000;

/**
 * A stateless verification token: who, which address, until when, and an
 * HMAC under a server secret. The address is part of it, so a link sent to a
 * former address stops working once the account changes it.
 */
export function addressVerificationToken(userId: string, email: string, expiresAt: number): string {
  const proof = authenticationProof("address_verify", [userId, email.toLowerCase(), String(expiresAt)]);
  return `${userId}.${expiresAt}.${proof}`;
}

/** The parts of a token, or null when it is malformed or expired. */
export function parseAddressVerificationToken(
  token: string,
  now = Date.now(),
): { userId: string; expiresAt: number; proof: string } | null {
  const [userId, expires, proof, ...rest] = token.split(".");
  const expiresAt = Number(expires);
  if (rest.length > 0 || !userId || !proof || !Number.isInteger(expiresAt) || expiresAt < now) return null;
  return { userId, expiresAt, proof };
}

/** Whether a parsed token was issued for this account's current address. */
export function addressTokenMatches(
  parsed: { userId: string; expiresAt: number; proof: string },
  email: string,
): boolean {
  const expected = Buffer.from(addressVerificationToken(parsed.userId, email, parsed.expiresAt).split(".")[2]);
  const given = Buffer.from(parsed.proof);
  return given.length === expected.length && timingSafeEqual(given, expected);
}
