"use client";

import { AppIcon } from "@/components/icon";
import { GROUP_SURFACE } from "@/components/ui/card";
import type { ShownWorkflow } from "@/lib/workflows/use-workflows";
import { WorkflowGlyph, workflowResultIcon } from "./workflow-icon";

/** A workflow in a grid: what it does and what it ends with. It opens its window. */
function WorkflowCard({ workflow, onOpen }: { workflow: ShownWorkflow; onOpen: () => void }) {
  return (
    <button
      type="button"
      {...GROUP_SURFACE}
      data-workflow={workflow.id}
      onClick={onOpen}
      className="flex w-full min-w-0 flex-col rounded-xl bg-control p-4 text-left text-sm outline-none transition-colors hover:bg-control-hover focus-visible:ring-2 focus-visible:ring-ring"
    >
      <WorkflowGlyph icon={workflow.icon} />
      <span className="mt-2.5 font-medium [overflow-wrap:anywhere]">{workflow.title}</span>
      <span className="mt-0.5 text-md leading-relaxed text-muted-foreground [overflow-wrap:anywhere]">{workflow.summary}</span>
      {workflow.result ? (
        <span className="mt-auto flex min-w-0 items-start gap-1.5 pt-3 text-xs text-muted-foreground">
          <AppIcon icon={workflowResultIcon(workflow)} aria-hidden className="mt-px size-3.5 shrink-0" />
          <span className="line-clamp-2 min-w-0 [overflow-wrap:anywhere]">{workflow.result}</span>
        </span>
      ) : null}
    </button>
  );
}

/** Three cards a row in the content column, as many as fit in a narrower one. */
export function WorkflowGrid({ workflows, onOpen }: {
  workflows: readonly ShownWorkflow[];
  onOpen: (workflow: ShownWorkflow) => void;
}) {
  return (
    <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,14rem),1fr))] gap-3">
      {workflows.map((workflow) => (
        <li key={workflow.id} className="flex min-w-0">
          <WorkflowCard workflow={workflow} onOpen={() => onOpen(workflow)} />
        </li>
      ))}
    </ul>
  );
}
