import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { getLocale, getTranslations } from "next-intl/server";
import { McpAgentLogo } from "@/components/mcp-agent-logo";
import { BAND_TONES } from "@/components/marketing/card-tones";
import { CopyButton } from "@/components/marketing/copy-button";
import { MCP_CLIENT_FAQ_KEYS } from "@/components/marketing/faq-keys";
import { INK_COPY, TEXT, WIDE } from "@/components/marketing/landing-layout";
import { McpAbilities, McpFaq } from "@/components/marketing/mcp-sections";
import { PageHeader } from "@/components/marketing/page-header";
import { RelatedLinks } from "@/components/marketing/related-links";
import { SectionCta } from "@/components/marketing/section-cta";
import { McpClientStructuredData } from "@/components/marketing/structured-data";
import type { Locale } from "@/i18n/config";
import { getMcpAgent } from "@/lib/mcp-agents";
import { MCP_CLIENT_PAGES, mcpClientPageBySlug } from "@/lib/mcp-client-pages";
import { publicPathForLocale, routeByKey } from "@/lib/public-routes";
import { MCP_RELATED } from "@/lib/related-pages";
import { publicPageMetadata } from "@/lib/seo";
import { mcpSetupSteps } from "@/lib/server/mcp-client-steps";
import { MCP_ENDPOINT } from "@/lib/site";
import { cn } from "@/lib/utils";

export function generateStaticParams() {
  return MCP_CLIENT_PAGES.map((page) => ({ client: page.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ client: string }> }): Promise<Metadata> {
  const page = mcpClientPageBySlug((await params).client);
  if (!page) return {};
  return publicPageMetadata({ routeKey: page.routeKey, locale: (await getLocale()) as Locale });
}

const OTHER_TOOL =
  "flex min-h-[60px] items-center gap-3 rounded-lg text-lg font-medium tracking-[-0.02em] transition-colors hover:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

/**
 * Setup page of one MCP client (MIN-1136): the exact command or configuration
 * block from the account settings, the client's own sign-in step, then what it
 * can do once connected. The overview of every client stays on `/mcp`.
 */
export default async function McpClientPage({ params }: { params: Promise<{ client: string }> }) {
  const page = mcpClientPageBySlug((await params).client);
  if (!page) notFound();
  const { client } = page;
  const name = client.label;
  const locale = (await getLocale()) as Locale;
  const [t, tm, tl, tCommon, steps] = await Promise.all([
    getTranslations("McpClient"),
    getTranslations("Mcp"),
    getTranslations("Landing"),
    getTranslations("Common"),
    mcpSetupSteps(client, page, locale),
  ]);
  const artifact = client.build(MCP_ENDPOINT);
  const overviewHref = publicPathForLocale(routeByKey("mcp"), locale);

  return (
    <>
      <McpClientStructuredData routeKey={page.routeKey} name={name} />
      <section className={cn(TEXT, "flex items-end justify-between gap-10 pt-24 lg:pt-32")}>
        <PageHeader back={{ href: overviewHref, label: tl("navMenu_mcp_title") }} title={t("heroTitle", { client: name })} description={t("heroSubtitle", { client: name })} />
        <McpAgentLogo agent={client.id} size={150} className="mb-10 max-lg:hidden" />
      </section>

      <section id="connect" aria-labelledby="mcp-setup" className={cn(WIDE, "scroll-mt-24 pt-12 lg:pt-20")}>
        <div className={cn("rounded-[28px] px-6 py-9 lg:rounded-[40px] lg:px-12 lg:py-14", BAND_TONES.sage)}>
          <h2 id="mcp-setup" className="text-[28px] leading-tight font-medium tracking-[-0.04em] text-foreground lg:text-[40px]">{t("setupTitle", { client: name })}</h2>
          <div className="mt-7 flex flex-col gap-5 rounded-[24px] bg-background p-5 text-foreground lg:mt-8 lg:flex-row lg:items-end lg:justify-between lg:gap-8 lg:rounded-[32px] lg:p-3 lg:pl-8">
            <pre className="min-w-0 self-center font-mono text-[13px] leading-relaxed whitespace-pre-wrap [overflow-wrap:anywhere] lg:py-3 lg:text-[15px]"><code>{artifact}</code></pre>
            <CopyButton text={artifact} label={tm(`copy_${client.kind}`)} copiedLabel={tCommon("copied")} failedLabel={tCommon("copyFailed")} className={cn(INK_COPY, "lg:h-14 lg:px-6")} />
          </div>
          <ol className="mt-9 grid gap-7 md:grid-cols-3 md:gap-6 lg:mt-11">
            {steps.map((step, index) => (
              <li key={step.title}>
                <h3 className="text-lg font-medium tracking-[-0.02em] text-foreground lg:text-xl">{index + 1}. {step.title}</h3>
                <p className="mt-1.5 max-w-[24em] text-base leading-normal font-medium text-pretty [overflow-wrap:anywhere] lg:text-[17px]">{step.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <McpAbilities agent={client.id} />

      <section aria-labelledby="mcp-others" className={cn(TEXT, "pt-24 lg:grid lg:grid-cols-3 lg:gap-6 lg:pt-36")}>
        <h2 id="mcp-others" className="mb-7 max-w-[8em] text-[2rem] leading-[1.1] font-medium tracking-[-0.045em] lg:text-[40px]">{t("otherTitle")}</h2>
        <ul className="lg:col-span-2 lg:grid lg:grid-cols-2 lg:gap-x-6">
          {MCP_CLIENT_PAGES.filter((item) => item.slug !== page.slug).map((item) => (
            <li key={item.slug} className="border-b border-border first:border-t lg:nth-2:border-t">
              <Link href={publicPathForLocale(routeByKey(item.routeKey), locale)} className={OTHER_TOOL}>
                <McpAgentLogo agent={item.agent} size={22} />
                {getMcpAgent(item.agent).label}
                <HugeiconsIcon icon={ArrowRight01Icon} className="mr-1 ml-auto size-[18px] shrink-0 text-muted-foreground" aria-hidden />
              </Link>
            </li>
          ))}
          <li className="border-b border-border">
            <Link href={overviewHref} className={cn(OTHER_TOOL, "text-muted-foreground hover:text-foreground")}>
              {t("overviewLink")}
              <HugeiconsIcon icon={ArrowRight01Icon} className="mr-1 ml-auto size-[18px] shrink-0" aria-hidden />
            </Link>
          </li>
        </ul>
        <RelatedLinks pages={MCP_RELATED} className="mt-8 lg:col-span-2 lg:col-start-2" />
      </section>

      <McpFaq keys={MCP_CLIENT_FAQ_KEYS} />
      <SectionCta />
    </>
  );
}
