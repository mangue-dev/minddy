import "server-only";

/**
 * Client IP for rate limiting public surfaces.
 *
 * The catch is in `x-forwarded-for`: it's a LIST, and its
 * HEAD entry is the one the caller sent. Reading it means letting a client
 * choose its own counter — a different header for each request and the limit no longer limits anything.
 *
 * What is trustworthy is what the last trusted relay wrote, i.e. ours:
 * - on Vercel, `x-vercel-forwarded-for` and `x-real-ip` are set by the
 *   platform and overwrite what the client sent under these names;
 * - anywhere else (self-hosted behind Caddy), nothing overwrites them: a
 *   client could pick its own bucket with either (MIN-1106), so only the
 *   QUEUE entry of `x-forwarded-for`, added by the relay closest to us, counts.
 *
 * Fallback "unknown": a shared bucket is better than no limit.
 */
export function getClientIp(request: Request): string {
  return clientIpFromHeaders(request.headers);
}

/** Same from a `Headers` already read (server actions, `headers()`). */
export function clientIpFromHeaders(headers: Headers): string {
  const onVercel = Boolean(process.env.VERCEL);
  return (
    (onVercel ? lastHop(headers.get("x-vercel-forwarded-for")) : null) ??
    (onVercel ? lastHop(headers.get("x-real-ip")) : null) ??
    lastHop(headers.get("x-forwarded-for")) ??
    "unknown"
  );
}

function lastHop(value: string | null): string | null {
  if (!value) return null;
  const parts = value.split(",");
  return parts[parts.length - 1]?.trim() || null;
}
