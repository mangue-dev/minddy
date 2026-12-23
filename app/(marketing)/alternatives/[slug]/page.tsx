import { HugeiconsIcon } from "@hugeicons/react";
import { Tick02Icon } from "@hugeicons/core-free-icons";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import type { Locale } from "@/i18n/config";
import { COMPARISONS, COMPARISON_POINTS, COMPARISON_ROWS, comparisonBySlug } from "@/lib/comparisons";
import { signupHref } from "@/lib/env";
import { IMPORT_GUIDES } from "@/lib/import-guides";
import { localizedHref } from "@/lib/locale-href";
import { comparisonRelatedPages } from "@/lib/related-pages";
import { publicPageMetadata } from "@/lib/seo";
import { comparisonGuides } from "@/lib/server/comparison-guides";
import { relatedLinks } from "@/lib/server/related-links";
import { cn } from "@/lib/utils";
import { BAND_TONES } from "@/components/marketing/card-tones";
import { ImportSection } from "@/components/marketing/import-section";
import { SECTION_TITLE, TEXT, WIDE } from "@/components/marketing/landing-layout";
import { OtherComparisons } from "@/components/marketing/other-comparisons";
import { PageHeader } from "@/components/marketing/page-header";
import { SectionCta } from "@/components/marketing/section-cta";
import { SourceLink, SourcesDetails } from "@/components/marketing/sources-details";
import { PageStructuredData } from "@/components/marketing/structured-data";
import { ToolLogo } from "@/components/marketing/tool-logo";
import { TrackedCta } from "@/components/marketing/tracked-cta";

export function generateStaticParams() {
  return COMPARISONS.map(comparison => ({ slug: comparison.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const comparison = comparisonBySlug((await params).slug);
  if (!comparison) return {};
  return publicPageMetadata({ routeKey: comparison.routeKey, locale: (await getLocale()) as Locale });
}

const MINDDY = { slug: "minddy", name: "minddy" };

/** Three columns: what is compared, minddy on its lavender panel, the other product. */
const ROW = "md:grid md:grid-cols-[minmax(0,330fr)_minmax(0,455fr)_minmax(0,455fr)]";
/** On a phone the two products stack under the row's name, told apart by their marks. */
const CELL = "flex items-center gap-3.5 text-base leading-snug font-medium md:block md:text-[17px]";

/** One sourced comparison layout serves every competitor and locale. */
export default async function AlternativePage({ params }: { params: Promise<{ slug: string }> }) {
  const comparison = comparisonBySlug((await params).slug);
  if (!comparison) notFound();
  const locale = (await getLocale()) as Locale;
  const [t, tc, tl] = await Promise.all([getTranslations("Alternatives"), getTranslations(comparison.namespace), getTranslations("Landing")]);
  const reviewedDate = new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" }).format(new Date(`${comparison.reviewedAt}T12:00:00Z`));
  const title = t("heroTitle", { name: comparison.name });
  const importGuide = IMPORT_GUIDES.find(guide => guide.id === comparison.importGuide) ?? null;
  const links = await relatedLinks(locale, comparisonRelatedPages(comparison));

  return (
    <>
      <PageStructuredData routeKey={comparison.routeKey} breadcrumbName={title} compared={{ name: comparison.name, url: comparison.siteUrl }} />

      <div className={cn(TEXT, "pt-10 pb-12 md:pt-24 md:pb-20 lg:grid lg:grid-cols-[minmax(0,1fr)_400px] lg:items-end")}>
        <PageHeader title={title} description={tc("heroSubtitle")} />
        <TrackedCta
          location="comparison"
          href={signupHref()}
          className="mt-6 flex h-[52px] items-center justify-center rounded-full bg-foreground px-6 text-base font-medium whitespace-nowrap text-background transition-colors hover:bg-foreground/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring md:h-[58px] md:w-fit lg:mt-0"
        >
          {tl("heroCtaPrimary")}
        </TrackedCta>
      </div>

      <section id="comparison" className={cn(TEXT, "scroll-mt-20")}>
        {/* The rows are grids, so the table roles are spelled out: `display` would drop them. */}
        <table role="table" className="block w-full text-left">
          <caption className="sr-only">{t("compareTitle")}</caption>
          <thead role="rowgroup" className="block max-md:sr-only">
            <tr role="row" className={ROW}>
              <td role="cell" />
              {[MINDDY, comparison].map(({ slug, name }, index) => (
                <th key={slug} role="columnheader" scope="col"
                  className={cn("flex h-24 items-center gap-3 px-8 text-2xl font-medium tracking-[-0.03em]", index === 0 && cn("rounded-t-[32px] text-foreground", BAND_TONES.lavender))}>
                  <ToolLogo slug={slug} name={name} className={index === 0 ? "w-7" : "size-6"} />
                  {name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody role="rowgroup" className="block max-md:border-b max-md:border-border">
            {COMPARISON_ROWS.map(row => (
              <tr key={row} role="row" className={cn("group block border-t border-border py-5 md:border-0 md:py-0", ROW)}>
                <th role="rowheader" scope="row" className="block pb-3 text-[15px] font-medium text-muted-foreground md:border-t md:border-border md:py-7 md:pr-6 md:text-[17px]">{t(`row_${row}`)}</th>
                <td role="cell" className={cn(CELL, "md:bg-[#ded5f2] md:px-8 md:group-last:rounded-b-[32px] md:dark:bg-[#2e2638]")}>
                  <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-full text-foreground md:hidden", BAND_TONES.lavender)}>
                    <ToolLogo slug="minddy" name="minddy" className="w-[18px]" />
                  </span>
                  <span className="min-w-0 text-foreground md:block md:border-t md:border-[#433352]/12 md:py-7 md:dark:border-[#e8dff2]/12">{t(`minddy_${row}`)}</span>
                </td>
                <td role="cell" className={cn(CELL, "mt-1.5 max-md:text-muted-foreground md:mt-0 md:border-t md:border-border md:py-7 md:pl-8")}>
                  <span className="flex size-8 shrink-0 items-center justify-center text-foreground md:hidden">
                    <ToolLogo slug={comparison.slug} name={comparison.name} className="size-[18px]" />
                  </span>
                  <span className="min-w-0">{tc(`them_${row}`)}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <SourcesDetails note={t("checkedNote", { date: reviewedDate })}>
          <div className="grid gap-8 md:grid-cols-[minmax(0,330fr)_minmax(0,455fr)_minmax(0,455fr)] md:gap-0">
            <p className="text-pretty text-muted-foreground md:pr-10">{t("billingNote")}</p>
            <div className="md:px-8">
              <h3 className="font-medium">minddy</h3>
              <ul className="mt-2">
                {comparisonGuides(locale).map(guide => <li key={guide.id}><SourceLink href={guide.path}>{guide.title}</SourceLink></li>)}
                <li><SourceLink href={localizedHref("/pricing", locale)}>{t("seePricing")}</SourceLink></li>
                <li><SourceLink href={localizedHref("/mcp", locale)}>{t("seeMcp")}</SourceLink></li>
              </ul>
            </div>
            <div className="md:pl-8">
              <h3 className="font-medium">{comparison.name}</h3>
              <ul className="mt-2">
                {COMPARISON_ROWS.map(row => comparison.sources[row] && <li key={row}><SourceLink href={comparison.sources[row]}>{t(`row_${row}`)}</SourceLink></li>)}
                <li><SourceLink href={comparison.docsUrl}>{t("checkedDocsLink", { name: comparison.name })}</SourceLink></li>
                <li><SourceLink href={comparison.pricingUrl}>{t("checkedLink", { name: comparison.name })}</SourceLink></li>
              </ul>
            </div>
          </div>
        </SourcesDetails>
      </section>

      <section aria-labelledby="choose-title" className="pt-16 lg:pt-32">
        <h2 id="choose-title" className={SECTION_TITLE}>{t("verdictTitle")}</h2>
        <div className={cn(WIDE, "mt-7 grid gap-3 lg:mt-10 lg:grid-cols-2 lg:gap-6")}>
          {[
            { ...MINDDY, title: t("pickMinddy"), points: comparison.pickMinddy.map(reason => t(`pickMinddy_${reason}`)), tone: "bg-[#ded5f2] dark:bg-[#2e2638]", line: "divide-[#433352]/12 border-[#433352]/12 dark:divide-[#e8dff2]/12 dark:border-[#e8dff2]/12" },
            { slug: comparison.slug, name: comparison.name, title: t("pickThem", { name: comparison.name }), points: COMPARISON_POINTS.map(index => tc(`betterThem_${index}`)), tone: "bg-[#f4f5fa] dark:bg-[#1c1c1e]", line: "divide-border border-border" },
          ].map(choice => (
            <article key={choice.slug} className={cn("rounded-[28px] px-6 pt-8 pb-6 text-foreground lg:rounded-[36px] lg:px-[60px] lg:pt-14 lg:pb-14", choice.tone)}>
              <h3 className="flex items-center gap-3 text-2xl leading-tight font-medium tracking-[-0.035em] lg:gap-4 lg:text-[32px]">
                <ToolLogo slug={choice.slug} name={choice.name} className={choice.slug === "minddy" ? "w-7 lg:w-[34px]" : "size-6 lg:size-7"} />
                {choice.title}
              </h3>
              <ul className={cn("mt-6 divide-y border-t lg:mt-9", choice.line)}>
                {choice.points.map(point => (
                  <li key={point} className="flex gap-3.5 py-4 text-[17px] leading-normal font-medium text-pretty lg:py-[26px] lg:text-lg">
                    <HugeiconsIcon icon={Tick02Icon} className="mt-0.5 size-5 shrink-0" aria-hidden />
                    {point}
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </section>

      {importGuide && <ImportSection guide={importGuide} className="pt-3 lg:pt-6" />}

      <OtherComparisons links={links}>
        <ul className="flex flex-wrap gap-2 lg:gap-2.5">
          {COMPARISONS.filter(item => item.slug !== comparison.slug).map(item => (
            <li key={item.slug}>
              <Link href={localizedHref(`/alternatives/${item.slug}`, locale)}
                className="inline-flex h-12 items-center rounded-full bg-secondary px-5 text-base font-medium transition-colors hover:bg-secondary/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
                {item.name}
              </Link>
            </li>
          ))}
        </ul>
      </OtherComparisons>

      <SectionCta />
    </>
  );
}
