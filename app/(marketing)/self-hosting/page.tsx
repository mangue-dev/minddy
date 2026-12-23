import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { Github } from "@/components/git/provider-icons";
import { BandCard } from "@/components/marketing/band-card";
import { FaqAccordion } from "@/components/marketing/faq-accordion";
import { FaqAskBox } from "@/components/marketing/faq-ask-box";
import { SELF_HOSTING_FAQ_KEYS } from "@/components/marketing/faq-keys";
import { FigureCard, FigureCards } from "@/components/marketing/figure-card";
import { AssistantSheet } from "@/components/marketing/figures/mcp";
import { DataTransfer, InstancePage, LocalInstall, ProviderSettings, ServerInstall } from "@/components/marketing/figures/self-hosting";
import { QUIET_PILL, SECTION_TITLE, TEXT, WIDE } from "@/components/marketing/landing-layout";
import { PageHeader } from "@/components/marketing/page-header";
import { RelatedLinks } from "@/components/marketing/related-links";
import { PageStructuredData } from "@/components/marketing/structured-data";
import type { Locale } from "@/i18n/config";
import { documentationPath } from "@/lib/documentation-core.mjs";
import { localizedHref } from "@/lib/locale-href";
import { SELF_HOSTING_RELATED } from "@/lib/related-pages";
import { publicPageMetadata } from "@/lib/seo";
import { MINDDY_REPOSITORY_URL } from "@/lib/site";
import { cn } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  return publicPageMetadata({ routeKey: "selfHosting", locale: (await getLocale()) as Locale });
}

const INSTALLS = [
  { route: "local", tone: "sky", figure: <LocalInstall /> },
  { route: "team", tone: "lavender", figure: <ServerInstall /> },
] as const;
const INCLUDED = [
  { key: "instance", tone: "sky", figure: <InstancePage /> },
  { key: "ai", tone: "butter", figure: <ProviderSettings /> },
  { key: "mcp", tone: "sage", figure: <AssistantSheet agent="cursor" /> },
] as const;
const OPERATIONS = ["backup", "update", "diagnose"] as const;

export default async function SelfHostingPage() {
  const [locale, t, tl] = await Promise.all([
    getLocale() as Promise<Locale>,
    getTranslations("SelfHosting"),
    getTranslations("Landing"),
  ]);
  const installHref = localizedHref("/self-hosting/install", locale);
  const cta = { local: t("routeCtaLocal"), team: t("routeCtaTeam") };

  return (
    <>
      <PageStructuredData routeKey="selfHosting" breadcrumbName={tl("navMenu_selfHosting_title")} />
      <section className={cn(TEXT, "grid gap-8 pt-28 lg:grid-cols-3 lg:items-end lg:gap-6 lg:pt-40")}>
        <PageHeader className="lg:col-span-2" title={t("heroTitle")} description={t("heroSubtitle")} />
        <a href={MINDDY_REPOSITORY_URL} target="_blank" rel="noopener noreferrer" className={cn(QUIET_PILL, "justify-self-start")}>
          <Github className="size-4.5" aria-hidden />
          {t("repositoryCta")}
        </a>
      </section>

      <section className={cn(WIDE, "grid gap-4 pt-14 lg:grid-cols-2 lg:gap-6 lg:pt-20")}>
        {INSTALLS.map(({ route, tone, figure }) => (
          <BandCard
            key={route}
            id={route}
            tone={tone}
            title={t(`${route}Title`)}
            body={t(`${route}Body`)}
            className="h-full"
            textClassName="lg:max-w-[540px]"
            figureClassName="mx-5 mt-9 h-[350px] overflow-hidden lg:mx-13 lg:mt-11 lg:h-[380px]"
            size="lg"
            action={
              <a
                href={`${installHref}?route=${route}`}
                className="inline-flex h-12 items-center rounded-full bg-foreground px-6 text-base font-medium text-background transition-opacity hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
              >
                {cta[route]}
              </a>
            }
          >
            {figure}
          </BandCard>
        ))}
      </section>

      <section aria-labelledby="included" className="pt-24 lg:pt-44">
        <h2 id="included" className={SECTION_TITLE}><span className="block max-w-[9em]">{t("includedTitle")}</span></h2>
        <FigureCards className={cn(TEXT, "mt-9 lg:mt-12")}>
          {INCLUDED.map(({ key, tone, figure }) => (
            <FigureCard key={key} tone={tone} title={t(`included_${key}_title`)} body={t(`included_${key}_body`)} figure={figure} />
          ))}
        </FigureCards>
      </section>

      <section aria-labelledby="operations" className={cn(TEXT, "pt-20 lg:pt-32")}>
        <div className="border-t border-border pt-9">
          <div className="flex flex-col items-start justify-between gap-5 sm:flex-row sm:items-center">
            <h2 id="operations" className="text-[32px] leading-tight font-medium tracking-[-0.045em] lg:text-[44px]">{t("operationsTitle")}</h2>
            <a href={documentationPath("back-up-the-reference-instance", locale)} className={QUIET_PILL}>{t("openOperationsGuide")}</a>
          </div>
          <ul className="mt-9 grid gap-8 md:grid-cols-3 md:gap-6">
            {OPERATIONS.map((key) => (
              <li key={key}>
                <h3 className="text-xl font-medium tracking-[-0.03em] lg:text-[22px]">{t(`operation_${key}_title`)}</h3>
                <p className="mt-1.5 max-w-[22em] text-base leading-normal text-pretty text-muted-foreground lg:text-[17px]">{t(`operation_${key}_body`)}</p>
              </li>
            ))}
          </ul>
          <RelatedLinks pages={SELF_HOSTING_RELATED} className="mt-9" />
        </div>
      </section>

      <section className={cn(WIDE, "pt-20 lg:pt-32")}>
        <BandCard
          tone="peach"
          size="xl"
          title={t("migrationTitle")}
          body={t("migrationBody")}
          className="lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,460px)] lg:gap-10 lg:pr-13"
          textClassName="lg:max-w-[560px] lg:pt-14 lg:pb-14"
          figureClassName="mx-5 mt-9 overflow-hidden lg:mx-0 lg:mt-13"
        >
          <DataTransfer className="h-[360px] rounded-t-[28px] lg:h-full lg:pb-8" />
        </BandCard>
      </section>

      <section aria-labelledby="self-hosting-faq" className={cn(TEXT, "py-24 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,720px)] lg:gap-10 lg:pt-44 lg:pb-32")}>
        <h2 id="self-hosting-faq" className="mb-9 max-w-[5.3em] text-[2.5rem] leading-[1.06] font-medium tracking-[-0.05em] lg:text-[52px]">{tl("faqTitle")}</h2>
        <FaqAccordion
          items={SELF_HOSTING_FAQ_KEYS.map((key) => ({ key, question: t(`faq_${key}_q`), answer: t(`faq_${key}_a`) }))}
          footer={<FaqAskBox section="selfHosting" />}
        />
      </section>
    </>
  );
}
