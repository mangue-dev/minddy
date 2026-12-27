"use client";

import type { ReactNode } from "react";

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

/**
 * The window's menu, drawn like its close button and to its left. A phone's
 * sheet centers the title: the menu takes the other side of it.
 */
export const WINDOW_ACTION_CLASS =
  "absolute top-4 right-13 z-10 size-7 rounded-full bg-control text-muted-foreground hover:bg-control-hover hover:text-foreground app-mobile:top-(--mobile-sheet-top) app-mobile:right-auto app-mobile:left-(--mobile-sheet-top) app-mobile:size-11";

/** The window of one workflow: its name and sentence, what the caller shows of it, and what can be done. */
export function WorkflowWindow({ open, onOpenChange, workflow, actions, children, footer }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  workflow: { title: string; summary: string };
  /** A menu trigger beside the close button, dressed in `WINDOW_ACTION_CLASS`. */
  actions?: ReactNode;
  children: ReactNode;
  footer: ReactNode;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent data-sheet-keeps-description className="gap-6 p-7 sm:max-w-[37.5rem] app-mobile:p-4">
        <DialogHeader icon={null} className={cn("min-w-0 items-start", actions ? "pr-17" : "pr-9")}>
          <DialogTitle className="text-left text-xl leading-snug font-semibold app-mobile:text-center [overflow-wrap:anywhere]">{workflow.title}</DialogTitle>
          <DialogDescription className="text-left text-sm text-muted-foreground [overflow-wrap:anywhere]">{workflow.summary}</DialogDescription>
        </DialogHeader>
        {actions}
        {children}
        <div className="flex flex-wrap items-center gap-2">{footer}</div>
      </DialogContent>
    </Dialog>
  );
}
