/**
 * A sign-out the owner of the desktop app's local instance asked for
 * (MIN-1163).
 *
 * The sign-in page of that instance signs its managed account in on its own
 * (`components/auth/desktop-local-sign-in.tsx`), so without a trace of the
 * choice, "Sign out" would land on a page that signs straight back in. The
 * sign-out leaves this marker in the tab's session storage, after the sweep
 * of the account's keys (`lib/account-storage.ts`); the page then shows the
 * signed-out screen instead, with the account's name and avatar, and the
 * next sign-in removes it. Session storage ends with the window: the next launch of the
 * app signs in again, as before.
 */

const KEY = "minddy.desktop.local-signed-out";

/** How long sign-out waits for the avatar before going on without it. */
const AVATAR_DEADLINE_MS = 2_000;
/** Longer than any seed or `uploaded:/api/avatars/<id>?v=…` source. */
const MAX_AVATAR_LENGTH = 300;

export interface LocalSignOut {
  /** The account's display name, for the "Sign in as …" button; null when it has none. */
  name: string | null;
  /**
   * The account's avatar source (a portrait seed or an uploaded image,
   * `lib/avatar-source.ts`), drawn on the button; null when it is unknown.
   */
  avatar: string | null;
}

function cleanAvatar(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed && trimmed.length <= MAX_AVATAR_LENGTH ? trimmed : null;
}

/**
 * The signed-in account's avatar source, read before the session ends: the
 * signed-out page has no session to ask with. The uploaded image route and the
 * generated portrait both work without one. Null after a short wait or any
 * failure, so signing out never waits on it. Never throws.
 */
export async function fetchLocalSignOutAvatar(): Promise<string | null> {
  try {
    const response = await fetch("/api/me/avatar", { signal: AbortSignal.timeout(AVATAR_DEADLINE_MS) });
    if (!response.ok) return null;
    const { avatar } = (await response.json()) as { avatar?: unknown };
    return cleanAvatar(avatar);
  } catch {
    return null;
  }
}

/** Remembers that the owner signed out on purpose. Never throws. */
export function rememberLocalSignOut({
  name,
  avatar,
}: {
  name: string | null | undefined;
  avatar: string | null | undefined;
}): void {
  try {
    const trimmed = name?.trim().slice(0, 80) || null;
    window.sessionStorage.setItem(KEY, JSON.stringify({ name: trimmed, avatar: cleanAvatar(avatar) }));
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
    const { name, avatar } = JSON.parse(raw) as { name?: unknown; avatar?: unknown };
    return {
      name: typeof name === "string" && name.trim() ? name.trim() : null,
      avatar: cleanAvatar(avatar),
    };
  } catch {
    return { name: null, avatar: null };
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
