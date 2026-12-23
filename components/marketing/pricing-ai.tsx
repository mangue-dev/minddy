import type { ReactNode } from "react";
import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import { Add01Icon, ArrowRight01Icon, FileEditIcon, ViewIcon } from "@hugeicons/core-free-icons";
import { McpAgentLogo } from "@/components/mcp-agent-logo";
import { MentionChip } from "@/components/mention-chip";
import type { Locale } from "@/i18n/config";
import { getBillingPlan, usageMultiplierVsFree } from "@/lib/billing-plans";
import { documentationPath } from "@/lib/documentation-core.mjs";
import { localizedHref } from "@/lib/locale-href";
import { cn } from "@/lib/utils";
import { BAND_TONES, type BandTone } from "./card-tones";
import { ConversationHeader } from "./figures/agents-page";
import { FinishedConversation, UserMessage } from "./figures/conversation";
import { CreateDialog } from "./figures/create-dialog";
import { IssueRef } from "./figures/issue-ref";
import { NumoChat } from "./figures/numo-chat";
import { SECTION_TITLE, TEXT, WIDE } from "./landing-layout";

/** The window a figure sits in; its card cuts the bottom. */
const SHEET = "absolute inset-x-6 top-9 bottom-0 overflow-hidden rounded-t-[24px] bg-background text-foreground";
const WIDE_SHEET = "lg:inset-x-[73px] lg:top-12";

function AgentSheet() {
  return (
    <div className={cn(SHEET, WIDE_SHEET, "flex flex-col")}>
      <ConversationHeader />
      <FinishedConversation className="px-4 pt-3 lg:px-6" />
    </div>
  );
}

function SmartFillSheet() {
  const t = useTranslations("LandingPage");
  return <div className="flex items-center px-5 py-8 lg:h-full lg:py-0"><CreateDialog className="w-full">{t("fig_describe")}</CreateDialog></div>;
}

function CursorSheet() {
  const t = useTranslations("ChangelogFigures");
  const tp = useTranslations("Pricing");
  const tl = useTranslations("LandingPage");
  const tAgent = useTranslations("CodeAgent");
  const action = "flex items-center gap-2.5 text-muted-foreground";
  return (
    <div className={cn(SHEET, WIDE_SHEET, "text-[15px] lg:text-[16px]")}>
      <p className="flex h-[66px] items-center gap-2.5 border-b border-border px-6 font-medium lg:px-9">
        <McpAgentLogo agent="cursor" size={22} />
        Cursor
      </p>
      <div className="flex flex-col gap-4 px-6 pt-5 lg:px-9">
        <UserMessage>{tp("fig_askCursor")}</UserMessage>
        <p className={cn(action, "lg:mt-1")}>
          <HugeiconsIcon icon={ViewIcon} className="size-[18px] shrink-0" />
          <span>{t.rich("agentRead", { page: () => <MentionChip type="page" id="figure-page" label={tl("fig_objective")} /> })}</span>
        </p>
        <p className="leading-normal">{t("agentReply")}</p>
        <p className={action}>
          <HugeiconsIcon icon={FileEditIcon} className="size-[18px] shrink-0" />
          <span>{t.rich("agentUpdated", { page: () => <IssueRef number={47} status="backlog" /> })}</span>
        </p>
      </div>
      <div className="px-3 lg:px-6"><Field>{tAgent("composerPlaceholder", { cli: "Cursor" })}</Field></div>
    </div>
  );
}

/** The top of a message field, the rest being under the card's edge. */
function Field({ children }: { children: ReactNode }) {
  return (
    <p className="mt-6 flex h-24 items-start gap-3 rounded-t-[26px] bg-control px-5 pt-[18px] text-[16px] text-muted-foreground">
      <HugeiconsIcon icon={Add01Icon} className="mt-0.5 size-[18px] shrink-0" />
      <span className="truncate">{children}</span>
    </p>
  );
}

function AiCard({ tone, title, body, href, whole, className, children }: {
  tone: BandTone;
  title: string;
  body: string;
  href: string;
  /** The figure sets the card's height on phones, so none of it is cut. */
  whole?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <article className={cn("relative min-w-0", className)}>
      <div aria-hidden inert className={cn("relative overflow-hidden rounded-[32px] select-none lg:h-[400px]", !whole && "h-[330px]", BAND_TONES[tone])}>
        {children}
      </div>
      <h3 className="mt-5 text-xl font-medium tracking-[-0.03em] lg:text-[22px]">
        <Link
          href={href}
          className="flex items-center justify-between gap-4 rounded-md after:absolute after:inset-0 after:rounded-[32px] focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-4 focus-visible:after:outline-ring"
        >
          {title}
          <HugeiconsIcon icon={ArrowRight01Icon} className="mr-1.5 size-[18px] shrink-0" aria-hidden />
        </Link>
      </h3>
      <p className="mt-1.5 max-w-[34em] pr-10 text-base leading-normal text-pretty text-muted-foreground lg:text-[17px]">{body}</p>
    </article>
  );
}

const BUDGET_POINTS = ["extra", "key", "agents"] as const;

/** The AI both plans come with, then how far each plan's monthly budget goes. */
export async function PricingAi() {
  const [t, tb, tl, locale] = await Promise.all([
    getTranslations("Pricing"),
    getTranslations("Billing"),
    getTranslations("Landing"),
    getLocale() as Promise<Locale>,
  ]);
  const multiplier = usageMultiplierVsFree(getBillingPlan("cloud"));
  return (
    <>
      <section aria-labelledby="pricing-ai" className="pt-24 lg:pt-44">
        <h2 id="pricing-ai" className={SECTION_TITLE}><span className="block max-w-[9.5em]">{t("aiTitle")}</span></h2>
        <div className={cn(TEXT, "mt-9 grid gap-y-11 lg:mt-12 lg:grid-cols-3 lg:gap-x-6 lg:gap-y-14")}>
          <AiCard tone="sage" title={tl("navMenu_agents_title")} body={t("ai_agents_body")} href={documentationPath("code-agent", locale)} className="lg:col-span-2">
            <AgentSheet />
          </AiCard>
          <AiCard whole tone="lavender" title="Smart Fill" body={t("ai_smartFill_body")} href={documentationPath("issues", locale)}>
            <SmartFillSheet />
          </AiCard>
          <AiCard tone="butter" title="Numo" body={t("ai_numo_body")} href={documentationPath("numo", locale)}>
            <NumoChat className="absolute inset-x-5 top-8 h-[560px]" />
          </AiCard>
          <AiCard tone="sky" title={t("row_mcp")} body={t("ai_mcp_body")} href={localizedHref("/mcp", locale)} className="lg:col-span-2">
            <CursorSheet />
          </AiCard>
        </div>
      </section>

      <section aria-labelledby="pricing-budget" className="pt-24 lg:pt-44">
        <div className={WIDE}>
          <div className={cn("rounded-[28px] px-6 py-8 lg:rounded-[40px] lg:px-[60px] lg:py-[60px]", BAND_TONES.lavender)}>
            <div className="grid gap-5 lg:grid-cols-3 lg:gap-6">
              <h2 id="pricing-budget" className="max-w-[9em] text-[2.5rem] leading-[1.05] font-medium tracking-[-0.05em] text-balance text-foreground lg:col-span-2 lg:text-[clamp(2.5rem,4.17vw,3.75rem)]">
                {t("budgetTitle", { n: multiplier })}
              </h2>
              <p className="max-w-[22em] text-[17px] leading-[1.5] text-pretty lg:text-xl">{t("budgetBody")}</p>
            </div>
            <dl className="mt-8 grid gap-6 text-base font-medium text-foreground lg:mt-[88px] lg:gap-7 lg:text-[17px]">
              {[
                { label: tb("planFree"), share: 100 / multiplier, tone: "bg-foreground" },
                { label: tb("planCloud"), share: 100, tone: "bg-[#7059c4]" },
              ].map(({ label, share, tone }) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd className="mt-2 lg:mt-3">
                    <span aria-hidden className={cn("block h-11 rounded-[10px] lg:h-14 lg:rounded-xl", tone)} style={{ width: `${share}%` }} />
                    <span className="sr-only">{`${Math.round((share * multiplier) / 100)}×`}</span>
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
        <ul className={cn(TEXT, "mt-10 grid gap-7 lg:mt-14 lg:grid-cols-3 lg:gap-6")}>
          {BUDGET_POINTS.map((key) => (
            <li key={key}>
              <h3 className="text-xl font-medium tracking-[-0.03em] lg:text-[22px]">{t(`budgetPoint_${key}_title`)}</h3>
              <p className="mt-1.5 max-w-[21em] text-base leading-normal text-pretty text-muted-foreground lg:text-[17px]">{t(`budgetPoint_${key}_body`)}</p>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
