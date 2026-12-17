"use client";

import { useState, type ReactNode } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowRight01Icon, Undo02Icon } from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { ResponsivePopover, ResponsivePopoverContent, ResponsivePopoverTrigger } from "@/components/ui/responsive-popover";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

/** The classes of the model control at the popover's center: its list opens from there. */
export const MODEL_REASONING_CONTROL_CLASS =
  "group/model-trigger h-auto min-w-0 flex-col gap-0 rounded-md px-3 py-0.5 hover:bg-transparent";

/** What the model control at the popover's center shows: the reasoning level over the model. */
export function ModelReasoningControlContent({ reasoning, model }: { reasoning: string | null; model: ReactNode }) {
  return (
    <span className="flex min-w-0 flex-col items-center leading-tight">
      {reasoning ? <span className="text-sm font-medium text-primary">{reasoning}</span> : null}
      <span className="flex min-w-0 max-w-[13rem] items-center gap-0.5 text-sm font-normal text-muted-foreground transition-colors group-hover/model-trigger:text-foreground">
        <span className="min-w-0 truncate">{model}</span>
        <HugeiconsIcon icon={ArrowRight01Icon} className="size-3.5 shrink-0" aria-hidden />
      </span>
    </span>
  );
}

/**
 * The model and reasoning popover every model picker opens (the instance
 * administration, the account's AI settings, the code agent): the reasoning
 * level over the model, whose list `modelControl` opens, a reset, then the
 * reasoning slider. A drag moves the slider and the labels; the level is
 * handed over once it is released. `footer` adds the host's own settings
 * under the slider. `readOnly` still opens it, to read the settings, with
 * every control disabled.
 */
export function ModelReasoningPopover<Level extends string>({
  trigger,
  mobileTitle,
  reasoningAriaLabel,
  levels,
  level,
  levelLabel,
  onLevelChange,
  modelControl,
  reset,
  footer,
  align = "end",
  readOnly = false,
}: {
  trigger: (state: { open: boolean; reasoning: string | null }) => ReactNode;
  mobileTitle: string;
  /** The slider's accessible name. */
  reasoningAriaLabel: string;
  /** The levels the current model offers, lowest first; empty when it has none. */
  levels: readonly Level[];
  /** The level in effect, shown while nothing is dragged. */
  level: Level | null;
  levelLabel: (level: Level) => string;
  /** A released slider: the host skips a level it already holds. */
  onLevelChange: (level: Level) => void;
  /** The control that opens the model list, given the reasoning label to show. */
  modelControl: (reasoning: string | null) => ReactNode;
  reset: { label: string; disabled: boolean; onReset: () => void };
  footer?: ReactNode;
  align?: "start" | "end";
  readOnly?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const index = dragIndex ?? Math.max(0, level ? levels.indexOf(level) : 0);
  const shown = levels[index] ?? level;
  const reasoning = shown ? levelLabel(shown) : null;

  return (
    <ResponsivePopover open={open} onOpenChange={setOpen}>
      <ResponsivePopoverTrigger asChild>
        {trigger({ open, reasoning })}
      </ResponsivePopoverTrigger>
      <ResponsivePopoverContent
        mobileTitle={mobileTitle}
        align={align}
        sideOffset={8}
        className="w-[min(22rem,calc(100vw-2rem))] rounded-xl p-3 app-desktop:relative"
      >
        <div className="grid grid-cols-[2.25rem_minmax(0,1fr)_2.25rem] items-center gap-2">
          <div aria-hidden />
          <div className="flex min-w-0 justify-center">
            {modelControl(reasoning)}
          </div>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="shrink-0 app-desktop:absolute app-desktop:top-1.5 app-desktop:right-1.5"
                aria-label={reset.label}
                disabled={reset.disabled || readOnly}
                onClick={reset.onReset}
              >
                <HugeiconsIcon icon={Undo02Icon} className="size-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>{reset.label}</TooltipContent>
          </Tooltip>
        </div>
        <div className="mt-4 px-1 pb-1">
          <Slider
            value={[index]}
            min={0}
            max={Math.max(0, levels.length - 1)}
            step={1}
            disabled={levels.length < 2 || readOnly}
            aria-label={reasoningAriaLabel}
            onValueChange={(values) => setDragIndex(values[0] ?? 0)}
            onValueCommit={(values) => {
              setDragIndex(null);
              const next = levels[values[0] ?? 0];
              if (next) onLevelChange(next);
            }}
          />
        </div>
        {footer}
      </ResponsivePopoverContent>
    </ResponsivePopover>
  );
}
