"use client";

import type { ReactNode } from "react";

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { WorkflowIcon } from "@/lib/workflows/schema";
import { WorkflowGlyph } from "./workflow-icon";

/** The window of one workflow: its name and sentence, what the caller shows of it, and what can be done. */
export function WorkflowWindow({ open, onOpenChange, workflow, children, footer }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  workflow: { icon: WorkflowIcon; title: string; summary: string };
  children: ReactNode;
  footer: ReactNode;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent data-sheet-keeps-description className="gap-6 p-7 sm:max-w-[37.5rem] app-mobile:p-4">
        <DialogHeader icon={null} className="min-w-0 flex-row items-start gap-3.5 pr-9">
          <WorkflowGlyph icon={workflow.icon} className="mt-0.5 size-6 app-mobile:hidden" />
          <div className="flex min-w-0 flex-col gap-1.5">
            <DialogTitle className="text-left text-xl leading-snug font-semibold app-mobile:flex app-mobile:min-h-11 app-mobile:items-center app-mobile:justify-center app-mobile:text-center [overflow-wrap:anywhere]">{workflow.title}</DialogTitle>
            <DialogDescription className="text-left text-sm text-muted-foreground [overflow-wrap:anywhere]">{workflow.summary}</DialogDescription>
          </div>
        </DialogHeader>
        {children}
        <div className="flex flex-wrap items-center gap-2">{footer}</div>
      </DialogContent>
    </Dialog>
  );
}
