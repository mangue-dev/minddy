import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import type { Locale } from "@/i18n/config";
import { comparisonCopy, comparisonFacts, seatPrices, stayPoints } from "@/lib/comparison-copy";
import { COMPARISONS, comparisonBySlug } from "@/lib/comparisons";
import { signupHref } from "@/lib/env";
import { IMPORT_GUIDES } from "@/lib/import-guides";
import { localizedHref } from "@/lib/locale-href";
import { comparisonRelatedPages } from "@/lib/related-pages";
import { publicPageMetadata } from "@/lib/seo";
import { comparisonGuides } from "@/lib/server/comparison-guides";
import { getPlanPrices } from "@/lib/server/plan-prices";
import { relatedLinks } from "@/lib/server/related-links";
import { cn } from "@/lib/utils";
import { BAND_TONES } from "@/components/marketing/card-tones";
import { ComparisonFigure } from "@/components/marketing/comparison-figure";
import { FigureScope } from "@/components/marketing/figure-scope";
import { ImportSection } from "@/components/marketing/import-section";
import { TEXT, WIDE } from "@/components/marketing/landing-layout";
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

/** A section's title in the page's text, smaller than the landing's. */
const HEADING = "text-[32px] leading-[1.08] font-medium tracking-[-0.045em] text-balance lg:text-[44px]";
/** The title on the left, its text on the right. */
const SPLIT = "grid gap-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-16";

/**
 * A comparison reads like a short guide: what separates the two products, the
 * arguments that hold for this one (`reasons`), a sourced table of the rows its
 * reader decides on, and when the other product is the better choice. The
 * catalog entry chooses the arguments, pictures and rows, so two pages share
 * their frame and not their content.
 */
export default async function AlternativePage({ params }: { params: Promise<{ slug: string }> }) {
  const comparison = comparisonBySlug((await params).slug);
  if (!comparison) notFound();
  const locale = (await getLocale()) as Locale;
  const [t, tc, tl, prices] = await Promise.all([
    getTranslations("Alternatives"),
    getTranslations(comparison.namespace).then(comparisonCopy),
    getTranslations("Landing"),
    getPlanPrices(),
  ]);
  const facts = comparisonFacts(prices, locale);
  const reviewedDate = new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" }).format(new Date(`${comparison.reviewedAt}T12:00:00Z`));
  const title = tc("heroTitle");
  const importGuide = IMPORT_GUIDES.find(guide => guide.id === comparison.importGuide) ?? null;
  const links = await relatedLinks(locale, comparisonRelatedPages(comparison));

  return (
    <>
      <PageStructuredData routeKey={comparison.routeKey} breadcrumbName={title} compared={{ name: comparison.name, url: comparison.siteUrl }} />

      <div className={cn(TEXT, "pt-10 pb-12 md:pt-24 md:pb-20 lg:grid lg:grid-cols-[minmax(0,1fr)_400px] lg:items-end")}>
        <PageHeader title={title} description={tc("heroSubtitle", facts)} />
        <TrackedCta
          location="comparison"
          href={signupHref()}
          className="mt-6 flex h-[52px] items-center justify-center rounded-full bg-foreground px-6 text-base font-medium whitespace-nowrap text-background transition-colors hover:bg-foreground/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring md:h-[58px] md:w-fit lg:mt-0"
        >
          {tl("heroCtaPrimary")}
        </TrackedCta>
      </div>

      <FigureScope>
        <div className={WIDE}><ComparisonFigure kind={comparison.figure} /></div>
        <div className="flex flex-col gap-16 pt-16 lg:gap-28 lg:pt-28">
          {comparison.reasons.map(reason => (
            <section key={reason} aria-labelledby={`reason-${reason}`}>
              <div className={cn(TEXT, SPLIT)}>
                <h2 id={`reason-${reason}`} className={HEADING}>{tc(`reason_${reason}_title`)}</h2>
                <p className="max-w-2xl text-lg leading-relaxed text-pretty text-muted-foreground lg:pt-1.5 lg:text-xl lg:leading-relaxed">{tc(`reason_${reason}_body`, facts)}</p>
              </div>
              {comparison.reasonFigures?.[reason] && (
                <div className={cn(WIDE, "pt-9 lg:pt-14")}><ComparisonFigure kind={comparison.reasonFigures[reason]} /></div>
              )}
            </section>
          ))}
        </div>
      </FigureScope>

      {comparison.seats && (
        <section aria-labelledby="seats-title" className={cn(TEXT, SPLIT, "pt-16 lg:pt-28")}>
          <div>
            <h2 id="seats-title" className={HEADING}>{t("seatsTitle")}</h2>
            <p className="mt-4 max-w-md text-base leading-relaxed text-pretty text-muted-foreground lg:mt-6">{t("seatsNote", { name: comparison.name, plan: comparison.seats.plan })}</p>
          </div>
          <table className="w-full text-left text-base font-medium tabular-nums lg:text-lg">
            <thead>
              <tr className="text-muted-foreground">
                <td className="pb-4" />
                <th scope="col" className="pb-4 pl-4 text-right font-medium">minddy Cloud</th>
                <th scope="col" className="pb-4 pl-4 text-right font-medium">{comparison.name}</th>
              </tr>
            </thead>
            <tbody>
              {seatPrices(comparison.seats, prices, locale).map(line => (
                <tr key={line.people} className="border-t border-border">
                  <th scope="row" className="py-5 font-medium">{t("seatsPeople", { count: line.people })}</th>
                  <td className="py-5 pl-4 text-right">{line.minddy}</td>
                  <td className="py-5 pl-4 text-right text-muted-foreground">{line.them}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      <section id="comparison" aria-labelledby="comparison-title" className={cn(TEXT, "scroll-mt-20 pt-16 lg:pt-32")}>
        <h2 id="comparison-title" className={cn(HEADING, "mb-8 lg:mb-10")}>{t("compareTitle", { name: comparison.name })}</h2>
        {/* The rows are grids, so the table roles are spelled out: `display` would drop them. */}
        <table role="table" className="block w-full text-left">
          <caption className="sr-only">{t("compareTitle", { name: comparison.name })}</caption>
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
            {comparison.rows.map(row => (
              <tr key={row} role="row" className={cn("group block border-t border-border py-5 md:border-0 md:py-0", ROW)}>
                <th role="rowheader" scope="row" className="block pb-3 text-[15px] font-medium text-muted-foreground md:border-t md:border-border md:py-7 md:pr-6 md:text-[17px]">{t(`row_${row}`)}</th>
                <td role="cell" className={cn(CELL, "md:bg-[#ded5f2] md:px-8 md:group-last:rounded-b-[32px] md:dark:bg-[#2e2638]")}>
                  <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-full text-foreground md:hidden", BAND_TONES.lavender)}>
                    <ToolLogo slug="minddy" name="minddy" className="w-[18px]" />
                  </span>
                  <span className="min-w-0 text-foreground md:block md:border-t md:border-[#433352]/12 md:py-7 md:dark:border-[#e8dff2]/12">{t(`minddy_${row}`, facts)}</span>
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
                {comparison.rows.map(row => comparison.sources[row] && <li key={row}><SourceLink href={comparison.sources[row]}>{t(`row_${row}`)}</SourceLink></li>)}
                <li><SourceLink href={comparison.docsUrl}>{t("checkedDocsLink", { name: comparison.name })}</SourceLink></li>
                <li><SourceLink href={comparison.pricingUrl}>{t("checkedLink", { name: comparison.name })}</SourceLink></li>
              </ul>
            </div>
          </div>
        </SourcesDetails>
      </section>

      <section aria-labelledby="stay-title" className={cn(TEXT, SPLIT, "pt-16 pb-16 lg:pt-32 lg:pb-28")}>
        <h2 id="stay-title" className={HEADING}>{tc("stayTitle")}</h2>
        <ul className="max-w-2xl divide-y divide-border text-lg leading-relaxed text-pretty lg:text-xl lg:leading-relaxed">
          {stayPoints(comparison).map(point => <li key={point} className="py-5 first:pt-0 last:pb-0">{tc(`stay_${point}`)}</li>)}
        </ul>
      </section>

      {importGuide && <ImportSection guide={importGuide} />}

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
