import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowLeft01Icon, RssIcon } from "@hugeicons/core-free-icons";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { locales, type Locale } from "@/i18n/config";
import { metaExcerpt, ogImageUrl, socialMetadata } from "@/lib/seo";
import { getChangelogIndex, getChangelogRelease, summarizeRelease } from "@/lib/server/changelog";
import { changelogFeedPath } from "@/lib/changelog-feed";
import { changelogVersionPath } from "@/lib/changelog-routes";
import { publicPathForLocale, routeByKey } from "@/lib/public-routes";
import { ChangelogRelease } from "@/components/changelog-release";
import { SectionCta } from "@/components/marketing/section-cta";
import { ChangelogVersionStructuredData } from "@/components/marketing/structured-data";
import styles from "@/components/changelog-cards.module.css";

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

  return (
    <>
      <ChangelogVersionStructuredData release={summary} />
      <section className="pt-24 pb-16 sm:pt-28 sm:pb-20">
        <div className="mx-auto w-full max-w-5xl px-4 sm:px-6">
          <Link href={publicPathForLocale(routeByKey("changelog"), locale)}
            className="mb-10 inline-flex min-h-11 items-center gap-1.5 rounded-sm text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
            <HugeiconsIcon icon={ArrowLeft01Icon} className="size-4" aria-hidden />
            {t("allUpdates")}
          </Link>
          <article className={styles.release}>
            <ChangelogRelease release={summary} locale={locale} heading="h1"
              labels={{ more: t("more"), loading: t("loading"), error: t("error"), retry: t("retry"), details: t("details") }} />
          </article>
          <a href={changelogFeedPath(locale)}
            className="mt-12 inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline">
            <HugeiconsIcon icon={RssIcon} className="h-3.5 w-3.5" aria-hidden />
            {t("subscribe")}
          </a>
        </div>
      </section>
      <SectionCta />
    </>
  );
}
