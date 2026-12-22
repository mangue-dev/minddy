"use client";

import { Fragment, useState } from "react";
import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import { MoreHorizontalIcon } from "@hugeicons/core-free-icons";
import { AppContentHeader, APP_CONTENT_HEADER_LEADING_INSET } from "@/components/app-content-header";
import AppLink from "@/components/app-link";
import { AppIcon } from "@/components/icon";
import type { ContextMenuAction } from "@/components/issue-context-menu";
import { useNavigationContextActions } from "@/components/navigation-context-actions";
import { PR_STATE_ICONS, PR_STATE_STYLES } from "@/components/pull-requests/pr-state-styles";
import { AppTooltip } from "@/components/ui/app-tooltip";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { TruncatedText } from "@/components/ui/truncated-text";
import { agentSessionHref, pullRequestHref } from "@/lib/app-urls";
import { CODE_AGENT_CLI_LABELS } from "@/lib/code-agent/capabilities";
import type { CodeSession } from "@/lib/code-agent/sessions";
import { composeSidebarContextActions } from "@/lib/sidebar-context-actions";
import { cn } from "@/lib/utils";

/**
 * Whether the title on screen just arrived: in a bar that had none, or in
 * place of the same conversation's earlier one. Going from one titled
 * conversation to another, or coming back to the page, shows it at once.
 */
function useTitleArrival(sessionId: string | null, title: string | null): boolean {
  const [shown, setShown] = useState({ sessionId, title, arrives: false });
  if (shown.sessionId === sessionId && shown.title === title) return shown.arrives;
  const arrives = title !== null && (shown.title === null || shown.sessionId === sessionId);
  setShown({ sessionId, title, arrives });
  return arrives;
}

/**
 * The bar above the Agents page's pane (MIN-1234): the open conversation's
 * title, its pull request, and the actions its row offers on a right click.
 * It is always there, empty on the start screen and while a conversation
 * loads, so nothing under it moves when the title comes; the title then
 * writes itself from left to right.
 */
export function CodeSessionHeader({ session, actions }: {
  /** Null on the start screen, and while the conversation loads. */
  session: CodeSession | null;
  actions: readonly ContextMenuAction[];
}) {
  const t = useTranslations("Assistant");
  const tCode = useTranslations("CodeAgent");
  const navigation = useNavigationContextActions(session ? agentSessionHref(session.id) : null);
  const title = session ? session.title ?? CODE_AGENT_CLI_LABELS[session.cli] : null;
  const arrives = useTitleArrival(session?.id ?? null, title);
  if (!session || title === null) return <AppContentHeader />;
  const state = session.pullRequestState;
  return (
    <AppContentHeader contentClassName="gap-1.5">
      <h1 className={cn(APP_CONTENT_HEADER_LEADING_INSET, "min-w-0 flex-1 text-sm font-semibold")}>
        {/* As wide as its text, so the writing covers the title and not the bar. */}
        <TruncatedText key={title} text={title} className={cn("w-fit max-w-full truncate", arrives && "title-write")} />
      </h1>
      {session.pullRequestId ? (
        <Button asChild variant="outline" size="sm" className="shrink-0">
          <AppLink href={pullRequestHref(session.pullRequestId)}
            aria-label={[tCode("pullRequest"), session.pullRequestRef].filter(Boolean).join(" ")}>
            <AppIcon icon={PR_STATE_ICONS[state ?? "open"]} aria-hidden
              className={cn("size-4", state && PR_STATE_STYLES[state], "bg-transparent dark:bg-transparent")} />
            {session.pullRequestRef ?? tCode("pullRequest")}
          </AppLink>
        </Button>
      ) : null}
      <DropdownMenu>
        <AppTooltip label={t("conversationActions")}>
          <DropdownMenuTrigger asChild>
            <Button type="button" variant="ghost" size="icon-sm" className="shrink-0" aria-label={t("conversationActions")}>
              <HugeiconsIcon icon={MoreHorizontalIcon} className="size-4" />
            </Button>
          </DropdownMenuTrigger>
        </AppTooltip>
        <DropdownMenuContent align="end">
          {composeSidebarContextActions(actions, navigation).map((action, index) => (
            <Fragment key={action.id}>
              {action.separatorBefore && index > 0 ? <DropdownMenuSeparator /> : null}
              <DropdownMenuItem variant={action.variant} disabled={action.disabled} onSelect={() => action.onSelect?.()}>
                {action.icon}
                {action.label}
              </DropdownMenuItem>
            </Fragment>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </AppContentHeader>
  );
}
