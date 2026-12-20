/**
 * How long TanStack Query keeps an unused query: the given time in the
 * browser, never on the server (MIN-1222).
 *
 * A server render builds its own QueryClient, and a finite `gcTime` starts one
 * timer per query. A Node.js timer keeps the async context it was created in,
 * so each one held its entire request (the rendered tree, the manual's source
 * files) until it fired: 24 hours with the app's default, about 1.9 MB per
 * documentation request. `Infinity`, TanStack's own server default, starts no
 * timer, and the cache goes away with the request.
 */
export function clientGcTime(milliseconds: number): number {
  return typeof window === "undefined" ? Infinity : milliseconds;
}
