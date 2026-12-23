import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { locales, type Locale } from "@/i18n/config";
import { metaExcerpt, ogImageUrl, socialMetadata } from "@/lib/seo";
import { getChangelogIndex, getChangelogRelease, summarizeRelease } from "@/lib/server/changelog";
import { changelogFeedPath } from "@/lib/changelog-feed";
import { changelogVersionPath } from "@/lib/changelog-routes";
import { publicPathForLocale, routeByKey } from "@/lib/public-routes";
import { ChangelogHashTarget } from "@/components/changelog/hash-target";
import { HighlightDetails, HighlightPanel } from "@/components/changelog/highlight";
import { ChangesByCategory, ReleaseDate } from "@/components/changelog/release";
import { ReleaseRow } from "@/components/changelog/release-row";
import { PageHeader } from "@/components/marketing/page-header";
import { SectionCta } from "@/components/marketing/section-cta";
import { ChangelogVersionStructuredData } from "@/components/marketing/structured-data";

/**
 * One release on its own page (MIN-1136), so each version can be found,
 * linked and cited on its own. The version comes from the publication index;
 * anything it does not list answers 404.
 */
async function publishedRelease(version: string) {
  if (!(await getChangelogIndex()).some((entry) => entry.version === version)) return null;
  const release = await getChangelogRelease(version);
  // A published version whose content cannot be read right now is an outage,
  // not a missing page: a 404 would tell search engines to drop it.
  if (!release) throw new Error("Changelog content is temporarily unavailable");
  return release;
}

export async function generateMetadata({ params }: { params: Promise<{ version: string }> }): Promise<Metadata> {
  const { version } = await params;
  const release = await publishedRelease(version);
  if (!release) return {};
  const locale = (await getLocale()) as Locale;
  const title = `minddy ${version}: ${release.copy[locale].title}`;
  const description = metaExcerpt(release.copy[locale].summary);
  const path = changelogVersionPath(version, locale);
  const languages: Record<string, string> = Object.fromEntries(locales.map((l) => [l, changelogVersionPath(version, l)]));
  languages["x-default"] = changelogVersionPath(version, "en");
  const social = socialMetadata({ title, description, url: path, locale, image: ogImageUrl("changelog", locale) });

  return {
    title: { absolute: title },
    description,
    alternates: {
      canonical: path,
      languages,
      types: { "application/rss+xml": [{ url: changelogFeedPath(locale), title: "minddy" }] },
    },
    ...social,
    openGraph: { ...social.openGraph, type: "article", publishedTime: release.publishedAt },
  };
}

export default async function ChangelogVersionPage({ params }: { params: Promise<{ version: string }> }) {
  const { version } = await params;
  const release = await publishedRelease(version);
  if (!release) notFound();
  const locale = (await getLocale()) as Locale;
  const t = await getTranslations("Changelog");
  const summary = summarizeRelease(release, locale);
  const { features, changes } = summary;
  const index = await getChangelogIndex();
  const position = index.findIndex((entry) => entry.version === version);
  const previous = index[position + 1];
  const basePath = publicPathForLocale(routeByKey("changelog"), locale);

  return (
    <>
      <ChangelogVersionStructuredData release={summary} modifiedAt={index[position]?.revisedAt ?? release.publishedAt} />
      <ChangelogHashTarget locale={locale} basePath={basePath} />
      <article className="px-6 pt-28 pb-24 sm:pt-36 sm:pb-32">
        <div className="@container mx-auto max-w-[1240px]">
          <div className="grid items-end gap-x-6 gap-y-8 @5xl:grid-cols-3">
            <PageHeader title={summary.title} description={summary.summary}
              back={{ href: basePath, label: t("allUpdates") }} className="@5xl:col-span-2" />
            <ReleaseDate release={summary} locale={locale} className="@5xl:flex-col" />
          </div>

          {features.length > 0 && (
            <ul className="mt-16 space-y-16 @5xl:mt-20 @5xl:space-y-10">
              {features.map((feature) => (
                <li key={feature.id} id={feature.id} className="grid scroll-mt-28 gap-6 @5xl:grid-cols-3">
                  <HighlightPanel illustration={feature.illustration} large />
                  <div>
                    <h2 className="text-2xl leading-snug font-medium tracking-tight text-balance sm:text-[28px]">{feature.title}</h2>
                    <HighlightDetails feature={feature} className="mt-4" />
                  </div>
                </li>
              ))}
            </ul>
          )}

          {changes.length > 0 && (
            <section className="mt-24 @5xl:mt-32">
              {features.length > 0 && (
                <h2 className="mb-8 text-[28px] leading-tight font-medium tracking-[-0.035em] sm:text-[32px]">{t("otherChangesShort")}</h2>
              )}
              <div className="border-t border-border pt-9"><ChangesByCategory changes={changes} /></div>
            </section>
          )}

          {previous && (
            <nav aria-label={t("previousVersion")} className="mt-20 border-y border-border">
              <ReleaseRow version={previous.version} publishedAt={previous.publishedAt} title={previous.copy[locale].title}
                locale={locale} href={`${basePath}/${previous.version}`} note={t("previousVersion")} />
            </nav>
          )}
        </div>
      </article>
      <SectionCta />
    </>
  );
}
