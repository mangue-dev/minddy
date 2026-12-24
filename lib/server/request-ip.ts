import "server-only";

import { isIPv4, isIPv6 } from "node:net";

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
 * An IPv6 visitor is counted by /64 network: one connection usually owns the
 * whole /64, so a counter per address would give it a fresh limit per request.
 *
 * Fallback "unknown": a shared bucket is better than no limit.
 */
export function getClientIp(request: Request): string {
  return clientIpFromHeaders(request.headers);
}

/** Same from a `Headers` already read (server actions, `headers()`). */
export function clientIpFromHeaders(headers: Headers): string {
  const address = visitorAddress(headers);
  return address ? rateLimitNetwork(address) : "unknown";
}

/**
 * Headers for a Supabase client that acts for a visitor from the server.
 *
 * Supabase Auth counts its sign-in, refresh and code attempts per address, the
 * first of X-Forwarded-For (`GOTRUE_RATE_LIMIT_HEADER`, compose.full.yml).
 * Through the internal gateway that address would be this container's, and
 * every visitor would share one counter. Nothing is added when requests reach
 * Supabase from outside: its own proxy names the caller there.
 */
export function visitorAddressHeaders(headers: Headers): Record<string, string> {
  if (!process.env.SUPABASE_INTERNAL_URL) return {};
  const address = visitorAddress(headers);
  return address ? { "X-Forwarded-For": address } : {};
}

/** The address the last trusted relay wrote, as it wrote it. */
function visitorAddress(headers: Headers): string | null {
  const onVercel = Boolean(process.env.VERCEL);
  return (
    (onVercel ? lastHop(headers.get("x-vercel-forwarded-for")) : null) ??
    (onVercel ? lastHop(headers.get("x-real-ip")) : null) ??
    lastHop(headers.get("x-forwarded-for"))
  );
}

/** An IPv6 address as its /64, an IPv4-mapped one as its IPv4 address. */
function rateLimitNetwork(address: string): string {
  const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(address)?.[1];
  if (mapped && isIPv4(mapped)) return mapped;
  if (!isIPv6(address)) return address;
  const [head = "", tail] = address.split("%")[0]!.split("::");
  const left = head ? head.split(":") : [];
  const right = tail ? tail.split(":") : [];
  // An embedded IPv4 address stands for two groups.
  const written = left.length + right.length + (address.includes(".") ? 1 : 0);
  const groups = tail === undefined ? left : [...left, ...Array<string>(8 - written).fill("0"), ...right];
  return `${groups.slice(0, 4).map((group) => Number.parseInt(group, 16).toString(16)).join(":")}::/64`;
}

function lastHop(value: string | null): string | null {
  if (!value) return null;
  const parts = value.split(",");
  return parts[parts.length - 1]?.trim() || null;
}
