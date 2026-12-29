"use client";

import { Fragment, useRef, useState, type Ref } from "react";
import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import { MoreHorizontalIcon } from "@hugeicons/core-free-icons";
import { AppContentHeader, APP_CONTENT_HEADER_LEADING_INSET } from "@/components/app-content-header";
import { CodeUnreadDot } from "@/components/code-agent/code-activity-signal";
import { CodePullRequestButton } from "@/components/code-agent/code-pull-request-button";
import { CodePullRequestsButton } from "@/components/code-agent/code-pull-requests-button";
import { CODE_SESSION_RENAME_ACTION } from "@/components/code-agent/code-session-actions";
import type { ContextMenuAction } from "@/components/issue-context-menu";
import { useNavigationContextActions } from "@/components/navigation-context-actions";
import { AppTooltip } from "@/components/ui/app-tooltip";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuShortcut, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { KbdShortcut } from "@/components/ui/kbd";
import { TruncatedText } from "@/components/ui/truncated-text";
import { agentSessionHref } from "@/lib/app-urls";
import { CODE_AGENT_CLI_LABELS } from "@/lib/code-agent/capabilities";
import { useUnreadSideChat } from "@/lib/code-agent/code-activity";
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
 * title, its pull requests, and the actions its row offers on a right click.
 * It is always there, empty on the start screen and while a conversation
 * loads, so nothing under it moves when the title comes; the title then
 * writes itself from left to right. Double-clicking it renames the
 * conversation, as the menu does. Without a pull request, the chat puts the
 * button that asks for one in its place (`CodeCreatePullRequest`).
 */
export function CodeSessionHeader({ session, actions, pullRequestSlotRef }: {
  /** Null on the start screen, and while the conversation loads. */
  session: CodeSession | null;
  actions: readonly ContextMenuAction[];
  /** Receives the empty place of the pull request, and null once there is one. */
  pullRequestSlotRef?: Ref<HTMLDivElement>;
}) {
  const t = useTranslations("Assistant");
  const tNav = useTranslations("Nav");
  const navigation = useNavigationContextActions(session ? agentSessionHref(session.id) : null);
  const title = session ? session.title ?? CODE_AGENT_CLI_LABELS[session.cli] : null;
  const sideChat = useUnreadSideChat(session?.id ?? null);
  const transferringFocus = useRef(false);
  const arrives = useTitleArrival(session?.id ?? null, title);
  // Its owner's alone, as in the menu.
  const rename = actions.find((action) => action.id === CODE_SESSION_RENAME_ACTION);
  if (!session || title === null) return <AppContentHeader mobileTitle={tNav("agentsPage")} />;
  return (
    <AppContentHeader contentClassName="gap-1.5">
      <h1 className={cn(APP_CONTENT_HEADER_LEADING_INSET, "min-w-0 flex-1 text-sm font-semibold")}>
        {/* As wide as its text, so the writing covers the title and not the bar. */}
        <span className={cn("block w-fit max-w-full", rename && "select-none")}
          // The desktop app's header drags the window, and would keep the double click for itself.
          data-window-no-drag={rename ? "" : undefined} onDoubleClick={rename?.onSelect}>
          <TruncatedText key={title} text={title} className={cn("w-fit max-w-full truncate", arrives && "title-write")} />
        </span>
      </h1>
      {session.pullRequests.length > 1 ? <CodePullRequestsButton session={session} />
        : session.pullRequests[0] ? <CodePullRequestButton session={session} pullRequest={session.pullRequests[0]} />
        : <div ref={pullRequestSlotRef} className="contents" />}
      <DropdownMenu>
        <AppTooltip label={t("conversationActions")}>
          <DropdownMenuTrigger asChild>
            <Button type="button" variant="ghost" size="icon-sm" className="relative shrink-0" aria-label={t("conversationActions")}>
              <HugeiconsIcon icon={MoreHorizontalIcon} className="size-4" />
              {sideChat ? <CodeUnreadDot question={sideChat.status === "waiting_input"} className="absolute top-0.5 right-0.5" /> : null}
            </Button>
          </DropdownMenuTrigger>
        </AppTooltip>
        <DropdownMenuContent align="end" onCloseAutoFocus={(event) => {
          if (transferringFocus.current) event.preventDefault();
          transferringFocus.current = false;
        }}>
          {composeSidebarContextActions(actions, navigation).map((action, index) => (
            <Fragment key={action.id}>
              {action.separatorBefore && index > 0 ? <DropdownMenuSeparator /> : null}
              <DropdownMenuItem variant={action.variant} disabled={action.disabled} onSelect={() => {
                // A panel or a dialog takes the focus: closing the menu does not take it back.
                transferringFocus.current = action.transfersFocus === true;
                requestAnimationFrame(() => action.onSelect?.());
              }}>
                {action.icon}
                {action.label}
                {action.shortcut ? <DropdownMenuShortcut><KbdShortcut shortcut={action.shortcut} /></DropdownMenuShortcut> : null}
              </DropdownMenuItem>
            </Fragment>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </AppContentHeader>
  );
}
