import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowDown01Icon, BubbleChatAddIcon, GitPullRequestIcon, ListFilterIcon, MoreHorizontalIcon } from "@hugeicons/core-free-icons";
import { McpAgentLogo } from "@/components/mcp-agent-logo";
import { MetaList } from "@/components/ui/meta-list";
import { cn } from "@/lib/utils";
import { BarButton, Orb, PaneSidebar, SidebarFilter, SidebarTitle } from "./app-window";
import { PULL_REQUEST } from "./figure-data";

/**
 * The Agents page (`components/code-agent/agents-page.tsx`): the sidebar of
 * conversations, then the one on screen under its header.
 */

type Row = { title: string; state: ReactNode; agent: string; name: string; about: string; model: string; effort: string; waiting?: boolean; selected?: boolean };

function AgentsSidebar({ working }: { working?: boolean }) {
  const t = useTranslations("LandingPage");
  const tAgents = useTranslations("AgentsPage");
  const tAssistant = useTranslations("Assistant");
  const tCode = useTranslations("CodeAgent");
  const tAgent = useTranslations("Agent");
  const running = <span className="text-shimmer motion-reduce:animate-none">{tCode("statusWorking")}</span>;
  const claude = { agent: "claude", name: "Claude Code", model: "Claude Opus 5.6", effort: tAgent("reasoningHigh") };
  const waiting: Row = { title: t("fig_issueTaxes"), state: tCode("statusWaitingShort"), waiting: true, agent: "opencode", name: "OpenCode", about: "AUR-39", model: "Claude Sonnet 5.6", effort: tAgent("reasoningMedium") };
  const webhooks: Row = { title: t("fig_issueWebhooks"), state: running, agent: "codex", name: "Codex", about: "AUR-35", model: "GPT 5.5 Codex", effort: tAgent("reasoningHigh") };
  const expired: Row = { ...claude, title: t("fig_issueExpired"), state: working ? running : "1 min", selected: true, about: working ? "AUR-42" : `#${PULL_REQUEST}` };
  const applePay: Row = { ...claude, title: t("fig_issueApplePay"), state: "2 h", about: "#124" };
  const groups: { title: string; rows: Row[] }[] = [
    { title: tAgents("groupWaiting"), rows: [waiting] },
    { title: tAgents("groupRunning"), rows: working ? [expired, webhooks] : [webhooks] },
    { title: tAgents("groupInactive"), rows: working ? [applePay] : [expired, applePay] },
  ];
  return (
    <PaneSidebar>
      <SidebarFilter label={tAssistant("filterConversations", { count: 4 })}>
        <span className="flex gap-1">
          <BarButton><HugeiconsIcon icon={ListFilterIcon} className="size-4" /></BarButton>
          <BarButton><HugeiconsIcon icon={BubbleChatAddIcon} className="size-4" /></BarButton>
        </span>
      </SidebarFilter>
      <SidebarTitle>{tAgents("title")}</SidebarTitle>
      <div className="flex flex-col gap-4 px-2.5 pt-2">
        {groups.map((group) => (
          <div key={group.title}>
            <p className="truncate pr-3 pb-1 pl-2.5 text-xs font-medium text-muted-foreground">{group.title}</p>
            <div className="flex flex-col gap-0.5">
              {group.rows.map((row) => <AgentRow key={row.title} {...row} />)}
            </div>
          </div>
        ))}
      </div>
    </PaneSidebar>
  );
}

/** One conversation (`code-session-row.tsx`). */
function AgentRow({ title, state, agent, name, about, model, effort, waiting, selected }: Row) {
  return (
    <div className={cn("flex min-w-0 items-start gap-3 rounded-lg px-2.5 py-2", selected && "bg-sidebar-accent text-sidebar-accent-foreground")}>
      <Orb className="mt-0.5 size-6 rounded-[5px]" />
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="flex min-w-0 items-baseline gap-3">
          <span className="line-clamp-2 min-w-0 flex-1 font-medium">{title}</span>
          <span className={cn("shrink-0 text-xs", waiting ? "text-warning-strong" : "text-muted-foreground")}>{state}</span>
        </span>
        <span className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
          <McpAgentLogo agent={agent} size={12} />
          <MetaList items={[name, about]} />
        </span>
        <MetaList className="text-xs text-muted-foreground" items={[model, effort]} />
      </span>
    </div>
  );
}

/** The conversation's pull request (`code-pull-request-button.tsx`). */
function PullRequestButton() {
  return (
    <span className="flex shrink-0 gap-px text-[0.8rem] font-medium">
      <span className="flex h-8 items-center gap-1 rounded-l-full bg-control px-2.5">
        <HugeiconsIcon icon={GitPullRequestIcon} className="size-4 text-green-700 dark:text-green-400" />
        #{PULL_REQUEST}
      </span>
      <span className="flex h-8 w-8 items-center justify-center rounded-r-full bg-control">
        <HugeiconsIcon icon={ArrowDown01Icon} className="size-3.5 -translate-x-px" />
      </span>
    </span>
  );
}

/** What stands above a conversation: its title, its pull request, its menu. */
export function ConversationHeader({ working }: { working?: boolean }) {
  const t = useTranslations("LandingPage");
  return (
    <div className="flex h-[50px] shrink-0 items-center gap-1.5 px-[9px] text-sm">
      <span className="ml-2 min-w-0 flex-1 truncate font-semibold">{t("fig_issueExpired")}</span>
      {working ? null : <PullRequestButton />}
      <BarButton className="text-muted-foreground"><HugeiconsIcon icon={MoreHorizontalIcon} className="size-4" /></BarButton>
    </div>
  );
}

export function AgentsPage({ working, children }: { working?: boolean; children: ReactNode }) {
  return (
    <>
      <AgentsSidebar working={working} />
      <div className="flex min-w-0 flex-1 flex-col">
        <ConversationHeader working={working} />
        {children}
      </div>
    </>
  );
}
