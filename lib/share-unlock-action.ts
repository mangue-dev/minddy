"use server";

import { redirect } from "next/navigation";

import { shareLinkPath } from "@/lib/share-link-path";
import { unlockShareWithPassword, type ShareUnlockError } from "@/lib/server/share-unlock";

/** Key into the PublicShare i18n namespace, rendered under the form. */
export type ShareUnlockState = { error: ShareUnlockError } | null;

/**
 * Unlock a password-protected link, whatever it shares (MIN-1060): one action
 * behind the one form. It checks the password and sets the unlock cookie
 * (lib/server/share-unlock.ts), then sends the visitor back to the link's own
 * address, where the server renders it unlocked.
 *
 * The return path comes from the share row, never from the caller: a form
 * cannot be made to redirect anywhere else.
 */
export async function unlockShareLink(
  token: string,
  _previous: ShareUnlockState,
  formData: FormData
): Promise<ShareUnlockState> {
  const result = await unlockShareWithPassword({ token, password: formData.get("password") });
  if (!result.ok) return { error: result.error };
  redirect(shareLinkPath(result.kind, token));
}
