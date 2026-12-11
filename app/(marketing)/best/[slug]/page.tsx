import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowRight01Icon, LinkSquare01Icon } from "@hugeicons/core-free-icons";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { publicPageMetadata } from "@/lib/seo";
import type { Locale } from "@/i18n/config";
import { TOOL_LISTS, listTools, toolCellKey, toolListBySlug, type Tool, type ToolColumn } from "@/lib/tool-lists";
import { localizedHref } from "@/lib/locale-href";
import { CARD_TONES } from "@/components/marketing/card-tones";
import { PlatformDownloadLink } from "@/components/marketing/platform-download-link";
import { PageStructuredData } from "@/components/marketing/structured-data";
import { SITE_URL } from "@/lib/site";
import { IMPORT_GUIDES } from "@/lib/import-guides";
import { ImportSection } from "@/components/marketing/import-section";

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

/** One sourced list layout serves every buyer question and locale (MIN-1052). */
export default async function ToolListPage({ params }: { params: Promise<{ slug: string }> }) {
  const list = toolListBySlug((await params).slug);
  if (!list) notFound();
  const locale = (await getLocale()) as Locale;
  const [t, tl, ta] = await Promise.all([
    getTranslations("ToolLists"),
    getTranslations(list.namespace),
    getTranslations("Alternatives"),
  ]);
  const tools = listTools(list);
  const reviewedDate = new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" }).format(new Date(`${list.reviewedAt}T12:00:00Z`));
  const cell = (tool: Tool, column: ToolColumn) => {
    const key = toolCellKey(tool, column);
    return key ? t(key as Parameters<typeof t>[0]) : tool.license;
  };
  const importGuide = IMPORT_GUIDES.find((guide) => guide.id === list.importGuide) ?? null;
  const downloadHref = localizedHref("/download", locale);
  const others = TOOL_LISTS.filter((other) => other.slug !== list.slug);
  const otherTitles = await Promise.all(others.map(async (other) => (await getTranslations(other.namespace))("heroTitle")));

  return (
    <>
      <PageStructuredData
        routeKey={list.routeKey}
        breadcrumbName={tl("heroTitle")}
        listed={tools.map((tool) => ({ name: tool.name, url: tool.siteUrl.startsWith("/") ? `${SITE_URL}${toolHref(tool.siteUrl, locale)}` : tool.siteUrl }))}
      />
      <section className="px-4 pt-24 pb-12 sm:px-6 sm:pt-32 sm:pb-16">
        <div className="mx-auto max-w-6xl">
          <h1 className="max-w-5xl text-[clamp(2.5rem,5.8vw,5rem)] leading-[1.06] font-medium tracking-[-0.055em] text-balance">{tl("heroTitle")}</h1>
          <p className="mt-7 max-w-3xl text-base leading-relaxed text-pretty text-muted-foreground sm:text-lg">{tl("heroSubtitle")}</p>
        </div>
      </section>

      <section id="tools-table" className="scroll-mt-24 px-4 pb-12 sm:px-6 sm:pb-16">
        <div className="mx-auto max-w-6xl">
          <div role="region" aria-label={tl("heroTitle")} tabIndex={0} className="overflow-x-auto rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4">
            <table aria-describedby="tools-sources" className="w-full min-w-[720px] table-fixed border-separate border-spacing-0 text-sm">
              <caption className="sr-only">{tl("heroTitle")}</caption>
              <thead>
                <tr>
                  <th scope="col" className="sticky left-0 z-10 w-[22%] bg-[#f7f7f4] px-5 py-6 text-left text-base font-medium dark:bg-[#222321]">{t("columnTool")}</th>
                  {list.columns.map((column) => (
                    <th key={column} scope="col" className={cn("px-5 py-6 text-left text-base font-medium", CARD_TONES.sky)}>{t(`col_${column}`)}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {tools.map((tool) => (
                  <tr key={tool.id}>
                    <th scope="row" className={cn("sticky left-0 z-10 border-t border-black/5 px-5 py-5 text-left font-medium dark:border-white/5", tool.ours ? CARD_TONES.sage : "bg-[#f7f7f4] dark:bg-[#222321]")}>
                      {tool.name}
                      {tool.ours && <span className="mt-1 block text-xs font-normal opacity-70">{t("ours")}</span>}
                    </th>
                    {list.columns.map((column) => {
                      const source = tool.sources[column];
                      return (
                        <td key={column} className={cn("border-t border-black/5 px-5 py-5 leading-relaxed dark:border-white/5", tool.ours ? CARD_TONES.sage : CARD_TONES.sky)}>
                          {cell(tool, column)}{" "}
                          {source && (
                            <a href={toolHref(source, locale)} target={source.startsWith("/") ? undefined : "_blank"} rel={source.startsWith("/") ? undefined : "noopener noreferrer"} aria-label={t("sourceFor", { name: tool.name, column: t(`col_${column}`) })} className="inline-flex size-6 translate-y-1 items-center justify-center rounded-full opacity-65 transition-opacity hover:opacity-100 focus-visible:outline-2 focus-visible:outline-current">
                              <HugeiconsIcon icon={LinkSquare01Icon} className="size-3.5" aria-hidden />
                            </a>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div id="tools-sources" className="mt-5 max-w-3xl space-y-1 text-xs leading-relaxed text-muted-foreground">
            <p>{tl("criteria")}</p>
            <p>{t("checkedNote", { date: reviewedDate })}</p>
          </div>
        </div>
      </section>

      <section className="bg-[#f4f6f9] px-4 py-16 sm:px-6 sm:py-20 dark:bg-[#12171d]">
        <div className="mx-auto max-w-6xl">
          <h2 className="text-3xl leading-tight font-medium tracking-[-0.035em] sm:text-4xl">{t("toolsTitle")}</h2>
          <ul className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2">
            {tools.map((tool) => (
              <li key={tool.id} className={cn("flex min-w-0 flex-col rounded-2xl p-6 sm:p-8", tool.ours ? CARD_TONES.sage : CARD_TONES.sky)}>
                <h3 className="text-2xl leading-tight font-medium tracking-tight">
                  {tool.name}
                  {tool.ours && <span className="ml-2 align-middle text-xs font-normal opacity-70">{t("ours")}</span>}
                </h3>
                <p className="mt-3 text-sm leading-relaxed opacity-80">{t(`tool_${tool.id}` as Parameters<typeof t>[0])}</p>
                <div className="mt-auto flex flex-wrap gap-x-5 pt-4 text-sm font-medium">
                  {!tool.ours && (
                    <a href={tool.siteUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-sm hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current">
                      {t("siteLink", { name: tool.name })}<HugeiconsIcon icon={LinkSquare01Icon} className="size-3.5" aria-hidden />
                    </a>
                  )}
                  {tool.comparisonSlug && (
                    <Link href={localizedHref(`/alternatives/${tool.comparisonSlug}`, locale)} className="inline-flex min-h-11 items-center gap-2 rounded-sm hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current">
                      {t("compareLink", { name: tool.name })}<HugeiconsIcon icon={ArrowRight01Icon} className="size-4" aria-hidden />
                    </Link>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* The closing section right below offers the download. */}
      {importGuide && <ImportSection guide={importGuide} className="pt-16 sm:pt-20" />}

      <section className="px-4 py-16 sm:px-6 sm:py-20">
        <div className="mx-auto flex max-w-6xl flex-col gap-10 md:flex-row md:items-start md:justify-between">
          <nav aria-labelledby="other-lists" className="text-sm">
            <h2 id="other-lists" className="font-medium">{t("otherLists")}</h2>
            <ul className="mt-2">
              {others.map((other, index) => (
                <li key={other.slug}>
                  <Link href={localizedHref(`/best/${other.slug}`, locale)} className="inline-flex min-h-11 items-center rounded-sm text-muted-foreground underline underline-offset-4 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">{otherTitles[index]}</Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="flex flex-wrap items-center gap-4">
            <Button asChild size="lg" className="rounded-full"><PlatformDownloadLink href={downloadHref} location="comparison" /></Button>
            <Link href={localizedHref("/mcp", locale)} className="inline-flex min-h-11 items-center gap-2 rounded-full px-3 text-sm font-medium hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current">{ta("seeMcp")}<HugeiconsIcon icon={ArrowRight01Icon} className="size-4" aria-hidden /></Link>
          </div>
        </div>
      </section>
    </>
  );
}
