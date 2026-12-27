"use client";

import { useTranslations } from "next-intl";
import { WORKFLOW_ICON } from "@/components/feature-icons";
import { AppIcon } from "@/components/icon";
import { WORKFLOWS_HREF } from "@/lib/app-urls";
import { SIDEBAR_ROW_HOVER_CLASS, SIDEBAR_ROW_SELECTED_CLASS } from "@/lib/sidebar-control-styles";
import { cn } from "@/lib/utils";

/**
 * The way to the collection of workflows (MIN-1284), above the conversations of
 * the Agents page's sidebar. It is no conversation: the filter leaves it there.
 * Its icon and its name line up with the rows under it.
 */
export function AgentsWorkflowsTab({ active, onOpen }: { active: boolean; onOpen: () => void }) {
  const t = useTranslations("Workflows");
  return (
    <div className="pt-2 pb-4">
      <button
        type="button"
        data-navigation-href={WORKFLOWS_HREF}
        aria-current={active ? "page" : undefined}
        onClick={onOpen}
        className={cn(
          "flex h-9 w-full min-w-0 items-center gap-2.5 rounded-lg px-2.5 text-left text-sm font-medium outline-hidden transition-colors touch:h-11",
          active ? SIDEBAR_ROW_SELECTED_CLASS : SIDEBAR_ROW_HOVER_CLASS,
        )}
      >
        <span className="flex size-5 shrink-0 items-center justify-center">
          <AppIcon icon={WORKFLOW_ICON} aria-hidden className="size-[18px]" />
        </span>
        <span className="truncate">{t("title")}</span>
      </button>
    </div>
  );
}
