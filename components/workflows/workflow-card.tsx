"use client";

import { AnimatePresence, motion } from "framer-motion";

import { GROUP_SURFACE } from "@/components/ui/card";
import { transitions } from "@/lib/motion";
import type { ShownWorkflow } from "@/lib/workflows/use-workflows";
import { WorkflowGlyph } from "./workflow-icon";

/** A workflow in a grid: its name and what it does. It opens its window. */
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
    </button>
  );
}

/** Between two cards of a grid that opens. */
const STEP = 0.025;

/**
 * Three cards a row in the content column, as many as fit in a narrower one.
 * Filtering fades cards in and out, and slides those that stay to their place.
 */
export function WorkflowGrid({ workflows, enterAfter, onOpen }: {
  workflows: readonly ShownWorkflow[];
  /** Seconds before the first card comes in, the others following it; null for all of them at once. */
  enterAfter: number | null;
  onOpen: (workflow: ShownWorkflow) => void;
}) {
  return (
    <ul className="relative grid grid-cols-[repeat(auto-fill,minmax(min(100%,14rem),1fr))] gap-3">
      <AnimatePresence mode="popLayout">
        {workflows.map((workflow, index) => (
          <motion.li
            key={workflow.id}
            layout="position"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, transition: { duration: 0.12 } }}
            transition={{
              duration: 0.3, ease: "easeOut", delay: enterAfter === null ? 0 : enterAfter + index * STEP,
              layout: transitions.spring,
            }}
            className="flex min-w-0"
          >
            <WorkflowCard workflow={workflow} onOpen={() => onOpen(workflow)} />
          </motion.li>
        ))}
      </AnimatePresence>
    </ul>
  );
}
