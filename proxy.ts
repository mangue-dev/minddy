import { sanitizeInternalRedirectPath } from "@/lib/auth-redirect";
import { AUTH_RETURN_COOKIE, AUTH_RETURN_MAX_AGE, authReturnPath, parseAuthReturn } from "@/lib/auth-return";
import { isMarketingRouteKey, isMobileAppUserAgent } from "@/lib/mobile/app-request";
import { supabaseServerFetchWithTimeout as supabaseServerFetch } from "@/lib/server/supabase-fetch";
import { visitorAddressHeaders } from "@/lib/server/request-ip";
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isPrimaryHost, normalizeHost } from "@/lib/public-hosts";
import { documentationPath, resolveDocumentationPath } from "@/lib/documentation-core.mjs";
import { documentationMarkdownPath, prefersDocumentationMarkdown, resolveDocumentationDelivery } from "@/lib/documentation-delivery";
import { publicMarkdownPath, resolvePublicMarkdownDelivery } from "@/lib/public-markdown-delivery";
import { selfHostedPublicRedirect } from "@/lib/self-hosted-public-routes";
import { BLOG_PATHS } from "@/lib/blog";
import { getAppEnv, getDeploymentEdition } from "@/lib/env";
import { resolveChangelogVersionPath, type ChangelogVersionMatch } from "@/lib/changelog-routes";
import { detectFromAcceptLanguage } from "@/lib/accept-language";
import { sharedCacheOverrides } from "@/lib/shared-cache";
import {
  PUBLIC_ROUTE_PATHS,
  localeForPublicPath,
  publicPathForLocale,
  routeByPath,
} from "@/lib/public-routes";
import { isProtectedPath } from "@/lib/protected-prefixes";
import { shortenLegacyAppUrl } from "@/lib/app-urls";
import { decodeJwtPayload, needsMfaChallenge } from "@/lib/mfa";
import {
  ACCOUNT_THEME_HEADER,
  resolveAccountTheme,
} from "@/lib/account-theme";
import {
  resolveThemeAppearance,
  themeAppearanceHeaders,
} from "@/lib/theme-presets";
import { supportedLocaleForTag } from "@/i18n/config";
import { createCookieSink, SESSION_COOKIE_OPTIONS, serverSupabaseCookieOptions } from "@/lib/session-cookies";
import { isDocumentRequest, SERVER_SEED_PATH_HEADER } from "@/lib/server-seed";
import {
  isBackendUnavailableError,
  SERVER_UNAVAILABLE_PATH,
} from "@/lib/backend-availability";
import {
  CSP_NONCE_HEADER,
  REPORTING_ENDPOINTS,
  createCspNonce,
  isCdnCachedDocument,
  reportOnlyScriptPolicy,
} from "@/lib/csp";

/**
 * Next 16 middleware (named `proxy`). It resolves public URL languages, protects app routes with a session, and keeps private content out of search indexes.
 *
 * What requires a session lives in `lib/protected-prefixes.ts` (BLACK list):
 * everything that is not there falls into the Next rendering, and therefore in 404 if there is
 * no route. See this file for the reason for the inversion.
 *
 * API aside: `/api/` authenticates on its own (401 JSON, never a
 * HTML redirect to /login), so the matcher excludes it.
 */

/**
 * Public routes outside the marketing site: they do not have a localized version
 * and do not carry indexable content.
 *
 * `/icon` = generated favicon (app/icon.tsx). Unlike static icon files
 * it has no extension, so the matcher does not exclude it.
 * `/manifest.json`: the fetch of a manifest NEVER sends cookies, so
 * without whitelist it went to /login and the browser logged
 * “Manifest: Syntax error” on all pages.
 */
const PUBLIC_ROUTES = new Set([
  "/login",
  SERVER_UNAVAILABLE_PATH,
  // `/signup` is a real page from MIN-300 (the registration wizard): it
  // it needs its line here, otherwise the proxy would send to `/login` the
  // person who specifically comes to create their account.
  "/signup",
  // `/feedback` (app/feedback/route.ts) pre-identifies the logged in user
  // then redirect to the public board; disconnected, it redirects without SSO.
  // So she knows how to handle both cases — protecting her broke her for the second.
  "/feedback",
  // `/desktop/return` (app/desktop/return/route.ts) bounces browser
  // system to `minddy://` after a detour via Stripe. The browser that
  // returns is not necessarily the one where you are connected, and the page does not carry
  // nothing personal — protecting her would break her for everyone.
  "/desktop/return",
  "/favicon.ico",
  "/icon",
  "/manifest.json",
  "/robots.txt",
  "/sitemap.xml",
  // MCP Integration Guide for Code Wizards (MIN-88).
  "/llms.txt",
  "/llms-full.txt",
  // The runner's install scripts (MIN-1212), fetched by curl or PowerShell
  // with no session: the pairing code on their command line is the proof.
  "/runner/install.sh",
  "/runner/install.ps1",
]);

/**
 * `/.well-known/` = OAuth discovery (RFC 8414/9728) and MCP card, necessarily
 * accessible without session. `/share/` = public view links (MIN-26) — the
 * page validates the token itself. `/f/` = public feedback boards (MIN-37).
 * `/og` = the sharing tile (app/og/route.tsx): without it, Slack, `/p/` = wiki pages published for reading (MIN-283) — the route validates its
 * token itself, just like `/share/`; so does `/w/`, a shared workflow (MIN-1284). `/email/` = the unsubscribe page of
 * product emails (MIN-1217), read where the person may not be signed in; it
 * validates its token itself.
 */
const PUBLIC_PREFIXES = ["/auth/", "/_next/", "/.well-known/", "/share/", "/f/", "/p/", "/w/", "/email/", "/og", "/md", "/api/runtime-config"];

/** Public but not indexed: the URL IS the secret, or there is nothing to index.
 `/p/` is (MIN-283): publishing a page does not make it findable on
 Google, and it is not an option — neither here nor in the dialog. */
const NOINDEX_PREFIXES = ["/share/", "/f/", "/p/", "/w/", "/email/"];

// Anonymous public pages (feedback board /f/, shared views /share/, site
// marketing and legal pages): we tag the request so that the root layout
// switch the default theme to "system" instead of "dark" (MIN-60). The header
// being placed on the server side, the anti-FOUC script of the layout chooses the correct default
// from the first paint.
const PUBLIC_SITE_PREFIXES = ["/f/", "/share/", "/p/", "/w/", "/email/"];
const PUBLIC_THEME_HEADER = "x-minddy-public";
const LOCALE_HEADER = "x-minddy-locale";
const ROUTE_HEADER = "x-minddy-route";

/** The prefix of all headers that THIS file sets, and that only it sets. */
const TRUST_HEADER_PREFIX = "x-minddy-";

/**
 * The script nonce of each request in flight (MIN-999, `lib/csp.ts`). One
 * request can rebuild its forwarded headers several times; they must all carry
 * the nonce that the response policy names.
 */
const REQUEST_NONCES = new WeakMap<NextRequest, string>();

/**
 * Next takes the nonce for its own scripts from the policy in the REQUEST
 * headers, the enforcing header first. Only this proxy may supply one: a
 * client-sent policy would otherwise pick the nonce Next stamps.
 */
const REQUEST_POLICY_HEADERS = ["content-security-policy", "content-security-policy-report-only"];

/**
 * Rewrites the REQUEST headers (what the layout and next-intl read).
 *
 * Any INCOMING `x-minddy-*` leaves first (MIN-351). These headers are proxy assertions — “this page is public,” “the language of this URL
 * is French” — and the layout takes them at their word. Nothing prevents a
 * client from sending them itself: `curl -H 'x-minddy-public: 1'` on a page
 * of the app, and the rendering switches to the setting of the public site. We delete before
 * writing, on EVERY path that renders, including those which add nothing —
 * not setting a header is not the same as not having one.
 */
function withRequestHeaders(
  request: NextRequest,
  extra: Record<string, string> = {},
): { request: { headers: Headers } } {
  const headers = new Headers(request.headers);
  // The spread is NOT superfluous: `headers.delete()` mutates the collection we
  // iterate. Without the copy, the iterator skips headers — and which ones it skips
  // are precisely the ones we wanted to remove.
  // oxlint-disable-next-line unicorn/no-useless-spread
  for (const name of [...headers.keys()]) {
    const lower = name.toLowerCase();
    if (lower.startsWith(TRUST_HEADER_PREFIX) || REQUEST_POLICY_HEADERS.includes(lower)) {
      headers.delete(name);
    }
  }
  const nonce = REQUEST_NONCES.get(request);
  if (nonce) {
    headers.set("content-security-policy-report-only", scriptPolicy(nonce));
    headers.set(CSP_NONCE_HEADER, nonce);
  }
  for (const [name, value] of Object.entries(extra)) headers.set(name, value);
  return { request: { headers } };
}

/** `NextResponse.next()` with trusted headers cleaned. */
function nextClean(request: NextRequest, extra: Record<string, string> = {}): NextResponse {
  return NextResponse.next(withRequestHeaders(request, extra));
}

function hasPrefix(pathname: string, prefixes: readonly string[]): boolean {
  return prefixes.some(
    (prefix) =>
      prefix.endsWith("/")
        ? pathname.startsWith(prefix)
        : pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

/**
 * Current session read from cookies. `getSession()` does not check the
 * signature of the JWT: it is only used here for the routing and renewal of
 * cookies, never to authorize any data. Handlers verify the identity
 * with `getClaims()` or their dedicated guard.
 *
 * ## She WRITES, and that's the whole point of `sink` (MIN-293)
 *
 * Read a session can renew it: expired access token, GoTrue returns a new pair and **spins** the refresh token as it passes.
 * The adapter here had an empty `setAll` — it SPENT the token and threw away the new pair. The browser kept the old one, and the next refresh
 * failed in `refresh_token_not_found`: silent disconnect, fixed
 * on the roads side and remained alive here.
 *
 * Both callers are PUBLIC pages (`/`, `/login`, `/signup`): the
 * "app routes" branch, further down, has its own client which already writes.
 * Hence the obligation, for them, to pass **each** output through `applyCookies` —
 * the redirection to /home included.
 */
async function readSession(request: NextRequest, url: string, key: string) {
  const sink = createCookieSink();
  const supabase = createServerClient(url, key, {
    global: { fetch: supabaseServerFetch, headers: visitorAddressHeaders(request.headers) },
    cookieOptions: serverSupabaseCookieOptions(),
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll: sink.collect,
    },
  });
  const { data: { session }, error } = await supabase.auth.getSession();
  if (error && isBackendUnavailableError(error)) throw error;
  return { session, applyCookies: sink.applyCookies };
}

/**
 * Authenticated session but whose second factor has not yet been presented
 * (MIN-132): it has the right to go to the challenge screen, and nowhere
 * elsewhere.
 *
 * The proxy does not VERIFY the signature here — it only does router, as for
 * the presence of session just above. The real guard is `getAuthedUser` :
 * a `aal1` session that forces passage would only get, on each
 * API call, a 403 `mfa_required`. The rendered app would be an empty shell.
 */
function awaitsMfaChallenge(session: { access_token?: string } | null): boolean {
  if (!session?.access_token) return false;
  return needsMfaChallenge(decodeJwtPayload(session.access_token));
}

/** Reads untrusted routing metadata from the JWT without touching `session.user`. */
function sessionUserMetadata(
  session: { access_token?: string } | null,
): Record<string, unknown> | undefined {
  if (!session?.access_token) return undefined;
  const metadata = decodeJwtPayload(session.access_token)?.user_metadata;
  return metadata && typeof metadata === "object"
    ? (metadata as Record<string, unknown>)
    : undefined;
}

/**
 * Public site: language carried by the URL (MIN-88). A localized path is
 * rewritten to its canonical English route with `x-minddy-locale`, so one page
 * implementation can serve independently indexable and measurable variants.
 */
function serveLocalizedPublicRoute(request: NextRequest, pathname: string, markdownRequested = false): NextResponse {
  const route = routeByPath(pathname);
  const locale = localeForPublicPath(pathname) ?? "en";
  const documentation = resolveDocumentationPath(pathname);
  const englishPath = documentation ? documentationPath(documentation.id, "en") : route?.en ?? pathname;
  const headers: Record<string, string> = {
    [PUBLIC_THEME_HEADER]: "1",
    [LOCALE_HEADER]: locale,
    ...(route ? { [ROUTE_HEADER]: route.key } : {}),
  };

  if (documentation) {
    const markdown = documentationMarkdownPath(documentation.id, documentation.locale);
    const response = prefersDocumentationMarkdown(request.headers.get("accept"))
      ? NextResponse.rewrite(rewriteTo(request, "/md/documentation"), withRequestHeaders(request, headers))
      : pathname !== englishPath
        ? NextResponse.rewrite(rewriteTo(request, englishPath), withRequestHeaders(request, headers))
        : NextResponse.next(withRequestHeaders(request, headers));
    response.headers.append("Vary", "Accept");
    response.headers.append("Link", `<${markdown}>; rel="alternate"; type="text/markdown", <${documentationPath(null, documentation.locale)}/llms.txt>; rel="describedby"`);
    return response;
  }

  const markdownPath = route ? publicMarkdownPath(pathname) : null;

  // Content negotiation (MIN-88). An agent who explicitly requests
  // Markdown receives the content of the page without the 440 KB of markup it
  // has nothing to do. `app/md/route.ts` returns it from the same i18n keys.
  if (markdownPath && (markdownRequested || prefersDocumentationMarkdown(request.headers.get("accept")))) {
    // Next preserves the original URL through a rewrite. Trusted request
    // headers select its page and language without depending on query parameters.
    const response = NextResponse.rewrite(
      rewriteTo(request, "/md"),
      withRequestHeaders(request, headers),
    );
    response.headers.append("Vary", "Accept");
    return response;
  }

  const response = pathname !== englishPath
    ? NextResponse.rewrite(
        rewriteTo(request, englishPath),
        withRequestHeaders(request, headers),
      )
    : NextResponse.next(withRequestHeaders(request, headers));

  // Advertise the stable text URL so agents can discover it from HTML.
  response.headers.append("Vary", "Accept");
  if (markdownPath) {
    response.headers.append(
      "Link",
      `<${markdownPath}>; rel="alternate"; type="text/markdown", </llms.txt>; rel="describedby"`,
    );
  }
  return response;
}

/**
 * A changelog version page (MIN-1136), recognized by its shape rather than by a
 * row of the routes table: versions are published at runtime. Served like any
 * localized public page: rewritten to its English route with its locale, or to
 * `/md` when Markdown is asked for.
 */
function serveChangelogVersion(
  request: NextRequest,
  match: ChangelogVersionMatch,
  pathname: string,
  markdownRequested: boolean,
): NextResponse {
  const headers = { [PUBLIC_THEME_HEADER]: "1", [LOCALE_HEADER]: match.locale };
  if (markdownRequested || prefersDocumentationMarkdown(request.headers.get("accept"))) {
    const response = NextResponse.rewrite(rewriteTo(request, "/md"), withRequestHeaders(request, headers));
    response.headers.append("Vary", "Accept");
    return response;
  }
  const response = pathname !== match.englishPath
    ? NextResponse.rewrite(rewriteTo(request, match.englishPath), withRequestHeaders(request, headers))
    : NextResponse.next(withRequestHeaders(request, headers));
  response.headers.append("Vary", "Accept");
  response.headers.append(
    "Link",
    `<${publicMarkdownPath(pathname)}>; rel="alternate"; type="text/markdown", </llms.txt>; rel="describedby"`,
  );
  return response;
}

function rewriteTo(request: NextRequest, pathname: string): URL {
  const url = request.nextUrl.clone();
  url.pathname = pathname;
  return url;
}

/** Sends the visitor to a dependency-free recovery page while preserving their target. */
function serverUnavailableResponse(request: NextRequest): NextResponse {
  const target = new URL(process.env.MINDDY_PUBLIC_APP_URL || request.url);
  const retry = `${request.nextUrl.pathname}${request.nextUrl.search}`;
  const locale =
    localeForPublicPath(request.nextUrl.pathname) ??
    supportedLocaleForTag(request.cookies.get("NEXT_LOCALE")?.value) ??
    detectFromAcceptLanguage(request.headers.get("accept-language"));

  target.pathname = SERVER_UNAVAILABLE_PATH;
  target.search = "";
  target.searchParams.set("retry", retry);
  if (locale) target.searchParams.set("locale", locale);

  const response = NextResponse.redirect(target, 307);
  response.headers.set("Cache-Control", "private, no-store");
  response.headers.set("Vercel-CDN-Cache-Control", "no-store");
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  return response;
}

function scriptPolicy(nonce: string | null): string {
  return reportOnlyScriptPolicy(nonce, { dev: process.env.NODE_ENV === "development" });
}

export async function proxy(request: NextRequest) {
  // A CDN-cached public page gets no nonce: its cached HTML would keep the
  // nonce of the render that filled the cache (lib/csp.ts).
  const nonce = isCdnCachedDocument(request.nextUrl.pathname) ? null : createCspNonce();
  if (nonce) REQUEST_NONCES.set(request, nonce);
  try {
    const response = await routeRequest(request);
    // Behind a CDN the proxy runs after the cache: keep per-visitor answers
    // out of it (lib/shared-cache.ts).
    const cache = sharedCacheOverrides({
      pathname: request.nextUrl.pathname,
      searchParams: request.nextUrl.searchParams,
      headers: request.headers,
      prefersMarkdown: prefersDocumentationMarkdown(request.headers.get("accept")),
    }, response.status);
    for (const [name, value] of Object.entries(cache ?? {})) response.headers.set(name, value);
    response.headers.set("x-minddy-desktop-chrome", "1");
    // Preview is a complete duplicate of the site: robots.txt only stops
    // discovery, so this keeps a URL a crawler already knows out of the
    // index. `next.config.mjs` does the same at build time on Vercel; a
    // preview server only knows its environment at runtime (MIN-1235).
    if (getAppEnv() === "preview") response.headers.set("X-Robots-Tag", "noindex, nofollow");
    // Report-only: browsers report what this policy would block, block
    // nothing, and the static enforced policy of next.config.mjs still applies.
    response.headers.set("Content-Security-Policy-Report-Only", scriptPolicy(nonce));
    response.headers.set("Reporting-Endpoints", REPORTING_ENDPOINTS);
    return response;
  } catch (error) {
    if (!isBackendUnavailableError(error)) throw error;
    console.warn("[proxy] Backend unavailable:", error);
    return serverUnavailableResponse(request);
  }
}

async function routeRequest(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  // This page must render without touching Supabase, even when the application host is unavailable.
  if (pathname === SERVER_UNAVAILABLE_PATH) {
    const locale = supportedLocaleForTag(request.nextUrl.searchParams.get("locale"));
    return nextClean(request, {
      [PUBLIC_THEME_HEADER]: "1",
      ...(locale ? { [LOCALE_HEADER]: locale } : {}),
    });
  }

  const host = normalizeHost(request.headers.get("host") ?? "");
  if (host && !isPrimaryHost(host)) {
    return new NextResponse("Not found", {
      status: 404,
      headers: { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex" },
    });
  }

  // App URLs carry short codes since readable URLs (lib/app-urls.ts): a
  // bookmark, email or pushed notification written with full ids moves to
  // the short form. Pure string work, before any session read.
  if (isProtectedPath(pathname) && (request.method === "GET" || request.method === "HEAD")) {
    const readable = shortenLegacyAppUrl(pathname, request.nextUrl.search);
    if (readable) {
      return NextResponse.redirect(new URL(readable, request.nextUrl.origin), 308);
    }
  }

  const supabaseUrl = process.env.MINDDY_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.MINDDY_PUBLIC_SUPABASE_ANON_KEY;

  const delivery = resolveDocumentationDelivery(pathname);
  if (delivery && delivery.format !== "html") {
    return NextResponse.rewrite(rewriteTo(request, "/md/documentation"), withRequestHeaders(request));
  }

  // Official documentation is independent of sessions and backend availability.
  if (resolveDocumentationPath(pathname)) {
    if (pathname === "/docs" && !prefersDocumentationMarkdown(request.headers.get("accept"))) {
      const preferred = supportedLocaleForTag(request.cookies.get("NEXT_LOCALE")?.value)
        ?? detectFromAcceptLanguage(request.headers.get("accept-language"));
      if (preferred && preferred !== "en") {
        const target = request.nextUrl.clone();
        target.pathname = documentationPath(null, preferred);
        return NextResponse.redirect(target, 307);
      }
    }
    return serveLocalizedPublicRoute(request, pathname);
  }

  // A self-hosted instance serves none of minddy Cloud's public site, its
  // terms included (MIN-1158): its root opens the app, the other pages open
  // on www.minddy.app.
  if (getDeploymentEdition() === "self-hosted") {
    const target = selfHostedPublicRedirect(pathname, request.nextUrl.search);
    if (target) {
      return NextResponse.redirect(new URL(target, process.env.MINDDY_PUBLIC_APP_URL || request.url), 307);
    }
  }

  // Changelog version pages are public and session-free, like the changelog.
  const versionPath = pathname.endsWith(".md") ? pathname.slice(0, -3) : pathname;
  const changelogVersion = resolveChangelogVersionPath(versionPath);
  if (changelogVersion) {
    if (isMobileAppUserAgent(request.headers.get("user-agent"))) {
      return NextResponse.redirect(new URL("/home", process.env.MINDDY_PUBLIC_APP_URL || request.url), 307);
    }
    return serveChangelogVersion(request, changelogVersion, versionPath, versionPath !== pathname);
  }

  // The blog (MIN-1177) is English and session-free: it is served as an
  // English public page whatever the visitor's locale preference, and like
  // the marketing pages it is never shown inside the mobile app.
  const blogPath = pathname.endsWith(".md") ? pathname.slice(0, -3) : pathname;
  if (BLOG_PATHS.has(blogPath)) {
    if (isMobileAppUserAgent(request.headers.get("user-agent"))) {
      return NextResponse.redirect(new URL("/home", process.env.MINDDY_PUBLIC_APP_URL || request.url), 307);
    }
    // Its text version, like every public page's (`app/md/blog/route.ts`).
    if (blogPath !== pathname || prefersDocumentationMarkdown(request.headers.get("accept"))) {
      return NextResponse.rewrite(rewriteTo(request, "/md/blog"), withRequestHeaders(request));
    }
    const response = serveLocalizedPublicRoute(request, blogPath);
    response.headers.append("Link", `<${blogPath}.md>; rel="alternate"; type="text/markdown"`);
    return response;
  }

  // The mobile app never shows the marketing site (MIN-907): its reader has
  // already installed the product. The client redirect in the marketing
  // layout still covers an older app that does not announce itself.
  if (
    PUBLIC_ROUTE_PATHS.has(pathname) &&
    isMobileAppUserAgent(request.headers.get("user-agent")) &&
    isMarketingRouteKey(routeByPath(pathname)?.key)
  ) {
    return NextResponse.redirect(new URL("/home", process.env.MINDDY_PUBLIC_APP_URL || request.url), 307);
  }

  const markdownDelivery = resolvePublicMarkdownDelivery(pathname);
  if (markdownDelivery) {
    return serveLocalizedPublicRoute(request, markdownDelivery.pathname, true);
  }
  // Text retrieval is independent of sessions, locale cookies, and backend health.
  if (PUBLIC_ROUTE_PATHS.has(pathname) && prefersDocumentationMarkdown(request.headers.get("accept"))) {
    return serveLocalizedPublicRoute(request, pathname, true);
  }
  if ((!supabaseUrl || !supabaseKey) && PUBLIC_ROUTE_PATHS.has(pathname)) {
    return serveLocalizedPublicRoute(request, pathname);
  }

  // Supabase not configured (empty .env) → don't block navigation.
  if (!supabaseUrl || !supabaseKey) {
    return nextClean(request);
  }

  // What session reading possibly has to write (MIN-293). Identify
  // as long as no session has been read — then there is nothing to carry forward.
  let applySession = <T extends NextResponse>(response: T): T => response;

  // --- Localized public site (the six pages of lib/public-routes.ts) ---------
  if (PUBLIC_ROUTE_PATHS.has(pathname)) {
    const route = routeByPath(pathname);

    if (route?.key === "home") {
      // An already logged in visitor who types minddy.app wants their app, not
      // the argument. The bounce lived in the page, where it cost a
      // `auth.getUser()` — a network round trip to GoTrue BEFORE the first
      // byte of the landing, which also made it non-cacheable. Here he
      // costs only one signature verification (MIN-88).
      const { session, applyCookies } = await readSession(
        request,
        supabaseUrl,
        supabaseKey,
      );
      applySession = applyCookies;
      if (session) {
        return applySession(NextResponse.redirect(new URL("/home", process.env.MINDDY_PUBLIC_APP_URL || request.url)));
      }

      // Visitor with a supported preference on `/` → its localized landing.
      // Cookie first (an explicit preference), then `Accept-Language`.
      //
      // TEMPORAIRE (307), jamais permanent : `/` doit rester crawlable telle
      // what, and Googlebot has neither cookies nor French `Accept-Language` — it
      // therefore always receives 200 on the English version.
      if (pathname === "/") {
        const cookieLocale = supportedLocaleForTag(
          request.cookies.get("NEXT_LOCALE")?.value,
        );
        const preferred =
          cookieLocale ??
          detectFromAcceptLanguage(request.headers.get("accept-language"));
        const preferredPath = route && preferred
          ? publicPathForLocale(route, preferred)
          : "/";
        if (preferredPath !== "/") {
          // `nextUrl.clone()`, and above all NOT `new URL("/fr", request.url)`:
          // a relative URL starts from the root and deletes the query. A
          // A localized visitor arriving on `/?utm_source=…` was previously sent
          // to a bare locale path — the attribution left with the query, and the landing
          // registered as `$direct`. This is exactly the traffic (campaign,
          // launch, newsletter) that we seek to measure.
          const target = request.nextUrl.clone();
          target.pathname = preferredPath;
          return applySession(NextResponse.redirect(target, 307));
        }
      }
    }

    return applySession(serveLocalizedPublicRoute(request, pathname));
  }

  // --- Other public routes (login, metadata assets, boards, etc.) ------
  if (PUBLIC_ROUTES.has(pathname) || hasPrefix(pathname, PUBLIC_PREFIXES)) {
    // On /login and /signup, bounce already-authenticated users to /home — except
    // if their session is still waiting for its second factor (MIN-132): /login EST
    // the challenge screen, and send them back to /home loops indefinitely.
    // `/signup` follows the same rule: a connected account does not have an account
    // create, and the wizard would exit by itself one frame later.
    if (pathname === "/login" || pathname === "/signup") {
      const { session, applyCookies } = await readSession(
        request,
        supabaseUrl,
        supabaseKey,
      );
      applySession = applyCookies;
      if (session && !awaitsMfaChallenge(session)) {
        // An invitation or invite link opened by someone already signed in,
        // now or before confirming their address: the page that answers it,
        // instead of `/home` dropping the token (MIN-1105).
        const answer = authReturnPath(request.nextUrl.searchParams) ??
          parseAuthReturn(request.cookies.get(AUTH_RETURN_COOKIE)?.value);
        if (answer) {
          const bounce = NextResponse.redirect(new URL(
            answer,
            process.env.MINDDY_PUBLIC_APP_URL || request.url,
          ));
          bounce.cookies.set(AUTH_RETURN_COOKIE, "", { path: "/", maxAge: 0 });
          return applySession(bounce);
        }
        const redirect = sanitizeInternalRedirectPath(request.nextUrl.searchParams.get("redirect"));
        const targetPath = new URL(redirect, request.url).pathname;
        const guideRoute = routeByPath(targetPath)?.key;
        const destination = resolveDocumentationPath(targetPath) || guideRoute === "selfHosting" || guideRoute === "selfHostingInstall" ? redirect : "/home";
        return applySession(NextResponse.redirect(new URL(destination, process.env.MINDDY_PUBLIC_APP_URL || request.url)));
      }
    }

    const isPublicSite = hasPrefix(pathname, PUBLIC_SITE_PREFIXES);
    const response = isPublicSite
      ? nextClean(request, { [PUBLIC_THEME_HEADER]: "1" })
      : nextClean(request);
    // Signing in from an invitation: remembered for the email confirmation,
    // which loses the query on its way back (lib/auth-return.ts).
    const returnPath = pathname === "/login" || pathname === "/signup"
      ? authReturnPath(request.nextUrl.searchParams)
      : null;
    if (returnPath) {
      response.cookies.set(AUTH_RETURN_COOKIE, returnPath, {
        path: "/",
        httpOnly: true,
        sameSite: "lax",
        secure: request.nextUrl.protocol === "https:",
        maxAge: AUTH_RETURN_MAX_AGE,
      });
    }

    // Feedback boards and shared views: outside the index whatever happens. THE
    // `metadata.robots` of pages only covers HTML — not responses
    // JSON, images, nor subroutes.
    if (hasPrefix(pathname, NOINDEX_PREFIXES)) {
      response.headers.set("X-Robots-Tag", "noindex");
    }
    return applySession(response);
  }

  // --- Everything that is not protected is rendered (and therefore in 404) ---------
  if (!isProtectedPath(pathname)) {
    return nextClean(request);
  }

  // --- Routes de l'app : session obligatoire -------------------------------
  let response = nextClean(request);

  // Cookies written while reading the session (MIN-293): the response is
  // rebuilt below when the account theme is asserted, and a rebuild must
  // carry them — or the rotation is spent and the next refresh dies.
  let refreshedCookies: {
    name: string;
    value: string;
    options?: Record<string, unknown>;
  }[] = [];

  const supabase = createServerClient(supabaseUrl, supabaseKey, {
    global: { fetch: supabaseServerFetch, headers: visitorAddressHeaders(request.headers) },
    cookieOptions: serverSupabaseCookieOptions(),
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        refreshedCookies = cookiesToSet;
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = nextClean(request);
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, { ...options, ...SESSION_COOKIE_OPTIONS })
        );
      },
    },
  });

  // `getSession()` reads cookies but does not verify the JWT signature. This
  // route uses only the session and token for routing and cookie refreshes;
  // APIs keep their own identity verification.
  const { data: { session }, error } = await supabase.auth.getSession();
  if (error && isBackendUnavailableError(error)) throw error;

  // No session, or session whose second factor has not yet been
  // presented (MIN-132): in both cases the destination is /login, which renders
  // the form or the challenge screen depending on what it finds.
  if (!session || awaitsMfaChallenge(session)) {
    // An invite link is mostly opened by someone without an account yet: it
    // starts on sign-up, which keeps the link through the email confirmation
    // (MIN-1105). Sign-up offers to sign in instead.
    const joinToken = !session ? /^\/join\/([A-Za-z0-9_-]{1,128})$/.exec(pathname)?.[1] : undefined;
    const loginUrl = new URL(joinToken ? "/signup" : "/login", process.env.MINDDY_PUBLIC_APP_URL || request.url);
    if (joinToken) loginUrl.searchParams.set("join", joinToken);
    // pathname + search: /oauth/authorize must find its parameters
    // (client_id, code_challenge…) after passing through /login.
    loginUrl.searchParams.set("redirect", pathname + request.nextUrl.search);
    const redirect = NextResponse.redirect(loginUrl);
    // Even on redirection: an app URL does not have to appear in an index,
    // if only as “page with redirection”.
    redirect.headers.set("X-Robots-Tag", "noindex, nofollow");
    // Preserve token rotation or deletion when an expired session redirects to
    // sign-in. Otherwise the next request reuses the same invalid refresh token.
    for (const { name, value, options } of refreshedCookies) {
      redirect.cookies.set(name, value, { ...options, ...SESSION_COOKIE_OPTIONS });
    }
    return redirect;
  }

  // A password sign-in without a destination of its own lands on /home, so
  // an invitation or invite link remembered on the sign-in pages is spent on
  // the first arrival there: someone who confirmed their address on another
  // device and signed in here still reaches it (MIN-1105).
  const pendingReturn = pathname === "/home"
    ? parseAuthReturn(request.cookies.get(AUTH_RETURN_COOKIE)?.value)
    : null;
  if (pendingReturn) {
    const bounce = NextResponse.redirect(new URL(pendingReturn, process.env.MINDDY_PUBLIC_APP_URL || request.url));
    bounce.cookies.set(AUTH_RETURN_COOKIE, "", { path: "/", maxAge: 0 });
    for (const { name, value, options } of refreshedCookies) {
      bounce.cookies.set(name, value, { ...options, ...SESSION_COOKIE_OPTIONS });
    }
    return bounce;
  }

  // Cross-device theme (account settings): the chosen appearance travels
  // in `user_metadata`, so the root layout can start from the ACCOUNT value
  // instead of the app default — the pre-paint script applies it before the
  // first paint, with no flash, even on a device that has never been seen.
  // Re-asserted on EVERY request (unlike the NEXT_LOCALE seed below, which is
  // written once): a stale theme is visible immediately, in every pixel.
  // The palettes chosen per mode (MIN-696) ride along, ALWAYS asserted —
  // defaults included — so an account without a choice never inherits the
  // previous account's attributes or a stale device state.
  // Placed BEFORE the noindex header below: the rebuild replaces the
  // response, and anything set earlier on it would be lost.
  const userMetadata = sessionUserMetadata(session);
  const accountTheme = resolveAccountTheme(userMetadata);
  response = nextClean(request, {
    ...(accountTheme ? { [ACCOUNT_THEME_HEADER]: accountTheme } : {}),
    ...themeAppearanceHeaders(resolveThemeAppearance(userMetadata)),
    // A document load carries its startup reads (MIN-880, lib/server-seed.ts).
    ...(request.method === "GET" && isDocumentRequest(request.headers)
      ? { [SERVER_SEED_PATH_HEADER]: pathname + request.nextUrl.search } : {}),
  });
  for (const { name, value, options } of refreshedCookies) {
    response.cookies.set(name, value, { ...options, ...SESSION_COOKIE_OPTIONS });
  }

  // The authenticated app has nothing to do in an index, whatever
  // the environment. `app/(app)/layout.tsx` already places `robots: noindex` on the
  //HTML; this header covers everything else (MIN-88).
  response.headers.set("X-Robots-Tag", "noindex, nofollow");

  // Cross-device locale: if no NEXT_LOCALE cookie yet, seed it from the user's
  // saved preference so the UI language follows the account, not the browser.
  if (!request.cookies.get("NEXT_LOCALE")?.value) {
    const metaLocale = userMetadata?.locale;
    if (typeof metaLocale === "string") {
      response.cookies.set("NEXT_LOCALE", metaLocale, {
        path: "/",
        maxAge: 60 * 60 * 24 * 365,
        sameSite: "lax",
      });
    }
  }

  // A sign-in that goes straight to the invitation or invite link page
  // answers it there, without passing /login, /signup or /home: the
  // remembered destination is spent here, or the next /home would bounce
  // back to it (MIN-1106).
  const remembered = parseAuthReturn(request.cookies.get(AUTH_RETURN_COOKIE)?.value);
  if (remembered && remembered === pathname) {
    response.cookies.set(AUTH_RETURN_COOKIE, "", { path: "/", maxAge: 0 });
  }

  return response;
}

// Static files skip the proxy. A video is read in byte ranges, one request
// each, so the landing film (`public/videos/`) and its captions are listed too.
export const config = {
  matcher: [
    "/((?!api/|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|mp4|vtt|js|css|woff2?)$).*)",
  ],
};
