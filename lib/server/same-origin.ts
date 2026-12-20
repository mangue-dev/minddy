/**
 * Browser origin checks complement SameSite cookies and read-only GET handlers.
 * `isSameOriginRequest` requires a declared origin for browser-only actions.
 * `hasForeignOrigin` permits headerless API clients, but rejects explicitly
 * invalid or opaque origins. Both compare against the request host so previews,
 * local development follow the same rule.
 */

type HeaderBag = { headers: { get(name: string): string | null } };

function hostOf(value: string | null): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    return url.host.toLowerCase() || null;
  } catch {
    return null;
  }
}

function expectedHost(request: HeaderBag): string | null {
  return request.headers.get("host")?.toLowerCase() || null;
}

/** Use Referer only when Origin is absent, never when Origin is invalid. */
function declaredOrigin(request: HeaderBag): string | null {
  return request.headers.get("origin") ?? request.headers.get("referer");
}

/**
 * The origin the caller reached, for an answer to that same caller: a
 * redirect, or a script it downloads. Behind a self-hosted relay, Next.js
 * builds `request.url` and `nextUrl` in route handlers from the address the
 * server listens on (`https://0.0.0.0:3000`), not from the public host; the
 * `Host` header still names the public host (MIN-654). Without a usable
 * `Host`, `nextUrl` is the answer. Never build a link for someone else on it
 * (an email, a stored URL): the caller chooses `Host`, so such links use
 * `canonicalAppOrigin()` (MIN-351).
 */
export function requestOrigin(request: HeaderBag & { nextUrl: URL }): string {
  const fallback = request.nextUrl;
  const host = expectedHost(request);
  if (!host) return fallback.origin;
  const forwarded = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim().toLowerCase();
  const protocol = forwarded === "http" || forwarded === "https"
    ? forwarded
    : fallback.protocol.replace(/:$/, "");
  try {
    const url = new URL(`${protocol}://${host}`);
    return url.host === host ? url.origin : fallback.origin;
  } catch {
    return fallback.origin;
  }
}

/** Browser-only actions require an explicit, valid declaration. */
export function isSameOriginRequest(request: HeaderBag): boolean {
  const host = expectedHost(request);
  const declared = hostOf(declaredOrigin(request));
  return Boolean(host && declared && host === declared);
}

/** Headerless API clients remain supported; invalid declarations fail closed. */
export function hasForeignOrigin(request: HeaderBag): boolean {
  const origin = declaredOrigin(request);
  if (origin === null) return false;
  const declared = hostOf(origin);
  const host = expectedHost(request);
  return !host || !declared || declared !== host;
}

/** State-changing methods require protection from third-party requests. */
export function isMutatingMethod(method: string): boolean {
  const verb = method.toUpperCase();
  return verb !== "GET" && verb !== "HEAD" && verb !== "OPTIONS";
}
