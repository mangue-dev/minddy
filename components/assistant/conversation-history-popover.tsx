"use client";

import { useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import { Clock01Icon } from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import { ResponsivePopover, ResponsivePopoverContent, ResponsivePopoverTrigger } from "@/components/ui/responsive-popover";
import { useMenuScrollFade } from "@/components/ui/menu-scroll-fade";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { SidebarFilterField } from "@/components/sidebar-filter-field";
import { ConversationList } from "@/components/assistant/conversation-list";
import type { AssistantCodeHistoryList } from "@/components/assistant/assistant-shell";
import { useMobileLayout } from "@/lib/use-mobile-layout";
import { cn } from "@/lib/utils";

/**
 * The conversations button and its popover: Numo's history, or the code
 * agent's in Code mode, under a filter field. The Numo panel shows it in its
 * header, and Home in its own (MIN-1201): Home's shell has no header, and
 * without it a conversation left for a new one could not be found again
 * from Home.
 *
 * The list mounts each time the popover opens, so it always reads the
 * account's conversations as they are, including those another surface
 * started since.
 */
export function ConversationHistoryPopover({
  activeConversationId,
  onSelect,
  onNew,
  refreshKey,
  code = null,
  container,
  lead = false,
  align = "start",
}: {
  activeConversationId: string | null;
  /** Open a conversation picked in the list. */
  onSelect: (conversationId: string, projectId: string | null) => void;
  /** Start a new one: the list asks for it when it deletes the open conversation. */
  onNew: () => void;
  refreshKey?: number;
  /**
   * Code mode: the code conversations replace Numo's. With `history` null
   * there are none to list, and the button is disabled.
   */
  code?: {
    active: boolean;
    history: ((list: AssistantCodeHistoryList) => ReactNode) | null;
  } | null;
  /**
   * Where the popover is portaled. Inside a modal sheet it must be the
   * sheet's content, or the sheet blocks the list's scrolling.
   */
  container?: HTMLElement | null;
  /** The button leads a mobile sheet's header (the panel). */
  lead?: boolean;
  /** The popover's edge lined up with the button's: "end" at a header's right side (Home). */
  align?: "start" | "end";
}) {
  const t = useTranslations("Assistant");
  const tc = useTranslations("Common");
  const mobile = useMobileLayout() === true;
  const codeActive = code?.active === true;
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [visibleCount, setVisibleCount] = useState(0);
  // Code mode filters its own list: a query typed for one never hides the other's.
  const [codeQuery, setCodeQuery] = useState("");
  const [visibleCodeCount, setVisibleCodeCount] = useState(0);
  // The list fades at an edge that hides conversations, with a chevron
  // there. Not on a phone: the list is a sheet there, with its own edge fade.
  const fade = useMenuScrollFade<HTMLDivElement>();

  return (
    <ResponsivePopover open={open} onOpenChange={setOpen}>
      <Tooltip>
        <TooltipTrigger asChild>
          <ResponsivePopoverTrigger asChild>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={t("conversations")}
              data-mobile-sheet-lead={lead ? "" : undefined}
              disabled={codeActive && !code?.history}
            >
              <HugeiconsIcon icon={Clock01Icon} className="h-4 w-4" />
            </Button>
          </ResponsivePopoverTrigger>
        </TooltipTrigger>
        <TooltipContent side="bottom" sideOffset={6} align={align}>
          {t("conversations")}
        </TooltipContent>
      </Tooltip>
      <ResponsivePopoverContent
        mobileTitle={t("conversations")}
        side="bottom"
        align={align}
        sideOffset={6}
        container={container}
        className={cn("flex max-h-[360px] flex-col gap-0 overflow-hidden p-0", codeActive ? "w-80" : "w-72")}
      >
        <div data-sheet-search className="flex h-11 shrink-0 items-center border-b border-border px-3">
          <SidebarFilterField
            value={codeActive ? codeQuery : query}
            onChange={codeActive ? setCodeQuery : setQuery}
            placeholder={t("filterConversations", { count: codeActive ? visibleCodeCount : visibleCount })}
            clearLabel={tc("clearFilter")}
          />
        </div>
        <div
          ref={fade.ref}
          onScroll={fade.onScroll}
          className="scrollbar-quiet min-h-0 flex-1 overflow-y-auto p-1.5 app-mobile:p-0"
        >
          {!mobile && fade.start}
          {codeActive ? code?.history?.({
            close: () => setOpen(false),
            query: codeQuery,
            onVisibleCountChange: setVisibleCodeCount,
          }) : (
            <ConversationList
              activeConversationId={activeConversationId}
              onSelect={(id, projectId) => {
                onSelect(id, projectId);
                setOpen(false);
              }}
              onNew={() => {
                onNew();
                setOpen(false);
              }}
              refreshKey={refreshKey}
              query={query}
              onVisibleCountChange={setVisibleCount}
            />
          )}
          {!mobile && fade.end}
        </div>
      </ResponsivePopoverContent>
    </ResponsivePopover>
  );
}
