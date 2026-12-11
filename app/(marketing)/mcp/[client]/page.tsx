import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowRight01Icon, CheckIcon, CheckListIcon, MessageAdd01Icon, TaskDone01Icon } from "@hugeicons/core-free-icons";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { publicPageMetadata } from "@/lib/seo";
import type { Locale } from "@/i18n/config";
import { MCP_ENDPOINT } from "@/lib/site";
import { MCP_CLIENT_PAGES, mcpClientPageBySlug } from "@/lib/mcp-client-pages";
import { getMcpAgent } from "@/lib/mcp-agents";
import { McpAgentLogo } from "@/components/mcp-agent-logo";
import { CARD_TONES } from "@/components/marketing/card-tones";
import { CopyButton } from "@/components/marketing/copy-button";
import { FaqAccordion } from "@/components/marketing/faq-accordion";
import { MCP_CLIENT_FAQ_KEYS } from "@/components/marketing/faq-keys";
import { SectionCta } from "@/components/marketing/section-cta";
import { SectionHeading } from "@/components/marketing/section-heading";
import { McpClientStructuredData } from "@/components/marketing/structured-data";
import { PlatformDownloadLink } from "@/components/marketing/platform-download-link";
import { localizedHref } from "@/lib/locale-href";
import { publicPathForLocale, routeByKey } from "@/lib/public-routes";

/** The capabilities `/mcp` lists, named the same way on every client page. */
const CAPABILITY_KEYS = ["read", "plan", "track", "create", "comment", "wiki", "review"] as const;

const FLOWS = [
  { key: "plan", icon: CheckListIcon, tone: CARD_TONES.lavender },
  { key: "track", icon: TaskDone01Icon, tone: CARD_TONES.sage },
  { key: "create", icon: MessageAdd01Icon, tone: CARD_TONES.peach },
] as const;

const COPY_BUTTON = "min-h-11 rounded-full border-current/15 bg-background/65 px-4 text-current hover:bg-background/90 hover:text-current";

export function generateStaticParams() {
  return MCP_CLIENT_PAGES.map((page) => ({ client: page.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ client: string }> }): Promise<Metadata> {
  const page = mcpClientPageBySlug((await params).client);
  if (!page) return {};
  return publicPageMetadata({ routeKey: page.routeKey, locale: (await getLocale()) as Locale });
}

/**
 * Setup page of one MCP client (MIN-1136): the exact command or configuration
 * block from the account settings, the client's own sign-in step, then what it
 * can do once connected. The overview of every client stays on `/mcp`.
 */
export default async function McpClientPage({ params }: { params: Promise<{ client: string }> }) {
  const page = mcpClientPageBySlug((await params).client);
  if (!page) notFound();
  const { client } = page;
  const locale = (await getLocale()) as Locale;
  const [t, tp, tm, tl, tCommon] = await Promise.all([
    getTranslations("McpClient"),
    getTranslations(page.namespace),
    getTranslations("Mcp"),
    getTranslations("Landing"),
    getTranslations("Common"),
  ]);
  const name = client.label;
  const artifact = client.build(MCP_ENDPOINT);
  const faqItems = MCP_CLIENT_FAQ_KEYS.map((key) => ({ key, question: tm(`faq_${key}_q`), answer: tm(`faq_${key}_a`) }));
  const overviewHref = localizedHref("/mcp", locale);
  const listHref = publicPathForLocale(routeByKey("listAgentTrackers"), locale);

  return (
    <>
      <McpClientStructuredData routeKey={page.routeKey} name={name} />
      <section className="px-4 pt-24 pb-12 sm:px-6 sm:pt-32 sm:pb-16">
        <div className="mx-auto max-w-6xl">
          <nav aria-label={t("clientsNavLabel")} className="-mx-4 mb-8 flex gap-2 overflow-x-auto overscroll-x-contain px-4 sm:mx-0 sm:flex-wrap sm:px-0">
            <Link href={overviewHref} className="inline-flex min-h-11 shrink-0 items-center rounded-full px-4 text-sm text-muted-foreground transition-colors hover:bg-muted/50 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
              MCP
            </Link>
            {MCP_CLIENT_PAGES.map((item) => {
              const current = item.slug === page.slug;
              return (
                <Link key={item.slug} href={publicPathForLocale(routeByKey(item.routeKey), locale)} aria-current={current ? "page" : undefined}
                  className={cn("inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full px-4 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring", current ? "bg-[#f3f5ef] font-medium dark:bg-[#202821]" : "text-muted-foreground hover:bg-muted/50 hover:text-foreground")}>
                  <McpAgentLogo agent={item.agent} size={16} />
                  {getMcpAgent(item.agent).label}
                </Link>
              );
            })}
          </nav>
          <h1 className="max-w-4xl text-[clamp(2.5rem,5.8vw,5rem)] leading-[1.06] font-medium tracking-[-0.055em] text-balance">
            {t("heroTitle", { client: name })}
          </h1>
          <p className="mt-7 max-w-2xl text-base leading-relaxed text-pretty text-muted-foreground sm:text-lg">
            {t("heroSubtitle", { client: name })}
          </p>
        </div>
      </section>

      <section id="connect" className="scroll-mt-24 px-4 pb-16 sm:px-6 sm:pb-20">
        <div className={cn("mx-auto grid max-w-6xl gap-8 rounded-2xl p-6 sm:p-10 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]", CARD_TONES.sky)}>
          <div className="min-w-0">
            <div className="flex items-center gap-3">
              <McpAgentLogo agent={client.id} size={28} />
              <h2 className="text-2xl font-medium tracking-tight sm:text-3xl">{t("setupTitle", { client: name })}</h2>
            </div>
            {/* A configuration client's own text already says which file to paste into. */}
            <div className="mt-6 flex flex-col gap-3 text-sm leading-relaxed">
              {client.kind === "command" && <p>{tm("kind_command")}</p>}
              <p>{tp("setupBody")}</p>
            </div>
            <p className="mt-6 text-sm leading-relaxed opacity-80">{tm("heroNote")}</p>
          </div>
          <div className="flex min-w-0 flex-col items-start gap-4">
            <pre tabIndex={0} role="region" aria-label={t("setupTitle", { client: name })}
              className="w-full min-w-0 overflow-x-auto overscroll-x-contain rounded-xl bg-background/50 p-4 font-mono text-xs leading-relaxed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
              <code>{artifact}</code>
            </pre>
            <CopyButton text={artifact} label={tCommon("copy")} copiedLabel={tCommon("copied")} failedLabel={tCommon("copyFailed")} className={COPY_BUTTON} />
          </div>
        </div>
      </section>

      <section id="work" className="scroll-mt-24 bg-[#f4f6f9] px-4 py-16 sm:px-6 sm:py-20 dark:bg-[#12171d]">
        <div className="mx-auto max-w-6xl">
          <SectionHeading title={t("workTitle", { client: name })} description={tm("flowsSubtitle")} />
          <ul className="grid gap-4 lg:grid-cols-3 [&>*]:min-w-0">
            {FLOWS.map((flow) => (
              <li key={flow.key} className={cn("flex flex-col rounded-2xl p-6 sm:p-8", flow.tone)}>
                <HugeiconsIcon icon={flow.icon} className="mb-5 size-6" strokeWidth={1.5} aria-hidden />
                <h3 className="text-2xl font-medium tracking-tight">{tm(`flow_${flow.key}_title`)}</h3>
                <p className="mt-3 text-sm leading-relaxed opacity-80">{tm(`flow_${flow.key}_body`)}</p>
                <div className="mt-auto pt-8">
                  <p className="mb-3 text-xs font-medium opacity-75">{tm("flowPromptLabel")}</p>
                  <div className="rounded-xl bg-background/50 p-4">
                    <p className="text-sm leading-relaxed">{tm(`flow_${flow.key}_prompt`)}</p>
                  </div>
                </div>
              </li>
            ))}
          </ul>
          <div className={cn("mt-4 rounded-2xl p-6 sm:p-8", CARD_TONES.butter)}>
            <h3 className="text-xl font-medium tracking-tight">{t("trackTitle", { client: name })}</h3>
            <p className="mt-3 max-w-3xl text-sm leading-relaxed opacity-80">{t("trackBody", { client: name })}</p>
            <ul className="mt-6 grid gap-x-8 gap-y-3 sm:grid-cols-2">
              {CAPABILITY_KEYS.map((key) => (
                <li key={key} className="flex items-start gap-3 text-sm leading-relaxed">
                  <HugeiconsIcon icon={CheckIcon} className="mt-0.5 size-4 shrink-0" aria-hidden />
                  {tl(`agentsCapability_${key}`)}
                </li>
              ))}
            </ul>
          </div>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Button asChild size="lg" className="rounded-full">
              <PlatformDownloadLink href={localizedHref("/download", locale)} location="mcp_page" />
            </Button>
            <Link href={listHref} className="inline-flex min-h-11 items-center gap-2 rounded-full px-3 text-sm font-medium hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring">
              {t("compareLink")}<HugeiconsIcon icon={ArrowRight01Icon} className="size-4" aria-hidden />
            </Link>
          </div>
        </div>
      </section>

      <section className="px-4 py-16 sm:px-6 sm:py-24">
        <div className="mx-auto max-w-3xl">
          <h2 className="mb-8 text-3xl leading-tight font-medium tracking-[-0.035em] text-balance sm:text-4xl">{tl("faqTitle")}</h2>
          <FaqAccordion items={faqItems} />
          <Link href={overviewHref} className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-sm text-sm font-medium underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
            {t("overviewLink")}
          </Link>
        </div>
      </section>
      <SectionCta />
    </>
  );
}
