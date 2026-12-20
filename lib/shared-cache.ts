/**
 * Responses that a shared cache must not keep under their URL alone (MIN-654).
 *
 * `next.config.mjs` marks the public pages cacheable for five minutes. On
 * Vercel the proxy runs in front of the CDN, so the decisions it takes per
 * visitor (the language redirect of `/`, the session redirect, Markdown for an
 * agent) are taken again for every request. Behind a generic CDN such as
 * Cloudflare, the proxy runs behind the cache, and that cache ignores `Vary`
 * apart from `Accept-Encoding`: the first answer it stores is the one every
 * visitor gets. A French visitor on `/` would send everyone to `/fr`, and an
 * agent asking for Markdown would serve Markdown to everyone.
 *
 * So these answers carry `CDN-Cache-Control: no-store`, which a generic CDN
 * reads before `Cache-Control` and which Vercel ranks below its own
 * `Vercel-CDN-Cache-Control`. Vercel keeps caching what it caches today.
 */

/** English roots whose answer depends on the visitor's language preference. */
const LANGUAGE_NEGOTIATED_PATHS = new Set(["/", "/docs"]);

const TEMPORARY_REDIRECTS = new Set([302, 303, 307]);

export interface SharedCacheRequest {
  pathname: string;
  searchParams: URLSearchParams;
  headers: Headers;
  /** Whether the request asks for Markdown rather than HTML. */
  prefersMarkdown: boolean;
}

/**
 * The cache headers to set on a proxy response, or `null` to leave them as
 * they are. A temporary redirect is decided for this visitor: no cache keeps
 * it. The other cases stay cacheable on Vercel, which varies on them itself.
 */
export function sharedCacheOverrides(
  request: SharedCacheRequest,
  status: number,
): Record<string, string> | null {
  if (TEMPORARY_REDIRECTS.has(status)) {
    return {
      "Cache-Control": "private, no-store",
      "CDN-Cache-Control": "no-store",
      "Vercel-CDN-Cache-Control": "no-store",
    };
  }
  const pathname = request.pathname.length > 1 ? request.pathname.replace(/\/+$/, "") : request.pathname;
  const varies =
    LANGUAGE_NEGOTIATED_PATHS.has(pathname) ||
    // The `.md` URLs are Markdown for everyone; elsewhere Markdown is negotiated.
    (request.prefersMarkdown && !pathname.endsWith(".md")) ||
    // React Server Component requests share the page's URL: a cached payload
    // would replace the page for every visitor. Next redirects one without a
    // valid `_rsc` key before the proxy runs; next.config.mjs covers that one.
    request.headers.has("rsc") ||
    request.searchParams.has("_rsc");
  return varies ? { "CDN-Cache-Control": "no-store" } : null;
}
