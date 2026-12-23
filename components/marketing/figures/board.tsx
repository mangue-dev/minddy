import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import { Add01Icon } from "@hugeicons/core-free-icons";
import { IssueCardFace } from "@/components/issue-card-face";
import { StatusIndicator } from "@/components/issue-indicators";
import { McpAgentLogo } from "@/components/mcp-agent-logo";
import type { IssueStatus } from "@/lib/issue-constants";
import { cn } from "@/lib/utils";
import { Portrait } from "./app-window";
import { MEMBER_MAP, PROJECT_KEY, cardIssue, categoryMap } from "./figure-data";

type Card = Parameters<typeof cardIssue>[0] & { agent?: boolean };

/**
 * One board column with the app's own cards (`IssueCardFace`), so a figure
 * shows what the board shows. Needs a `FigureScope` above it.
 */
export function BoardColumn({
  status,
  count,
  cards,
  className,
}: {
  status: IssueStatus;
  count: number;
  cards: Card[];
  className?: string;
}) {
  const tStatus = useTranslations("Status");
  const tCategories = useTranslations("Categories");
  const categories = categoryMap((key) => tCategories(`defaults.${key}`));
  return (
    <div className={cn("flex w-[290px] shrink-0 flex-col", className)}>
      <p className="mb-2 flex items-center gap-2 px-1 text-sm font-semibold">
        <StatusIndicator status={status} />
        {tStatus(status)}
        <span className="text-xs font-normal text-muted-foreground">{count}</span>
      </p>
      <div className="flex flex-col gap-2 p-2 max-lg:px-0">
      {cards.map(({ agent, ...card }) => (
        <div key={card.number} className="rounded-2xl text-foreground">
          <IssueCardFace
            issue={cardIssue(card)}
            projectKey={PROJECT_KEY}
            memberMap={MEMBER_MAP}
            categoryMap={categories}
            slots={agent ? { agents: <AgentPill /> } : undefined}
          />
        </div>
      ))}
      </div>
    </div>
  );
}

/** The agent at work on a card (MIN-1216): who launched it, which one, and its state. */
function AgentPill() {
  const t = useTranslations("CodeAgent");
  return (
    <span className="flex h-6 shrink-0 items-center gap-1.5 rounded-full bg-control pr-2.5 pl-[3px]">
      <span className="flex items-center">
        <Portrait who="camille" className="size-[18px]" />
        <span className="-ml-1 flex size-[18px] shrink-0 items-center justify-center rounded-full bg-background ring-2 ring-control">
          <McpAgentLogo agent="claude-desktop" size={12} />
        </span>
      </span>
      <span className="text-[11px] leading-none font-medium whitespace-nowrap text-muted-foreground">{t("statusWorking")}</span>
    </span>
  );
}

/** Aurora's work, as every figure shows it. */
export function useAuroraCards() {
  const t = useTranslations("LandingPage");
  const inProgress: Card[] = [
    { number: 42, title: t("fig_issueExpired"), status: "in_progress", priority: "high", effort: "s", assignee: "camille", category: "bug", agent: true },
    { number: 43, title: t("fig_issueCheckout"), status: "in_progress", priority: "high", effort: "l", assignee: "noah", category: "design" },
    { number: 35, title: t("fig_issueWebhooks"), status: "in_progress", priority: "medium", effort: "m", assignee: "alice", category: "technical" },
  ];
  const todo: Card[] = [
    { number: 39, title: t("fig_issueTaxes"), status: "todo", priority: "high", effort: "s", assignee: "camille", category: "feature" },
    { number: 41, title: t("fig_issueChecklist"), status: "todo", priority: "medium", effort: "l", assignee: "noah", category: "design" },
    { number: 37, title: t("fig_issueReceipts"), status: "todo", priority: "low", effort: "m", assignee: "tom", category: "improvement" },
    { number: 36, title: t("fig_issueExport"), status: "todo", priority: "low", effort: "s", assignee: "alice", category: "feature" },
  ];
  const inReview: Card[] = [
    { number: 38, title: t("fig_issueApplePay"), status: "in_review", priority: "medium", effort: "m", assignee: "tom", category: "feature" },
    { number: 40, title: t("fig_issueReceipts"), status: "in_review", priority: "low", effort: "s", assignee: "alice", category: "improvement" },
  ];
  return { todo, inProgress, inReview };
}

/** The board's views, in the bar above its columns (`board-toolbar.tsx`). */
export function BoardViews({ className }: { className?: string }) {
  const t = useTranslations("Board");
  return (
    <div className={cn("flex h-[50px] shrink-0 items-center gap-1 text-sm whitespace-nowrap text-muted-foreground", className)}>
      <span className="rounded-full bg-foreground px-3 py-1 text-background">{t("defaultViewName")}</span>
      <span className="flex items-center gap-1.5 px-3 py-1"><Portrait who="camille" className="size-3" />{t("myView")}</span>
      <span className="flex items-center gap-1.5 px-3 py-1">
        <span className="size-3 rounded-full border-2 border-border border-t-success" />
        {t("cycleTab")}
      </span>
      <span className="flex size-8 items-center justify-center"><HugeiconsIcon icon={Add01Icon} className="size-4" /></span>
    </div>
  );
}
