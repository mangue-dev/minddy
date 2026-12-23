import type { ReactNode } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import { CheckIcon, FileEditIcon, ViewIcon } from "@hugeicons/core-free-icons";
import { McpAgentLogo } from "@/components/mcp-agent-logo";
import { OAuthLogoPair } from "@/components/oauth/logo-pair";
import type { McpAgentId } from "@/lib/mcp-agents";
import { getMcpAgent } from "@/lib/mcp-agents";
import { cn } from "@/lib/utils";
import { BoardColumn } from "./board";
import { Answer, UserMessage } from "./conversation";
import { IssuePanelTop } from "./issue-history";
import { IssueRef } from "./issue-ref";
import { Todo } from "./project-page";

/** What an assistant connected over MCP does in minddy, and how it was let in. */

/** The issue the assistant plans, then works through: the board's own Apple Pay issue. */
const PLANNED = 38;

/** The window a figure sits in; its card cuts the bottom. */
function Sheet({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("mx-5 mt-8 h-full rounded-t-[24px] bg-background text-foreground lg:mx-7 lg:mt-10", className)}>{children}</div>;
}

/** The assistant's own window, after it read an issue and wrote its plan. */
export function AssistantSheet({ agent }: { agent: McpAgentId }) {
  const t = useTranslations("Mcp");
  const action = "flex items-center gap-2 text-sm text-muted-foreground";
  return (
    <Sheet>
      <p className="flex h-14 items-center gap-2.5 border-b border-border px-5 text-[15px] font-medium">
        <McpAgentLogo agent={agent} size={20} />
        {getMcpAgent(agent).label}
      </p>
      <div className="flex flex-col gap-4 px-5 pt-5">
        <UserMessage>{t("flow_plan_prompt")}</UserMessage>
        <p className={action}>
          <HugeiconsIcon icon={ViewIcon} className="size-4 shrink-0" />
          <span>{t.rich("fig_read", { ref: () => <IssueRef number={PLANNED} status="todo" /> })}</span>
        </p>
        <Answer>{t("fig_answer")}</Answer>
        <p className={action}>
          <HugeiconsIcon icon={FileEditIcon} className="size-4 shrink-0" />
          <span>{t.rich("fig_wrotePlan", { ref: () => <IssueRef number={PLANNED} status="todo" /> })}</span>
        </p>
      </div>
    </Sheet>
  );
}

/** The issue's Plan tab (`issue-plan.tsx`) while the assistant works through it. */
export function PlanSheet() {
  const t = useTranslations("Mcp");
  const tp = useTranslations("LandingPage");
  return (
    <Sheet className="px-5 pt-4 text-sm">
      <IssuePanelTop number={PLANNED} title={tp("fig_issueApplePay")} tab="plan" plan="2/4" />
      <p className="mt-5 flex min-h-8 items-center gap-2 text-xs text-muted-foreground">
        2/4
        <span className="h-1 w-24 overflow-hidden rounded-full bg-muted"><span className="block h-full w-1/2 bg-primary" /></span>
      </p>
      <ul className="mt-2 flex flex-col gap-2.5 leading-relaxed">
        <Todo done>{t("fig_task1")}</Todo>
        <Todo done>{t("fig_task2")}</Todo>
        <Todo working>{t("fig_task3")}</Todo>
        <Todo>{t("fig_task4")}</Todo>
      </ul>
    </Sheet>
  );
}

/** The issues the assistant created, in the board's To do column. */
export function CreatedIssues() {
  const t = useTranslations("LandingPage");
  return (
    <Sheet className="px-3 pt-4">
      <BoardColumn
        status="todo"
        count={3}
        className="w-full"
        cards={[
          { number: 44, title: t("fig_issuePromo"), status: "todo", priority: "high", effort: "m", category: "feature" },
          { number: 45, title: t("fig_issueEmails"), status: "todo", priority: "medium", effort: "s", category: "improvement" },
          { number: 46, title: t("fig_issueOrders"), status: "todo", priority: "high", effort: "l", category: "technical" },
        ]}
      />
    </Sheet>
  );
}

/** The page where the reader lets an application in (`oauth/consent-card.tsx`). */
export function ConsentSheet({ agent }: { agent: McpAgentId }) {
  const t = useTranslations("OAuthConsent");
  return (
    <div className="mx-auto mt-8 flex max-w-[448px] flex-col gap-6 rounded-t-[24px] bg-background px-6 py-8 text-foreground max-lg:mx-5 lg:mt-10 lg:px-8">
      <OAuthLogoPair />
      <div className="flex flex-col gap-1 text-center">
        <p className="font-display text-xl font-semibold tracking-tight">{getMcpAgent(agent).label}</p>
        <p className="text-sm text-muted-foreground">{t("subtitle")}</p>
      </div>
      <ul className="flex flex-col gap-2.5 rounded-xl bg-muted/40 px-4 py-3.5 text-sm">
        {[t("scopeIssues"), t("scopeActAs"), t("scopeIntegrations"), t("scopeAgents")].map((scope) => (
          <li key={scope} className="flex items-start gap-2.5">
            <HugeiconsIcon icon={CheckIcon} className="mt-0.5 size-4 shrink-0 text-primary" strokeWidth={2.5} />
            <span className="text-foreground/90">{scope}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

const CONNECTED: { agent: McpAgentId; since: string }[] = [
  { agent: "claude", since: "2026-12-02" },
  { agent: "codex", since: "2026-11-24" },
  { agent: "cursor", since: "2026-11-12" },
  { agent: "vscode", since: "2026-10-30" },
];

/** The account's connected applications (`account-connected-apps-section.tsx`). */
export function ConnectedAppsSheet() {
  const t = useTranslations("Account");
  const format = useFormatter();
  return (
    <Sheet className="px-4 pt-6 max-lg:mx-3 lg:px-5">
      <p className="pb-2 text-base font-semibold">{t("connectedAppsTitle")}</p>
      {CONNECTED.map(({ agent, since }) => (
        <div key={agent} className="flex items-center gap-3 py-3">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
            <McpAgentLogo agent={agent} className="size-4" />
          </span>
          <span className="min-w-0 flex-1 overflow-hidden">
            <span className="block truncate text-sm font-medium">{getMcpAgent(agent).label}</span>
            <span className="block truncate text-xs text-muted-foreground">
              {format.dateTime(new Date(`${since}T12:00:00Z`), { dateStyle: "medium", timeZone: "UTC" })}
            </span>
          </span>
          <span className="flex h-7 shrink-0 items-center rounded-full bg-control px-2.5 text-[0.8rem] font-medium">{t("apiKeyRevoke")}</span>
        </div>
      ))}
    </Sheet>
  );
}
