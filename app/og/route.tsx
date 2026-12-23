import { NextResponse, type NextRequest } from "next/server";
import { getClientIp } from "@/lib/server/request-ip";
import { rateLimitRefusal } from "@/lib/server/session-rate-limit";
import { pageCard, shareImageResponse } from "@/lib/server/share-image/render";
import { locales, defaultLocale, type Locale } from "@/i18n/config";
import { PUBLIC_ROUTES, type PublicRouteKey } from "@/lib/public-routes";
import { ogImageSearch } from "@/lib/seo";

/**
 * Public site sharing image (MIN-88, redesign MIN-1256): what a minddy link shows
 * in Slack, X or an email client. One image per public page and per language,
 * `?route=<key>&locale=<lang>&v=<design>`; `lib/seo.ts` writes the address.
 *
 * `lib/server/share-image/` holds the drawing: `pages.tsx` says what each page
 * shows, and its texts live in the `ShareImage` namespace.
 */

export const contentType = "image/png";

const ROUTE_KEYS = new Set<string>(PUBLIC_ROUTES.map((route) => route.key));

function parseParams(request: NextRequest): { key: PublicRouteKey; locale: Locale } {
  const params = request.nextUrl.searchParams;
  const rawKey = params.get("route") ?? "";
  const rawLocale = params.get("locale") ?? "";
  return {
    // Public parameters, therefore arbitrary: we fall back to the landing in
    // English rather than rendering an error image in a link preview.
    key: (ROUTE_KEYS.has(rawKey) ? rawKey : "home") as PublicRouteKey,
    locale: ((locales as readonly string[]).includes(rawLocale)
      ? rawLocale
      : defaultLocale) as Locale,
  };
}

/**
 * How many thumbnails a single IP address can RENDER per minute.
 *
 * The satori rendering of a 1200x630 PNG is, by far, the most expensive
 * calculation this app offers without authentication. The bound is high because
 * legitimate scrapers (Slack, X, an email client) type in bursts on the
 * canonical addresses — but it exists, which was not always the case.
 */
const OG_RATE_LIMIT = { limit: 60, windowMs: 60_000 };

export async function GET(request: NextRequest) {
  const { key, locale } = parseParams(request);

  // The CACHE KEY, first (MIN-348). The content depends only on the page and the
  // language, but the CDN indexes on the entire URL: `?route=home&x=1`, `&x=2`,
  // `&x=3`… are as many new entries, therefore as many renderings. Any other
  // address, those of the previous design included, is therefore returned to the
  // canonical one (308) without rendering the image, which leaves one address per
  // page and per language. The limiter below only keeps these.
  const canonical = ogImageSearch(key, locale);
  if (request.nextUrl.search.replace(/^\?/, "") !== canonical) {
    const target = new URL(request.nextUrl);
    target.search = canonical;
    return NextResponse.redirect(target, {
      status: 308,
      headers: { "Cache-Control": "public, max-age=3600, s-maxage=86400" },
    });
  }

  const refused = rateLimitRefusal(`ip:${getClientIp(request)}`, "og", OG_RATE_LIMIT);
  if (refused) return refused;

  // The content only depends on the URL: once rendered, the image can remain for
  // a long time in the CDN and with scrapers.
  return shareImageResponse(await pageCard(key, locale), {
    "Cache-Control": "public, max-age=3600, s-maxage=86400, immutable",
  });
}
