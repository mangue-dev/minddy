import { NextResponse, type NextRequest } from "next/server";
import { defaultLocale, locales, type Locale } from "@/i18n/config";
import { documentationOgImageSearch } from "@/lib/seo";
import { getLegacyDocumentationRoute, getVisibleDocumentation, isDocumentationPreview } from "@/lib/server/documentation";
import { getClientIp } from "@/lib/server/request-ip";
import { rateLimitRefusal } from "@/lib/server/session-rate-limit";
import { articleCard, shareImageResponse } from "@/lib/server/share-image/render";

/** Sharing image of a manual article: its title, with pills on the words `shareHighlights` names. */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const rawLocale = params.get("locale") ?? "";
  const locale = ((locales as readonly string[]).includes(rawLocale) ? rawLocale : defaultLocale) as Locale;
  const id = params.get("article") ?? "";
  const canonicalId = getLegacyDocumentationRoute(id)?.article ?? id;
  const article = getVisibleDocumentation(locale).find(item => item.id === canonicalId);
  if (!article) return new NextResponse("Not found", { status: 404 });

  const preview = isDocumentationPreview();
  const cacheControl = preview ? "private, no-store" : "public, max-age=3600, s-maxage=86400";
  // Keep the renderable URL set bounded, including legacy links and extra parameters.
  const canonical = documentationOgImageSearch(article.id, locale);
  if (request.nextUrl.search.slice(1) !== canonical) {
    const target = new URL(request.nextUrl);
    target.search = canonical;
    return NextResponse.redirect(target, { status: 308, headers: { "Cache-Control": cacheControl } });
  }

  // Share the public site's image-rendering budget rather than adding a second pool.
  const refused = rateLimitRefusal(`ip:${getClientIp(request)}`, "og", { limit: 60, windowMs: 60_000 });
  if (refused) return refused;

  return shareImageResponse(await articleCard(article), { "Cache-Control": cacheControl });
}
