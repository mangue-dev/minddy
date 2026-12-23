import { RssIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { publicPageMetadata } from "@/lib/seo";
import type { Locale } from "@/i18n/config";
import { getChangelogIndex, getChangelogPage } from "@/lib/server/changelog";
import { releaseAnchor } from "@/lib/changelog-routes";
import { publicPathForLocale, routeByKey } from "@/lib/public-routes";
import { ChangelogStructuredData } from "@/components/marketing/structured-data";
import { changelogFeedPath } from "@/lib/changelog-feed";
import { PageHeader } from "@/components/marketing/page-header";
import { SectionCta } from "@/components/marketing/section-cta";
import { ChangelogHashTarget } from "@/components/changelog/hash-target";
import { ChangelogRelease } from "@/components/changelog/release";
import { ReleaseRow } from "@/components/changelog/release-row";

/**
 * The published releases: the latest in full, then one row per older version,
 * each leading to its own page.
 */
export async function generateMetadata(): Promise<Metadata> {
  const locale = (await getLocale()) as Locale;
  const base = await publicPageMetadata({ routeKey: "changelog", locale });

  return {
    ...base,
    alternates: {
      ...base.alternates,
      // What a feed reader — and some crawlers — are looking for when
      // he “discovers” a site: a `alternate` tag in the `<head>`.
      types: { "application/rss+xml": [{ url: changelogFeedPath(locale), title: "minddy" }] },
    },
  };
}

export default async function ChangelogPage() {
  const locale = (await getLocale()) as Locale;
  const t = await getTranslations("Changelog");
  const [{ releases: latest }, index] = await Promise.all([getChangelogPage(locale), getChangelogIndex()]);
  const older = index.slice(latest.length);
  const basePath = publicPathForLocale(routeByKey("changelog"), locale);

  return (
    <>
      <ChangelogStructuredData releases={index} />
      <ChangelogHashTarget locale={locale} basePath={basePath} />
      <div className="px-6 pt-32 pb-24 sm:pt-44 sm:pb-32">
        <div className="mx-auto max-w-[1240px]">
          <div className="grid items-end gap-x-6 gap-y-8 lg:grid-cols-3">
            <PageHeader title={t("heroTitle")} description={t("heroBody")} className="lg:col-span-2" />
            <a
              href={changelogFeedPath(locale)}
              className="inline-flex h-11 items-center gap-2 justify-self-start rounded-full bg-muted px-5 text-base font-medium transition-colors hover:bg-control-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <HugeiconsIcon icon={RssIcon} className="size-4.5" aria-hidden />
              {t("subscribe")}
            </a>
          </div>

          <ol className="mt-24 space-y-28 sm:mt-36 sm:space-y-44">
            {latest.map((release) => (
              <li key={release.version} id={releaseAnchor(release.version)} className="scroll-mt-28">
                <ChangelogRelease release={release} locale={locale} href={`${basePath}/${release.version}`} />
              </li>
            ))}
          </ol>

          {older.length > 0 && (
            <section className="mt-28 sm:mt-44">
              <h2 className="mb-8 text-[28px] leading-tight font-medium tracking-[-0.035em] sm:text-[32px]">{t("more")}</h2>
              <ul className="divide-y divide-border border-y border-border">
                {older.map(({ version, publishedAt, copy }) => (
                  <li key={version} id={releaseAnchor(version)} className="scroll-mt-28">
                    <ReleaseRow version={version} publishedAt={publishedAt} title={copy[locale].title} locale={locale} href={`${basePath}/${version}`} />
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
      <SectionCta />
    </>
  );
}
