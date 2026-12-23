import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowRight01Icon } from "@hugeicons/core-free-icons";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import type { Locale } from "@/i18n/config";
import { signupHref } from "@/lib/env";
import { IMPORT_GUIDES } from "@/lib/import-guides";
import { localizedHref } from "@/lib/locale-href";
import { publicPageMetadata } from "@/lib/seo";
import { relatedLinks } from "@/lib/server/related-links";
import { SITE_URL } from "@/lib/site";
import { TOOL_LISTS, listFacts, listTools, toolCellKey, toolListBySlug, type Tool, type ToolColumn } from "@/lib/tool-lists";
import { cn } from "@/lib/utils";
import { ImportSection } from "@/components/marketing/import-section";
import { TEXT } from "@/components/marketing/landing-layout";
import { OtherComparisons } from "@/components/marketing/other-comparisons";
import { PageHeader } from "@/components/marketing/page-header";
import { SectionCta } from "@/components/marketing/section-cta";
import { SourceLink, SourcesDetails } from "@/components/marketing/sources-details";
import { PageStructuredData } from "@/components/marketing/structured-data";
import { ToolLogo } from "@/components/marketing/tool-logo";
import { TrackedCta } from "@/components/marketing/tracked-cta";

export function generateStaticParams() {
  return TOOL_LISTS.map((list) => ({ slug: list.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const list = toolListBySlug((await params).slug);
  if (!list) return {};
  return publicPageMetadata({ routeKey: list.routeKey, locale: (await getLocale()) as Locale });
}

/** A path of this site in the reader's locale; an external URL as is. */
function toolHref(url: string, locale: Locale): string {
  return url.startsWith("/") ? localizedHref(url, locale) : url;
}

/** The tool, its two or three columns, then the link to its comparison. */
const ROW = {
  two: "md:grid md:grid-cols-[minmax(0,600fr)_minmax(0,280fr)_minmax(0,220fr)_140px] md:items-center",
  three: "md:grid md:grid-cols-[minmax(0,440fr)_minmax(0,220fr)_minmax(0,220fr)_minmax(0,220fr)_140px] md:items-center",
};

/** One sourced list layout serves every buyer question and locale (MIN-1052). */
export default async function ToolListPage({ params }: { params: Promise<{ slug: string }> }) {
  const list = toolListBySlug((await params).slug);
  if (!list) notFound();
  const locale = (await getLocale()) as Locale;
  const [t, tl, ta, tLanding] = await Promise.all([
    getTranslations("ToolLists"),
    // Every list namespace has the same keys; one of them keeps the types shallow.
    getTranslations(list.namespace as "ListAgentTrackers"),
    getTranslations("Alternatives"),
    getTranslations("Landing"),
  ]);
  const tools = listTools(list);
  const reviewedDate = new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" }).format(new Date(`${list.reviewedAt}T12:00:00Z`));
  const cell = (tool: Tool, column: ToolColumn) => {
    const key = toolCellKey(tool, column);
    return key ? t(key as Parameters<typeof t>[0]) : tool.license;
  };
  const importGuide = IMPORT_GUIDES.find((guide) => guide.id === list.importGuide) ?? null;
  const others = await relatedLinks(locale, { lists: TOOL_LISTS.filter((other) => other.slug !== list.slug).map((other) => other.slug) });
  const row = list.columns.length > 2 ? ROW.three : ROW.two;

  return (
    <>
      <PageStructuredData
        routeKey={list.routeKey}
        breadcrumbName={tl("heroTitle")}
        listed={tools.map((tool) => ({ name: tool.name, url: tool.siteUrl.startsWith("/") ? `${SITE_URL}${toolHref(tool.siteUrl, locale)}` : tool.siteUrl }))}
      />

      <div className={cn(TEXT, "pt-10 pb-12 md:pt-24 md:pb-16 lg:grid lg:grid-cols-[minmax(0,1fr)_400px] lg:items-end")}>
        <PageHeader title={tl("heroTitle")} description={tl("heroSubtitle", { count: tools.length })} />
        <TrackedCta
          location="comparison"
          href={list.action === "mcp" ? localizedHref("/mcp", locale) : signupHref()}
          className="mt-6 flex h-[52px] items-center justify-center rounded-full bg-foreground px-6 text-base font-medium whitespace-nowrap text-background transition-colors hover:bg-foreground/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring md:h-[58px] md:w-fit lg:mt-0"
        >
          {list.action === "mcp" ? ta("seeMcp") : tLanding("heroCtaPrimary")}
        </TrackedCta>
      </div>

      <section id="tools-table" className={cn(TEXT, "scroll-mt-20")}>
        {/* The rows are grids, so the table roles are spelled out: `display` would drop them. */}
        <table role="table" className="block w-full text-left font-medium">
          <caption className="sr-only">{tl("heroTitle")}</caption>
          <thead role="rowgroup" className="block max-md:sr-only">
            <tr role="row" className={cn(row, "pb-4 text-base text-muted-foreground")}>
              <th role="columnheader" scope="col" className="font-medium">{t("columnTool")}</th>
              {list.columns.map((column) => <th key={column} role="columnheader" scope="col" className="font-medium">{t(`col_${column}`)}</th>)}
              <th role="columnheader" scope="col" className="font-medium"><span className="sr-only">{t("compare")}</span></th>
            </tr>
          </thead>
          <tbody role="rowgroup" className="block border-b border-border">
            {tools.map((tool) => (
              <tr
                key={tool.id}
                role="row"
                className={cn(
                  "relative block border-t border-border py-6 md:py-[22px]",
                  row,
                  // Our row's panel is wider than the table and covers the hairlines around it.
                  tool.ours && "z-0 border-transparent before:absolute before:-inset-x-3 before:-top-px before:-bottom-px before:-z-10 before:rounded-[28px] before:bg-[#ded5f2] md:before:-inset-x-8 xl:before:rounded-[32px] dark:before:bg-[#2e2638] [&+tr]:border-transparent",
                )}
              >
                <th role="rowheader" scope="row" className="block pr-10 font-medium md:pr-6">
                  <span className="flex flex-wrap items-center gap-x-3 text-[22px] leading-tight tracking-[-0.03em]">
                    {tool.ours && <ToolLogo slug="minddy" name="minddy" className="w-6" />}
                    {tool.name}
                    {tool.ours && <span className="text-[15px] font-medium tracking-normal text-[#5b46a8] dark:text-[#c4b5f0]">{t("ours")}</span>}
                  </span>
                  <span className={cn("mt-2 block text-base leading-snug text-pretty md:mt-1.5", tool.ours ? "text-[#433352] dark:text-[#e8dff2]" : "text-muted-foreground")}>{t(`tool_${tool.id}` as Parameters<typeof t>[0])}</span>
                </th>
                {list.columns.map((column, index) => (
                  <td key={column} role="cell" className={cn("flex justify-between gap-6 text-[15px] leading-snug md:block md:pr-6 md:text-base", index === 0 ? "mt-4 md:mt-0" : "mt-2 md:mt-0")}>
                    <span aria-hidden className={cn("shrink-0 md:hidden", tool.ours ? "text-[#433352] dark:text-[#e8dff2]" : "text-muted-foreground")}>{t(`col_${column}`)}</span>
                    <span className="max-md:text-right">{cell(tool, column)}</span>
                  </td>
                ))}
                <td role="cell" className="md:text-right">
                  {tool.comparisonSlug && (
                    <Link
                      href={localizedHref(`/alternatives/${tool.comparisonSlug}`, locale)}
                      className="max-md:absolute max-md:inset-0 max-md:flex max-md:justify-end max-md:rounded-sm max-md:pt-6 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring md:inline-flex md:h-10 md:items-center md:rounded-full md:bg-secondary md:px-4.5 md:text-[15px] md:transition-colors md:hover:bg-secondary/70"
                    >
                      <span aria-hidden className="max-md:hidden">{t("compare")}</span>
                      <span className="sr-only">{t("compareLink", { name: tool.name })}</span>
                      <HugeiconsIcon icon={ArrowRight01Icon} className="mt-1 size-5 text-muted-foreground md:hidden" aria-hidden />
                    </Link>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <SourcesDetails note={t("checkedNote", { date: reviewedDate })}>
          <p className="max-w-2xl text-pretty text-muted-foreground">{tl("criteria")}</p>
          <ul className="mt-5 divide-y divide-border border-y border-border">
            {tools.map((tool) => (
              <li key={tool.id} className="grid gap-x-6 py-2 md:grid-cols-[minmax(0,330fr)_minmax(0,910fr)] md:items-baseline">
                <span className="pt-2 font-medium md:pt-0">{tool.name}</span>
                <span className="flex flex-wrap gap-x-6">
                  {!tool.ours && <SourceLink href={tool.siteUrl}>{t("siteLink", { name: tool.name })}</SourceLink>}
                  {listFacts(list).map((column) => {
                    const source = tool.sources[column];
                    return source && <SourceLink key={column} href={toolHref(source, locale)}>{t(`col_${column}`)}</SourceLink>;
                  })}
                </span>
              </li>
            ))}
          </ul>
        </SourcesDetails>
      </section>

      {importGuide && <ImportSection guide={importGuide} className="pt-14 lg:pt-24" />}

      <OtherComparisons links={others} />

      <SectionCta />
    </>
  );
}
