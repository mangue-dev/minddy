import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowRight01Icon, CodeSimpleIcon as Code2, File02Icon, ImportIcon as Import, LinkSquare01Icon, MessageMultiple01Icon, Mic01Icon, Target01Icon, CheckIcon } from "@hugeicons/core-free-icons";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { publicPageMetadata } from "@/lib/seo";
import type { Locale } from "@/i18n/config";
import { COMPARISONS, COMPARISON_FEATURES, COMPARISON_POINTS, COMPARISON_ROWS, comparisonBySlug } from "@/lib/comparisons";
import { localizedHref } from "@/lib/locale-href";
import { CARD_TONES } from "@/components/marketing/card-tones";
import { SectionHeading } from "@/components/marketing/section-heading";
import type { ReactNode } from "react";
import { FigureScope } from "@/components/marketing/figure-scope";
import { PointGrid } from "@/components/marketing/feature-chapter";
import { AgentTerminal } from "@/components/marketing/figures/agent-figures";
import { DictationPill, FeedbackRows, MentionBento, NumoComposer, RoutineExcerpt } from "@/components/marketing/figures/card-figures";
import { MCP_ICON, ROUTINE_ICON } from "@/components/feature-icons";
import { NumoFace } from "@/components/numo-face";
import { PlatformDownloadLink } from "@/components/marketing/platform-download-link";
import { Github } from "@/components/git/provider-icons";
import { AppIcon } from "@/components/icon";
import { MINDDY_REPOSITORY_URL } from "@/lib/brand-constants";
import { comparisonGuides } from "@/lib/server/comparison-guides";
import { PageStructuredData } from "@/components/marketing/structured-data";
import { CopyButton } from "@/components/marketing/copy-button";
import { COMMAND_MENU_SHORTCUT_TEXT, IMPORT_GUIDES, type ImportGuide } from "@/lib/import-guides";

/** The features shown with the landing's illustrations; the others are told in text. */
const ILLUSTRATED = [
  { key: "agents", icon: MCP_ICON, figure: <AgentTerminal /> },
  { key: "numo", icon: NumoFace, figure: <NumoComposer /> },
  { key: "capture", icon: Mic01Icon, figure: <DictationPill /> },
  { key: "pages", icon: File02Icon, figure: <MentionBento /> },
  { key: "routines", icon: ROUTINE_ICON, figure: <RoutineExcerpt /> },
  { key: "feedback", icon: MessageMultiple01Icon, figure: <FeedbackRows /> },
] as const satisfies readonly { key: (typeof COMPARISON_FEATURES)[number]; icon: AppIcon; figure: ReactNode }[];

const TEXT_FEATURES = [
  { key: "planning", icon: Target01Icon, tone: CARD_TONES.sage },
  { key: "openSource", icon: Code2, tone: CARD_TONES.lavender },
] as const satisfies readonly { key: (typeof COMPARISON_FEATURES)[number]; icon: AppIcon; tone: string }[];

export function generateStaticParams() {
  return COMPARISONS.map(comparison => ({ slug: comparison.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const comparison = comparisonBySlug((await params).slug);
  if (!comparison) return {};
  return publicPageMetadata({ routeKey: comparison.routeKey, locale: (await getLocale()) as Locale });
}

/** One sourced comparison layout serves every competitor and locale. */
export default async function AlternativePage({ params }: { params: Promise<{ slug: string }> }) {
  const comparison = comparisonBySlug((await params).slug);
  if (!comparison) notFound();
  const locale = (await getLocale()) as Locale;
  const [t, tc] = await Promise.all([getTranslations("Alternatives"), getTranslations(comparison.namespace)]);
  const reviewedDate = new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" }).format(new Date(`${comparison.reviewedAt}T12:00:00Z`));
  const downloadHref = localizedHref("/download", locale);
  const guides = comparisonGuides(locale);
  const importGuide = IMPORT_GUIDES.find(guide => guide.id === comparison.importGuide) ?? null;

  return (
    <>
      <PageStructuredData routeKey={comparison.routeKey} breadcrumbName={tc("heroTitle")} compared={{ name: comparison.name, url: comparison.siteUrl }} />
      <section className="px-4 pt-24 pb-12 sm:px-6 sm:pt-32 sm:pb-16">
        <div className="mx-auto max-w-6xl">
          <nav aria-label={t("compareNavLabel")} className="mb-8 flex flex-wrap gap-2">
            {COMPARISONS.map(item => (
              <Link key={item.slug} href={localizedHref(`/alternatives/${item.slug}`, locale)} aria-current={item.slug === comparison.slug ? "page" : undefined}
                className={cn("inline-flex min-h-11 items-center rounded-full px-4 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring", item.slug === comparison.slug ? "bg-[#f3f5ef] font-medium dark:bg-[#202821]" : "text-muted-foreground hover:bg-muted/50 hover:text-foreground")}>
                {item.name}
              </Link>
            ))}
          </nav>
          <h1 className="max-w-5xl text-[clamp(2.5rem,5.8vw,5rem)] leading-[1.06] font-medium tracking-[-0.055em] text-balance">{tc("heroTitle")}</h1>
          <p className="mt-7 max-w-2xl text-base leading-relaxed text-pretty text-muted-foreground sm:text-lg">{tc("heroSubtitle")}</p>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Button asChild size="lg" className="rounded-full">
              <PlatformDownloadLink href={downloadHref} location="comparison" />
            </Button>
            <a href="#comparison" className="inline-flex min-h-11 items-center gap-2 rounded-full px-3 text-sm font-medium transition-colors hover:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring">
              {t("compareTitle")}<HugeiconsIcon icon={ArrowRight01Icon} className="size-4" aria-hidden />
            </a>
          </div>
        </div>
      </section>

      <section className="px-4 pb-16 sm:px-6 sm:pb-20">
        <div className="mx-auto grid max-w-6xl gap-4 md:grid-cols-2">
          {[
            { title: t("betterThemTitle", { name: comparison.name }), body: tc("verdictThem"), tone: CARD_TONES.sky },
            { title: t("betterUsTitle"), body: tc("verdictUs"), tone: CARD_TONES.sage },
          ].map(point => (
            <article key={point.title} className={cn("rounded-2xl p-6 sm:p-8", point.tone)}>
              <h2 className="text-2xl leading-tight font-medium tracking-tight">{point.title}</h2>
              <p className="mt-4 text-sm leading-relaxed opacity-80">{point.body}</p>
            </article>
          ))}

        </div>
      </section>

      <section id="comparison" className="scroll-mt-24 px-4 py-12 sm:px-6 sm:py-16">
        <div className="mx-auto max-w-6xl">
          <SectionHeading title={t("compareTitle")} description={t("compareSubtitle")} />
          <div role="region" aria-label={tc("heroTitle")} tabIndex={0} className="overflow-x-auto rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4">
            <table aria-describedby="comparison-sources" className="w-full min-w-[720px] table-fixed border-separate border-spacing-0 text-sm">
              <caption className="sr-only">{tc("heroTitle")}</caption>
              <thead>
                <tr>
                  <th scope="col" className="sticky left-0 z-10 w-[24%] bg-[#f7f7f4] px-5 py-6 text-left text-base font-medium dark:bg-[#222321]">{t("group_compare")}</th>
                  <th scope="col" className={cn("px-5 py-6 text-left text-xl font-medium tracking-tight", CARD_TONES.sage)}>{t("columnUs")}</th>
                  <th scope="col" className={cn("px-5 py-6 text-left text-xl font-medium tracking-tight", CARD_TONES.sky)}>{comparison.name}</th>
                </tr>
              </thead>
              <tbody>
                {COMPARISON_ROWS.map(row => (
                  <tr key={row}>
                    <th scope="row" className="sticky left-0 z-10 border-t border-black/5 bg-[#f7f7f4] px-5 py-5 text-left font-medium dark:border-white/5 dark:bg-[#222321]">{t(`row_${row}`)}</th>
                    <td className={cn("border-t border-black/5 px-5 py-5 leading-relaxed dark:border-white/5", CARD_TONES.sage)}>{t(`minddy_${row}`)}</td>
                    <td className={cn("border-t border-black/5 px-5 py-5 leading-relaxed dark:border-white/5", CARD_TONES.sky)}>
                      {tc(`them_${row}`)}{" "}
                      {comparison.sources[row] && <a href={comparison.sources[row]} target="_blank" rel="noopener noreferrer" aria-label={t("sourceFor", { name: comparison.name, feature: t(`row_${row}`) })} className="inline-flex size-6 translate-y-1 items-center justify-center rounded-full opacity-65 transition-opacity hover:opacity-100 focus-visible:outline-2 focus-visible:outline-current"><HugeiconsIcon icon={LinkSquare01Icon} className="size-3.5" aria-hidden /></a>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-5 max-w-3xl text-sm leading-relaxed text-muted-foreground">{t("billingNote")} <Link href={localizedHref("/pricing", locale)} className="font-medium text-foreground underline underline-offset-4">{t("seePricing")}</Link></p>
          <div id="comparison-sources" className="mt-4 text-xs leading-relaxed text-muted-foreground">
            <p>{t("checkedNote", { date: reviewedDate })}</p>
            <div className="mt-1 flex flex-wrap gap-x-5 gap-y-1">
              {[[comparison.docsUrl, t("checkedDocsLink", { name: comparison.name })], [comparison.pricingUrl, t("checkedLink", { name: comparison.name })]].map(([href, label]) => (
                <a key={href} href={href} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-sm underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">{label}<HugeiconsIcon icon={LinkSquare01Icon} className="size-3.5" aria-hidden /></a>
              ))}
            </div>
          </div>
        </div>
      </section>

      {importGuide && <ImportSection guide={importGuide} downloadHref={downloadHref} />}

      <section id="product" className="bg-[#f4f6f9] px-4 py-16 sm:px-6 sm:py-20 dark:bg-[#12171d]">
        <div className="mx-auto max-w-6xl">
          <SectionHeading title={t("productTitle")} description={t("productSubtitle")} />
          <FigureScope>
            <PointGrid
              className="mt-0"
              tone={["lavender", "butter", "peach", "sky", "sage", "sky"]}
              points={ILLUSTRATED.map(feature => ({
                icon: feature.icon,
                title: t(`feature_${feature.key}_title`),
                body: t(`feature_${feature.key}_body`),
                shot: { node: feature.figure },
              }))}
            />
          </FigureScope>
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
            {TEXT_FEATURES.map(feature => (
              <article key={feature.key} className={cn("flex min-w-0 flex-col rounded-2xl p-6 sm:p-8", feature.tone)}>
                <AppIcon icon={feature.icon} className="mb-5 size-6" strokeWidth={1.5} aria-hidden />
                <h3 className="text-2xl leading-tight font-medium tracking-tight">{t(`feature_${feature.key}_title`)}</h3>
                <p className="mt-3 text-sm leading-relaxed opacity-80">{t(`feature_${feature.key}_body`)}</p>
                {feature.key === "openSource" && <a href={MINDDY_REPOSITORY_URL} target="_blank" rel="noopener noreferrer" className="mt-auto inline-flex min-h-11 w-fit items-center gap-2 rounded-sm pt-5 text-sm font-medium hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current"><Github className="size-4" aria-hidden />{t("viewSource")}<HugeiconsIcon icon={LinkSquare01Icon} className="size-3.5" aria-hidden /></a>}
              </article>
            ))}
          </div>
          <p className="mt-5 max-w-3xl text-sm leading-relaxed text-muted-foreground">{t("aiNote")}</p>
          {guides.length > 0 && (
            <nav aria-labelledby="comparison-guides" className="mt-4 text-sm leading-relaxed text-muted-foreground">
              <p id="comparison-guides">{t("guidesLabel")}</p>
              <ul className="mt-1 flex flex-wrap gap-x-5">
                {guides.map(guide => (
                  <li key={guide.id}>
                    <Link href={guide.path} className="inline-flex min-h-11 items-center rounded-sm font-medium text-foreground underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">{guide.title}</Link>
                  </li>
                ))}
              </ul>
            </nav>
          )}
        </div>
      </section>

      <section className="px-4 py-16 sm:px-6 sm:py-20">
        <div className="mx-auto max-w-6xl">
          <SectionHeading title={t("verdictTitle")} description={t("verdictSubtitle")} />
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {[
              { title: t("betterThemTitle", { name: comparison.name }), prefix: "betterThem" as const, tone: CARD_TONES.sky },
              { title: t("betterUsTitle"), prefix: "betterUs" as const, tone: CARD_TONES.sage },
            ].map(point => (
              <article key={point.prefix} className={cn("rounded-2xl p-6 sm:p-8", point.tone)}>
                <h3 className="text-2xl font-medium tracking-tight">{point.title}</h3>
                <ul className="mt-6 space-y-5">
                  {COMPARISON_POINTS.map(index => <li key={index} className="flex gap-3 text-sm leading-relaxed"><HugeiconsIcon icon={CheckIcon} className="mt-0.5 size-4 shrink-0" aria-hidden />{tc(`${point.prefix}_${index}`)}</li>)}
                </ul>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="px-4 pt-4 pb-20 sm:px-6 sm:pb-28">
        <div className={cn("mx-auto max-w-6xl rounded-2xl p-6 sm:p-10", CARD_TONES.peach)}>
          <AppIcon icon={Import} className="mb-5 size-6" strokeWidth={1.5} aria-hidden />
          <h2 className="max-w-3xl text-3xl leading-tight font-medium tracking-[-0.035em] sm:text-4xl">{t("migrationTitle")}</h2>
          <p className="mt-4 max-w-2xl text-base leading-relaxed opacity-80">{importGuide ? t("migrationNext") : t("migrationBody", { name: comparison.name })}</p>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Button asChild size="lg" className="rounded-full"><PlatformDownloadLink href={downloadHref} location="comparison" /></Button>
            <Link href={localizedHref("/mcp", locale)} className="inline-flex min-h-11 items-center gap-2 rounded-full px-3 text-sm font-medium hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current">{t("seeMcp")}<HugeiconsIcon icon={ArrowRight01Icon} className="size-4" aria-hidden /></Link>
          </div>
        </div>
      </section>
    </>
  );
}

/**
 * The export steps of the competitor's own tool, next to the comparison
 * (MIN-1136). The first two steps are the onboarding import guide's, so the
 * page and the project wizard describe the same export; the last one replaces
 * the wizard's "drop the file below" with where the file goes in minddy.
 */
async function ImportSection({ guide, downloadHref }: { guide: ImportGuide; downloadHref: string }) {
  const [t, to, tCommon] = await Promise.all([
    getTranslations("Alternatives"),
    getTranslations("Onboarding"),
    getTranslations("Common"),
  ]);
  const shortcut = COMMAND_MENU_SHORTCUT_TEXT;
  return (
    <section id="import" className="scroll-mt-24 px-4 pb-16 sm:px-6 sm:pb-20">
      <div className={cn("mx-auto grid max-w-6xl gap-8 rounded-2xl p-6 sm:p-10 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]", CARD_TONES.peach)}>
        <div className="flex min-w-0 flex-col items-start">
          <h2 className="text-3xl leading-tight font-medium tracking-[-0.035em] text-balance sm:text-4xl">{t("importTitle", { name: guide.label })}</h2>
          <p className="mt-4 max-w-xl text-base leading-relaxed opacity-80">{t("importBody")}</p>
          <Button asChild size="lg" className="mt-7 rounded-full"><PlatformDownloadLink href={downloadHref} location="comparison" /></Button>
        </div>
        <div className="flex min-w-0 flex-col gap-5">
          <ol className="ml-5 flex list-decimal flex-col gap-3 text-sm leading-relaxed marker:opacity-60">
            <li>{to(`importGuide_${guide.id}_1`, { shortcut })}</li>
            <li>{to(`importGuide_${guide.id}_2`, { shortcut })}</li>
            <li>{t("importStepFile", { guide: guide.id })}</li>
          </ol>
          {guide.command && (
            <div className="flex min-w-0 flex-col items-start gap-3">
              <pre tabIndex={0} role="region" aria-label={t("importCommandLabel", { name: guide.label })}
                className="w-full min-w-0 overflow-x-auto overscroll-x-contain rounded-xl bg-background/50 p-4 font-mono text-xs leading-relaxed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
                <code>{guide.command}</code>
              </pre>
              <CopyButton text={guide.command} label={to("importCopyCommand")} copiedLabel={tCommon("copied")} failedLabel={tCommon("copyFailed")}
                className="min-h-11 rounded-full border-current/15 bg-background/65 px-4 text-current hover:bg-background/90 hover:text-current" />
            </div>
          )}
          {guide.docUrl && (
            <a href={guide.docUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 w-fit items-center gap-2 rounded-sm text-sm underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current">
              {to("importGuideDoc", { name: guide.label })}<HugeiconsIcon icon={LinkSquare01Icon} className="size-3.5" aria-hidden />
            </a>
          )}
        </div>
      </div>
    </section>
  );
}
