import { getTranslations } from "next-intl/server";
import type { McpAgentId } from "@/lib/mcp-agents";
import { MCP_RELATED } from "@/lib/related-pages";
import { cn } from "@/lib/utils";
import { FaqAccordion } from "./faq-accordion";
import { FaqAskBox } from "./faq-ask-box";
import { FigureCard, FigureCards } from "./figure-card";
import { FigureScope } from "./figure-scope";
import { AssistantSheet, CreatedIssues, PlanSheet } from "./figures/mcp";
import { HairlineList } from "./hairline-list";
import { SECTION_TITLE, TEXT } from "./landing-layout";
import { RelatedLinks } from "./related-links";

/** What `/mcp` and its eight client pages share. */

const CAPABILITIES = ["issues", "tracking", "project"] as const;
const ROWS = [1, 2, 3] as const;

/** What to ask an assistant once it is connected, then everything it can do. */
export async function McpAbilities({ agent }: { agent: McpAgentId }) {
  const t = await getTranslations("Mcp");
  const ask = (key: "plan" | "track" | "create") => ({ title: t(`flow_${key}_title`), body: t("flowQuote", { prompt: t(`flow_${key}_prompt`) }) });
  return (
    <section aria-labelledby="mcp-abilities" className="pt-24 lg:pt-44">
      <h2 id="mcp-abilities" className={SECTION_TITLE}><span className="block max-w-[10em]">{t("flowsTitle")}</span></h2>
      <div className={TEXT}>
        <FigureScope>
          <FigureCards className="mt-9 lg:mt-12">
            <FigureCard tone="sage" {...ask("plan")} figure={<AssistantSheet agent={agent} />} />
            <FigureCard tone="sky" {...ask("track")} figure={<PlanSheet />} />
            <FigureCard tone="lavender" {...ask("create")} figure={<CreatedIssues />} />
          </FigureCards>
        </FigureScope>
        <div className="mt-14 grid gap-11 md:grid-cols-3 md:gap-6 lg:mt-16">
          {CAPABILITIES.map((group) => (
            <div key={group}>
              <h3 className="mb-4 text-base text-muted-foreground lg:text-[17px]">{t(`can_${group}_title`)}</h3>
              <HairlineList>
                {ROWS.map((row) => <li key={row} className="py-4 text-base font-medium lg:text-[17px]">{t(`can_${group}_${row}`)}</li>)}
              </HairlineList>
            </div>
          ))}
        </div>
        <RelatedLinks pages={MCP_RELATED} className="mt-8" />
      </div>
    </section>
  );
}

export async function McpFaq({ keys, className }: { keys: readonly ("free" | "other" | "team" | "codeAgent" | "selfHost")[]; className?: string }) {
  const [t, tl] = await Promise.all([getTranslations("Mcp"), getTranslations("Landing")]);
  return (
    <section aria-labelledby="mcp-faq" className={cn(TEXT, "py-24 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,720px)] lg:gap-10 lg:pt-44 lg:pb-32", className)}>
      <h2 id="mcp-faq" className="mb-9 max-w-[5.3em] text-[2.5rem] leading-[1.06] font-medium tracking-[-0.05em] lg:text-[52px]">{tl("faqTitle")}</h2>
      <FaqAccordion items={keys.map((key) => ({ key, question: t(`faq_${key}_q`), answer: t(`faq_${key}_a`) }))} footer={<FaqAskBox section="mcp" />} />
    </section>
  );
}
