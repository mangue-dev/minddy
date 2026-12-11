/**
 * The managed account of the desktop app's local instance, seen from its
 * pages (MIN-857).
 *
 * Its owner never typed a password: the app signs it in with one kept in the
 * system keychain (`desktop/src/local-account.ts`). What asks for a recent
 * sign-in, such as turning on two-factor authentication or changing a
 * secret instance variable, would otherwise send that person to a sign-in
 * they cannot complete. On that instance only, the page asks the app for a
 * fresh session instead, and the owner may choose a password of their own.
 */

import { getDesktopBridge } from "@/lib/desktop/bridge";
import { LOCAL_ACCOUNT_EMAIL, LOCAL_INSTANCE_ORIGIN } from "@/lib/desktop/local-account";
import { hasMfaEnabled } from "@/lib/mfa";
import { getSupabase } from "@/lib/supabase";

/** Whether this page shows the app's local instance, signed in as its managed account. */
export function isManagedLocalAccount(email: string | null | undefined): boolean {
  if (typeof window === "undefined" || window.location.origin !== LOCAL_INSTANCE_ORIGIN) return false;
  if (!getDesktopBridge()?.localSession) return false;
  return email?.trim().toLowerCase() === LOCAL_ACCOUNT_EMAIL;
}

/** Whether the app can set the managed account's password (newer shells only). */
export function canSetLocalPassword(email: string | null | undefined): boolean {
  return isManagedLocalAccount(email) && typeof getDesktopBridge()?.setLocalPassword === "function";
}

/**
 * Signs the managed account in again, without asking anything, so the
 * session carries a recent sign-in. False anywhere else, or when the app
 * could not do it; the caller then keeps its usual path.
 */
export async function replayLocalSignIn(email: string | null | undefined): Promise<boolean> {
  if (!isManagedLocalAccount(email)) return false;
  try {
    // A password sign-in only reaches the first level. Once the owner has
    // turned on two-factor authentication, it would replace their two-factor
    // session with one the server refuses: they confirm a code instead.
    const supabase = getSupabase();
    const { data: current } = await supabase.auth.getSession();
    if (hasMfaEnabled(current.session?.user?.app_metadata)) return false;
    const { data: assurance } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    if (assurance?.nextLevel === "aal2") return false;
    const session = await getDesktopBridge()!.localSession!();
    if (!session) return false;
    const { error } = await supabase.auth.setSession(session);
    return !error;
  } catch {
    return false;
  }
}

/** Gives the managed account the password its owner chose. */
export async function setLocalPassword(email: string | null | undefined, password: string): Promise<boolean> {
  if (!canSetLocalPassword(email)) return false;
  try {
    return (await getDesktopBridge()!.setLocalPassword!(password)) === true;
  } catch {
    return false;
  }
}
