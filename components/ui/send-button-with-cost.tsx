"use client";

import type { ReactNode } from "react";
import { ArrowUp, ChevronDown, Coins } from "lucide-react";
import { Spinner } from "./spinner";
import { cn } from "@/lib/utils";
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "./dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "./tooltip";

interface SendButtonWithCostProps {
  /** Credit cost to display next to the icon. Pass `null` to hide the cost (icon-only button). */
  cost: number | null;
  isLoading: boolean;
  disabled: boolean;
  onClick: () => void;
  tooltipLabel: ReactNode;
  ariaLabel: string;
  /** Other ways to send, as dropdown items: the button keeps its look and gains a chevron that opens them. */
  menu?: ReactNode;
  menuLabel?: string;
}

/** What the button and its chevron share: one pill, cut in two when there is a menu. */
const SURFACE = cn(
  "inline-flex h-8 items-center justify-center text-[0.6875rem] font-medium leading-none tabular-nums transition-colors",
  "bg-primary text-primary-foreground",
  "disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground",
  "enabled:hover:bg-primary-hover",
);

export function SendButtonWithCost({
  cost,
  isLoading,
  disabled,
  onClick,
  tooltipLabel,
  ariaLabel,
  menu,
  menuLabel,
}: SendButtonWithCostProps) {
  const showCost = cost !== null;

  const button = (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          onClick={onClick}
          disabled={disabled}
          aria-label={ariaLabel}
          className={cn(
            SURFACE,
            menu ? "rounded-l-full" : "rounded-full",
            showCost ? "gap-1 px-1.5 py-1.5" : "w-8 p-0",
          )}
        >
          {showCost ? (
            <>
              <span className="inline-flex items-center gap-1">
                <Coins className="h-3 w-3" />
                {cost}
              </span>
              <span className="h-3 w-px bg-primary-foreground/30" />
            </>
          ) : null}
          {isLoading ? (
            <Spinner className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <ArrowUp className="h-3.5 w-3.5" />
          )}
        </button>
      </TooltipTrigger>
      <TooltipContent side="top">{tooltipLabel}</TooltipContent>
    </Tooltip>
  );
  if (!menu) return button;

  return (
    <span className="inline-flex gap-px">
      {button}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            disabled={disabled}
            aria-label={menuLabel}
            className={cn(SURFACE, "w-6 rounded-r-full pr-0.5 aria-expanded:bg-primary-hover")}
          >
            <ChevronDown className="h-3.5 w-3.5" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">{menu}</DropdownMenuContent>
      </DropdownMenu>
    </span>
  );
}
