import { SHARE_HEADER, SHARE_LOCKED_CODE } from "./share-access";

/**
 * The share a browser tab acts through (MIN-1065).
 *
 * A guest uses the same interface and the same API client as a member. The
 * one difference on the wire is a header naming the share link, which the
 * server's actor resolution reads (lib/server/page-actor.ts). The guest shell
 * sets the token when it mounts and clears it when it leaves; nothing else
 * writes it, and a member's tab never has one.
 *
 * The token is the link the visitor already holds: it proves nothing by
 * itself, the server still asks for the share's cookies.
 */

let shareToken: string | null = null;

export function setShareRequestToken(token: string | null): void {
  shareToken = token;
}

export function shareRequestToken(): string | null {
  return shareToken;
}

/** The headers a page request carries: the share's, in a guest's tab. */
export function shareRequestHeaders(): Record<string, string> {
  return shareToken ? { [SHARE_HEADER]: shareToken } : {};
}

let onLocked: (() => void) | null = null;

/**
 * What to do when the server says the share must be unlocked again: its
 * password or access changed, or it was disabled, while the tab was open.
 */
export function onShareLocked(handler: (() => void) | null): void {
  onLocked = handler;
}

/** `fetch` for the page API: adds the share header in a guest's tab. */
export async function pageFetch(input: string, init?: RequestInit): Promise<Response> {
  if (!shareToken) return fetch(input, init);
  const headers = new Headers(init?.headers);
  headers.set(SHARE_HEADER, shareToken);
  const response = await fetch(input, { ...init, headers });
  if (response.status === 401 && onLocked) {
    // Only the share's own refusal: a member-only route answers 401 too.
    const body = (await response.clone().json().catch(() => null)) as { code?: unknown } | null;
    if (body?.code === SHARE_LOCKED_CODE) onLocked();
  }
  return response;
}
