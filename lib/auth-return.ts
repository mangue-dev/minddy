/**
 * Where a sign-in that started from an invitation returns (MIN-1105).
 *
 * An invitation email opens `/signup?invite=<token>`, an invite link
 * `/signup?join=<token>`. A password or OAuth sign-in carries its own
 * `redirect`, but an email confirmation does not: GoTrue's template sends the
 * person to `/auth/confirmed`, then to `/login`. The proxy therefore keeps the
 * destination in a short-lived cookie when an anonymous visitor opens the
 * sign-in pages with one of these tokens, and spends it the first time a
 * signed-in visitor reaches them.
 *
 * PURE module: the proxy and the sign-in screen both read it.
 */

export const AUTH_RETURN_COOKIE = "minddy_auth_return";

/** A week: the time an invitee may take to confirm their address. */
export const AUTH_RETURN_MAX_AGE = 7 * 24 * 60 * 60;

const TOKEN = /^[A-Za-z0-9_-]{1,128}$/;

/** The page that answers the invitation or the link in `params`, if any. */
export function authReturnPath(params: Pick<URLSearchParams, "get">): string | null {
  const invite = params.get("invite")?.trim();
  if (invite && TOKEN.test(invite)) return `/invitations/${invite}`;
  const join = params.get("join")?.trim();
  if (join && TOKEN.test(join)) return `/join/${join}`;
  return null;
}

/** A stored destination, read back only if it is one of the two pages above. */
export function parseAuthReturn(value: string | undefined): string | null {
  if (!value) return null;
  const match = /^\/(invitations|join)\/([A-Za-z0-9_-]{1,128})$/.exec(value);
  return match ? value : null;
}
