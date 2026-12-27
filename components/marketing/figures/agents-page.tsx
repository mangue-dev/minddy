import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowDown01Icon, BubbleChatAddIcon, GitPullRequestIcon, ListFilterIcon, MoreHorizontalIcon } from "@hugeicons/core-free-icons";
import { AppIcon } from "@/components/icon";
import { PR_STATE_ICONS, PR_STATE_STYLES } from "@/components/pull-requests/pr-state-styles";
import { cn } from "@/lib/utils";
import { BarButton, Orb, PaneSidebar, SidebarFilter, SidebarTitle } from "./app-window";
import { PULL_REQUEST } from "./figure-data";

/**
 * The Agents page (`components/code-agent/agents-page.tsx`): the sidebar of
 * conversations, then the one on screen under its header.
 */

type Row = { title: string; running?: boolean; waiting?: boolean; pullRequest?: "open" | "merged"; selected?: boolean };

function AgentsSidebar({ working }: { working?: boolean }) {
  const t = useTranslations("LandingPage");
  const tAgents = useTranslations("AgentsPage");
  const tAssistant = useTranslations("Assistant");
  const waiting: Row = { title: t("fig_issueTaxes"), waiting: true };
  const webhooks: Row = { title: t("fig_issueWebhooks"), running: true };
  const expired: Row = { title: t("fig_issueExpired"), selected: true, ...(working ? { running: true } : { pullRequest: "open" }) };
  const applePay: Row = { title: t("fig_issueApplePay"), pullRequest: "merged" };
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
function AgentRow({ title, running, waiting, pullRequest, selected }: Row) {
  return (
    <div className={cn("flex min-w-0 items-center gap-2.5 rounded-lg px-2.5 py-2", selected && "bg-sidebar-accent text-sidebar-accent-foreground")}>
      <Orb className="size-5 rounded-[5px]" />
      <span className="min-w-0 flex-1 font-medium">
        <span className={cn("block w-fit max-w-full truncate", running && "text-shimmer motion-reduce:animate-none")}>{title}</span>
      </span>
      {pullRequest ? (
        <AppIcon icon={PR_STATE_ICONS[pullRequest]}
          className={cn("size-3.5 shrink-0", PR_STATE_STYLES[pullRequest], "bg-transparent dark:bg-transparent")} />
      ) : null}
      {waiting ? <span className="size-2 shrink-0 rounded-full bg-orange-500 dark:bg-orange-400" /> : null}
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
