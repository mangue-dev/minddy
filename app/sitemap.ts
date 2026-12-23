import type { MetadataRoute } from "next";
import { PUBLIC_ROUTES, publicRouteVariants } from "@/lib/public-routes";
import { getChangelogIndex } from "@/lib/server/changelog";
import { SITE_URL } from "@/lib/site";
import { getPublishedDocumentation } from "@/lib/server/documentation";
import { documentationPath } from "@/lib/documentation-core.mjs";
import { locales } from "@/i18n/config";
import { changelogVersionPath } from "@/lib/changelog-routes";
import { getDeploymentEdition } from "@/lib/env";
import { BLOG_ARTICLES, BLOG_LAST_MODIFIED, BLOG_ROOT, blogArticlePath } from "@/lib/blog";

/**
 * Sitemap for every explicit public locale URL (MIN-88). `/login` and
 * `/signup` are accessible without an account but have no independent public
 * content, so listing them would dilute the index without adding anything.
 *
 * Each entry carries its `alternates.languages`, which Next renders in
 * `<xhtml:link rel="alternate" hreflang="…">`. It is the obligatory counterpart of
 * `hreflang` of `<head>`: declared on one side only, Google signals a “return
 * missing” and ignores the group, leaving variants to compete on the same queries.
 *
 * The route table (and its hand-held `lastModified`) lives in
 * `lib/public-routes.ts`: proxy, metadata and links read it
 * Also. `priority` and `changeFrequency` stay because Bing is looking at them
 * a little more; Google has been ignoring them for a long time.
 */
export const revalidate = 60;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const releases = await getChangelogIndex();
  const latestRelease = releases[0]?.publishedAt;
  // A self-hosted instance serves only the documentation of minddy's public
  // site (MIN-1158): the other pages open on www.minddy.app.
  const selfHosted = getDeploymentEdition() === "self-hosted";
  const served = selfHosted ? PUBLIC_ROUTES.filter((route) => route.key === "documentation") : PUBLIC_ROUTES;
  const publicPages = served.flatMap((route) => {
    const variants = publicRouteVariants(route);
    const languages = Object.fromEntries(
      variants.map(({ locale, path }) => [locale, `${SITE_URL}${path}`]),
    );
    languages["x-default"] = `${SITE_URL}${route.en}`;

    return variants.map(({ path }) => ({
      url: `${SITE_URL}${path}`,
      lastModified: route.key === "changelog" ? latestRelease ?? route.lastModified : route.lastModified,
      changeFrequency: "monthly" as const,
      priority: route.priority,
      alternates: { languages },
    }));
  });
  // Route handlers do not share React's render cache. Load each locale once.
  const documentation = new Map(locales.map(locale => [locale,
    new Map(getPublishedDocumentation(locale).map(article => [article.id, article]))]));
  const articles = [...documentation.get("en")!.values()].flatMap(article => {
    const languages = Object.fromEntries(locales.map(locale => [locale, `${SITE_URL}${documentationPath(article.id, locale)}`]));
    languages["x-default"] = `${SITE_URL}${documentationPath(article.id, "en")}`;
    return locales.map(locale => ({ url: `${SITE_URL}${documentationPath(article.id, locale)}`,
      lastModified: documentation.get(locale)!.get(article.id)!.updatedAt,
      changeFrequency: "monthly" as const, priority: 0.7, alternates: { languages } }));
  });
  // One page per published version (MIN-1136), dated by its publication: a
  // release page changes only when its text is revised.
  const versions = releases.flatMap(({ version, publishedAt, revisedAt }) => {
    const languages = Object.fromEntries(locales.map(locale => [locale, `${SITE_URL}${changelogVersionPath(version, locale)}`]));
    languages["x-default"] = `${SITE_URL}${changelogVersionPath(version, "en")}`;
    return locales.map(locale => ({ url: `${SITE_URL}${changelogVersionPath(version, locale)}`,
      lastModified: revisedAt ?? publishedAt, changeFrequency: "yearly" as const, priority: 0.5, alternates: { languages } }));
  });
  // The blog is English only (MIN-1177): each URL is its own default.
  const blog = [
    { url: `${SITE_URL}${BLOG_ROOT}`, lastModified: BLOG_LAST_MODIFIED, priority: 0.6 },
    ...BLOG_ARTICLES.map((article) => ({
      url: `${SITE_URL}${blogArticlePath(article.slug)}`, lastModified: article.updatedAt, priority: 0.6,
    })),
  ].map((entry) => ({
    ...entry, changeFrequency: "monthly" as const,
    alternates: { languages: { en: entry.url, "x-default": entry.url } },
  }));
  return [...publicPages, ...articles, ...(selfHosted ? [] : [...versions, ...blog])];
}
