/**
 * A sign-out the owner of the desktop app's local instance asked for
 * (MIN-1163).
 *
 * The sign-in page of that instance signs its managed account in on its own
 * (`components/auth/desktop-local-sign-in.tsx`), so without a trace of the
 * choice, "Sign out" would land on a page that signs straight back in. The
 * sign-out leaves this marker in the tab's session storage, after the sweep
 * of the account's keys (`lib/account-storage.ts`); the page then shows the
 * signed-out screen instead, with the account's name, and the next sign-in
 * removes it. Session storage ends with the window: the next launch of the
 * app signs in again, as before.
 */

const KEY = "minddy.desktop.local-signed-out";

export interface LocalSignOut {
  /** The account's display name, for the "Sign in as …" button; null when it has none. */
  name: string | null;
}

/** Remembers that the owner signed out on purpose. Never throws. */
export function rememberLocalSignOut(name: string | null | undefined): void {
  try {
    const trimmed = name?.trim().slice(0, 80) || null;
    window.sessionStorage.setItem(KEY, JSON.stringify({ name: trimmed }));
  } catch {
    // Without storage the page signs in again, as it did before.
  }
}

/** The sign-out to honour, or null when the page may sign in on its own. */
export function readLocalSignOut(): LocalSignOut | null {
  let raw: string | null;
  try {
    raw = window.sessionStorage.getItem(KEY);
  } catch {
    return null;
  }
  if (raw === null) return null;
  try {
    const { name } = JSON.parse(raw) as { name?: unknown };
    return { name: typeof name === "string" && name.trim() ? name.trim() : null };
  } catch {
    return { name: null };
  }
}

/** The owner asked to sign in again. Never throws. */
export function forgetLocalSignOut(): void {
  try {
    window.sessionStorage.removeItem(KEY);
  } catch {
    // Nothing to remove without storage.
  }
}
