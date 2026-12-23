import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { locales, type Locale } from "@/i18n/config";
import {
  publicPathForLocale,
  publicRouteVariants,
  routeByKey, type PublicRouteKey,
} from "@/lib/public-routes";
import { SITE_URL } from "@/lib/site";

/**
 * Metadata factory for public pages (MIN-88).
 *
 * A single place that knows how to place a tag. Before, each page composed its own
 * by hand: the landing and the prices declared `canonical` +
 * `openGraph`, the four legal pages only included one `title` — therefore no
 * description, no canonical, and no sharing sticker (Next does derive
 * `twitter:*` from `openGraph`, but it cannot derive anything that doesn't exist).
 *
 * What it produces for any public page and each explicit locale variant:
 * `title`, `description`, `canonical`, reciprocal `hreflang` entries,
 * the complete `openGraph` block, and the explicit `twitter` block.
 *
 * `x-default` points to English: this is the version served to visitors who
 * have not expressed a supported preference. Every page exists in all locales.
 */

const OG_LOCALE: Record<Locale, string> = { en: "en_US", fr: "fr_FR",
  de: "de_DE",
  "pt-BR": "pt_BR",
  it: "it_IT",
  es: "es_ES",
};

/**
 * Sharing block of a public page without a dedicated thumbnail (MIN-95).
 *
 * Any page that declares its own `openGraph` must declare it COMPLETE: Next
 * replaces the parent's object, it does not merge it field by field. Without that,
 * a page which would only have had its title left with the `og:description` of
 * the landing.
 *
 * `image` is optional on purpose. Public token pages (`publicTokenMetadata`)
 * stay image-free: sticking a generic minddy sticker on a customer's board
 * would be a contradiction in terms, and a `summary` card without an image
 * displays title and description — which is exactly what it says. The brand
 * pages with no route of their own (`/login`, `/signup`) pass the landing's
 * thumbnail so that every sticker of the site carries the pastel image.
 */
export function socialMetadata({
  title,
  description,
  url,
  locale,
  image,
}: {
  title: string;
  description: string;
  /** URL (absolute or relative to `metadataBase`) of the page. */
  url?: string;
  locale: Locale;
  /** Absolute URL of the sharing thumbnail, when the page has one. */
  image?: string;
}): Pick<Metadata, "openGraph" | "twitter"> {
  return {
    openGraph: {
      type: "website",
      siteName: "minddy",
      locale: OG_LOCALE[locale],
      ...(url ? { url } : {}),
      title,
      description,
      ...(image
        ? { images: [{ url: image, width: 1200, height: 630, alt: title }] }
        : {}),
    },
    twitter: {
      // Without an image, `summary_large_image` would reserve a dead zone:
      // the compact card shows title and description at their best.
      card: image ? "summary_large_image" : "summary",
      title,
      description,
      ...(image ? { images: [image] } : {}),
    },
  };
}

/**
 * Metadata of public token pages (MIN-95) — feedback board
 * `/f/<token>` and its subpages, shared view `/share/<token>`.
 *
 * These pages remain `noindex`: their URL IS permission, it has nothing to
 * do in an index. But they are made to be STICKED — in a
 * Slack, an email, a message — and a link preview reads `og:*`, not `robots`.
 * Without their own OpenGraph block, they inherited that of the root layout: all
 * all clients' boards noticed “minddy — A minimal issue
 * tracker”.
 */
export function publicTokenMetadata({
  title,
  description,
  canonical,
  locale,
}: {
  title: string;
  description: string;
  /** Authentic absolute URL, when the page also responds on a client domain. */
  canonical?: string;
  locale: Locale;
}): Metadata {
  return {
    title,
    description,
    ...(canonical ? { alternates: { canonical } } : {}),
    ...socialMetadata({ title, description, url: canonical, locale }),
    robots: { index: false, follow: false },
  };
}

/**
 * Cuts free text into a description of reasonable length — engines
 * and link previews truncate around 160 characters, so we might as well decide
 * ourselves where the sentence stops. Cut on a word, never in the middle.
 */
export function metaExcerpt(raw: string, max = 160): string {
  const text = raw.replace(/\s+/g, " ").trim();
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > max / 2 ? cut.slice(0, lastSpace) : cut).trimEnd()}…`;
}

/**
 * Design version of the sharing images. Slack, X and LinkedIn keep an image by
 * its address, so a redesign has to change every address to be seen: raise this
 * number then. Older addresses redirect to the current one.
 */
const OG_IMAGE_VERSION = "2";

/** The one query string `app/og/route.tsx` renders for a page; it redirects the others here. */
export function ogImageSearch(routeKey: PublicRouteKey, locale: Locale): string {
  return new URLSearchParams({ route: routeKey, locale, v: OG_IMAGE_VERSION }).toString();
}

/** The same for an article, in `app/og/documentation/route.tsx`. */
export function documentationOgImageSearch(articleId: string, locale: Locale): string {
  return new URLSearchParams({ article: articleId, locale, v: OG_IMAGE_VERSION }).toString();
}

/** Absolute URL of a page's sharing thumbnail, in its language. */
export function ogImageUrl(routeKey: PublicRouteKey, locale: Locale): string {
  return `${SITE_URL}/og?${ogImageSearch(routeKey, locale)}`;
}

/** Article thumbnails use stable IDs; their titles come from the localized corpus. */
export function documentationOgImageUrl(articleId: string, locale: Locale): string {
  return `${SITE_URL}/og/documentation?${documentationOgImageSearch(articleId, locale)}`;
}

export async function publicPageMetadata({
  routeKey,
  locale,
}: {
  routeKey: PublicRouteKey;
  locale: Locale;
}): Promise<Metadata> {
  const route = routeByKey(routeKey);
  const t = await getTranslations({ locale, namespace: route.namespace });

  const title = t("metaTitle");
  const description = t("metaDescription");
  const path = publicPathForLocale(route, locale);
  const image = ogImageUrl(routeKey, locale);

  // `languages` must list ALL variants, including the one on the page
  // common: a hreflang that does not reference itself is reported as
  // "missing return" by Search Console, and the group is ignored.
  const languages: Record<string, string> = Object.fromEntries(
    publicRouteVariants(route).map((variant) => [variant.locale, variant.path]),
  );
  languages["x-default"] = route.en;

  return {
    title: route.titleIsAbsolute ? { absolute: title } : title,
    description,
    alternates: { canonical: path, languages },
    openGraph: {
      type: "website",
      siteName: "minddy",
      locale: OG_LOCALE[locale],
      alternateLocale: locales.filter((l) => l !== locale).map((l) => OG_LOCALE[l]),
      url: path,
      title,
      description,
      images: [{ url: image, width: 1200, height: 630, alt: title }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
  };
}

/**
 * Metadata of a blog page (MIN-1177). The blog is English only: its one URL is
 * canonical, and its `hreflang` group names that URL alone, as English and as
 * the default, so no localized page is offered as its translation.
 */
export function blogPageMetadata({
  title,
  description,
  path,
  dates,
}: {
  title: string;
  description: string;
  path: string;
  /** An article's dates; absent on the index. */
  dates?: { publishedAt: string; updatedAt: string };
}): Metadata {
  const image = ogImageUrl("home", "en");
  return {
    title,
    description,
    alternates: { canonical: path, languages: { en: path, "x-default": path } },
    openGraph: {
      type: dates ? "article" : "website",
      siteName: "minddy",
      locale: OG_LOCALE.en,
      url: path,
      title,
      description,
      images: [{ url: image, width: 1200, height: 630, alt: title }],
      ...(dates ? { publishedTime: dates.publishedAt, modifiedTime: dates.updatedAt } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
  };
}
