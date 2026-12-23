"use client";

import type { ReactElement } from "react";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

/**
 * The tooltip of the footer's copy button. In its own file because a Radix
 * tooltip brings the floating positioner, and the footer is on every public
 * page: `marketing-footer.tsx` loads it with `dynamic()` near the footer.
 */
export function FooterHint({ label, children }: { label: string; children: ReactElement }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent side="top">{label}</TooltipContent>
    </Tooltip>
  );
}
