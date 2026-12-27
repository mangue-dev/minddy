"use client";

import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import { Add01Icon, Cancel01Icon, PencilEdit01Icon } from "@hugeicons/core-free-icons";

import type { AdaptiveContextItem } from "@/components/assistant/adaptive-context-row";
import { WORKFLOW_ICON } from "@/components/feature-icons";
import { AppIcon } from "@/components/icon";
import { AppTooltip } from "@/components/ui/app-tooltip";
import { MIN_HIT_AREA } from "@/components/ui/touch-target";
import { cn } from "@/lib/utils";
import type { WorkflowUse } from "@/lib/workflow-prompt";
import { builtinWorkflow } from "@/lib/workflows/catalog";
import { isBuiltinWorkflowId } from "@/lib/workflows/schema";
import { useBuiltinWorkflowTitle } from "@/lib/workflows/use-workflows";
import { workflowGlyph } from "./workflow-icon";

/** What a message does with a workflow, in the reader's language. */
export function useWorkflowUseLabel(use: WorkflowUse | null): string | null {
  const t = useTranslations("Workflows");
  const builtinTitle = useBuiltinWorkflowTitle();
  if (!use) return null;
  if (use.kind === "create") return t("new");
  return use.kind === "edit" ? t("editNamed", { title: use.title }) : builtinTitle(use.id) ?? use.title;
}

/**
 * The workflow of a message: removable in the composer, and on the message
 * itself once sent, where it sits on the bubble's tint.
 */
export function WorkflowPill({ use, onRemove, className }: { use: WorkflowUse; onRemove?: () => void; className?: string }) {
  const t = useTranslations("Workflows");
  const label = useWorkflowUseLabel(use);
  const icon = use.kind === "create" ? Add01Icon : use.kind === "edit" ? PencilEdit01Icon
    : isBuiltinWorkflowId(use.id) ? workflowGlyph(builtinWorkflow(use.id).icon) : WORKFLOW_ICON;
  return (
    <span data-workflow-pill className={cn(
      "inline-flex h-7 max-w-full min-w-0 items-center gap-1.5 rounded-full bg-[color-mix(in_oklab,var(--primary)_14%,var(--background))] px-2.5 text-xs font-medium text-primary",
      className,
    )}>
      <AppIcon icon={icon} aria-hidden className="size-3.5 shrink-0" />
      <span className="truncate">{label}</span>
      {onRemove ? (
        <AppTooltip label={t("detach")}>
          <button type="button" aria-label={t("detach")} onClick={onRemove}
            className={cn("relative -mr-1 flex size-5 shrink-0 items-center justify-center rounded-full outline-none hover:bg-primary/15 focus-visible:ring-2 focus-visible:ring-ring", MIN_HIT_AREA)}>
            <HugeiconsIcon icon={Cancel01Icon} aria-hidden className="size-3" />
          </button>
        </AppTooltip>
      ) : null}
    </span>
  );
}

/** The pill at the head of a composer's context row; nothing without a workflow. */
export function workflowContextItems(use: WorkflowUse | null, onRemove: () => void): AdaptiveContextItem[] {
  return use ? [{ key: "workflow", render: () => <WorkflowPill use={use} onRemove={onRemove} /> }] : [];
}
