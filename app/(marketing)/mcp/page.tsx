import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { CopyButton } from "@/components/marketing/copy-button";
import { MCP_FAQ_KEYS } from "@/components/marketing/faq-keys";
import { FigureCard, FigureCards } from "@/components/marketing/figure-card";
import { ConnectedAppsSheet, ConsentSheet } from "@/components/marketing/figures/mcp";
import { INK_COPY, QUIET_PILL, SECTION_TITLE, TEXT } from "@/components/marketing/landing-layout";
import { McpConnect } from "@/components/marketing/mcp-connect";
import { McpAbilities, McpFaq } from "@/components/marketing/mcp-sections";
import { PageHeader } from "@/components/marketing/page-header";
import { SectionCta } from "@/components/marketing/section-cta";
import { StructuredData } from "@/components/marketing/structured-data";
import type { Locale } from "@/i18n/config";
import { getMcpAgent } from "@/lib/mcp-agents";
import { MCP_CLIENT_PAGES } from "@/lib/mcp-client-pages";
import { publicPathForLocale, routeByKey } from "@/lib/public-routes";
import { publicPageMetadata } from "@/lib/seo";
import { mcpSetupSteps } from "@/lib/server/mcp-client-steps";
import { MCP_ENDPOINT, SITE_URL } from "@/lib/site";
import { cn } from "@/lib/utils";

/** Public MCP setup: every configuration artifact is in the server's HTML. */
export async function generateMetadata(): Promise<Metadata> {
  return publicPageMetadata({ routeKey: "mcp", locale: (await getLocale()) as Locale });
}

export default async function McpPage() {
  const [t, tCommon, locale] = await Promise.all([getTranslations("Mcp"), getTranslations("Common"), getLocale()]);
  const copyStates = { copiedLabel: tCommon("copied"), failedLabel: tCommon("copyFailed") };
  const tools = await Promise.all(MCP_CLIENT_PAGES.map(async (page) => {
    const client = getMcpAgent(page.agent);
    return {
      id: client.id,
      label: client.label,
      href: publicPathForLocale(routeByKey(page.routeKey), locale as Locale),
      guide: t("clientGuide", { client: client.label }),
      artifact: client.build(MCP_ENDPOINT),
      copy: t(`copy_${client.kind}`),
      steps: await mcpSetupSteps(client, page, locale as Locale),
    };
  }));

  return (
    <>
      <StructuredData variant="mcp" />
      <section className={cn(TEXT, "grid gap-8 pt-28 lg:grid-cols-3 lg:items-end lg:gap-6 lg:pt-40")}>
        <PageHeader className="lg:col-span-2" title={t("heroTitle")} description={t("heroSubtitle")} />
        <div className="min-w-0">
          <p id="mcp-endpoint" className="mb-2.5 text-base text-muted-foreground">{t("factEndpoint")}</p>
          <div className="flex h-14 items-center gap-3 rounded-full bg-control pr-1.5 pl-6">
            <code aria-labelledby="mcp-endpoint" className="min-w-0 flex-1 truncate font-sans text-base">{MCP_ENDPOINT}</code>
            <CopyButton iconOnly text={MCP_ENDPOINT} label={t("copy_url")} {...copyStates} className={cn(INK_COPY, "w-11 rounded-full px-0")} />
          </div>
        </div>
      </section>

      <section id="connect" aria-labelledby="mcp-connect" className="scroll-mt-24 pt-16 lg:px-3 lg:pt-20">
        <div className={cn(TEXT, "lg:max-w-[1360px] lg:rounded-[40px] lg:bg-[#ddebdd] lg:p-11 lg:text-[#263c2c] lg:dark:bg-[#222e25] lg:dark:text-[#dce8dc]")}>
          <h2 id="mcp-connect" className="mb-6 text-[28px] font-medium tracking-[-0.04em] lg:sr-only">{t("connectTitle")}</h2>
          <McpConnect tools={tools} copied={tCommon("copied")} copyFailed={tCommon("copyFailed")} />
          <div className="mt-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-end lg:gap-6">
            <p className="text-base text-pretty max-lg:text-muted-foreground">{t("assistantBody")}</p>
            <CopyButton
              text={t("assistantPrompt", { endpoint: MCP_ENDPOINT, guide: `${SITE_URL}/llms.txt` })}
              label={t("copyPrompt")}
              {...copyStates}
              className={cn(QUIET_PILL, "border-0 text-foreground")}
            />
          </div>
        </div>
      </section>

      <McpAbilities agent="cursor" />

      <section aria-labelledby="mcp-control" className="pt-24 lg:pt-44">
        <h2 id="mcp-control" className={SECTION_TITLE}><span className="block max-w-[8em]">{t("authTitle")}</span></h2>
        <FigureCards className={cn(TEXT, "mt-9 lg:mt-12")}>
          <FigureCard className="md:col-span-2" tone="peach" title={t("auth_consent_title")} body={t("auth_consent_body")} figure={<ConsentSheet agent="claude" />} />
          <FigureCard tone="butter" title={t("auth_revoke_title")} body={t("auth_revoke_body")} figure={<ConnectedAppsSheet />} />
        </FigureCards>
      </section>

      <McpFaq keys={MCP_FAQ_KEYS} />
      <SectionCta />
    </>
  );
}
