const DEFAULT_AUTH_REDIRECT = "/home";

function hasControlChar(value: string): boolean {
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    if (code < 0x20 || code === 0x7f) return true;
  }
  return false;
}

/**
 * The same-origin form of an already-decoded internal path, or null. The
 * result is checked after URL normalization as well as before: dot segments
 * collapse, so "/a/..//evil.example" would come out as the protocol-relative
 * "//evil.example" (MIN-1106). Every internal-path check uses this one.
 */
export function normalizeInternalPath(candidate: string): URL | null {
  if (!candidate.startsWith("/") || candidate.startsWith("//")) return null;
  if (candidate.includes("\\") || hasControlChar(candidate)) return null;
  if (/^\/[^/]*:/i.test(candidate)) return null;
  let parsed: URL;
  try {
    parsed = new URL(candidate, "https://minddy.invalid");
  } catch {
    return null;
  }
  if (parsed.origin !== "https://minddy.invalid") return null;
  if (parsed.pathname.startsWith("//")) return null;
  return parsed;
}

/**
 * Normalizes a `?redirect=`/`?next=` param into a safe internal path. Anything
 * that could escape the app (absolute URLs, protocol-relative `//`, backslashes,
 * control chars, `/x:` scheme-ish paths) falls back to /home.
 */
export function sanitizeInternalRedirectPath(
  raw: string | null | undefined,
  fallback = DEFAULT_AUTH_REDIRECT
): string {
  if (!raw) return fallback;

  let decoded = raw.trim();
  if (!decoded) return fallback;

  try {
    decoded = decodeURIComponent(decoded);
  } catch {
    return fallback;
  }

  const parsed = normalizeInternalPath(decoded);
  if (!parsed) return fallback;
  // Root ('/') is a pure server-redirector to /home, never a real page. Using
  // it as a post-login target sends users through '/', whose logged-out
  // redirect the login page's logo <Link href="/"> prefetches into the App
  // Router cache — the stale entry then bounces them straight back to /login.
  // Collapse to the fallback so the destination is always a real route.
  if (parsed.pathname === "/") return fallback;
  return `${parsed.pathname}${parsed.search}${parsed.hash}`;
}
