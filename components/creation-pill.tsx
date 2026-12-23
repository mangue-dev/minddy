import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * A property of a creation form (MIN-1250): its icon and its value in a filled
 * pill. The pill's round end is concentric with its icon: 32px tall, it leaves
 * 6px around a 20px avatar, on the side as above and below. Its phone size is
 * in app/globals.css (`.creation-pills`).
 */
export const CREATION_PILL_CLASS =
  "flex h-8 min-w-0 max-w-full items-center gap-1.5 rounded-full bg-control pr-2.5 pl-1.5 text-sm whitespace-nowrap text-foreground outline-none transition-colors hover:bg-control-hover focus-visible:bg-control-hover aria-expanded:bg-control-hover";

/** The icon's place in the pill: an avatar fills it, a smaller glyph sits at
 *  its center, so every icon is centered on the pill's round end and every
 *  text starts at the same distance. */
export function CreationPillIcon({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <span data-slot="creation-pill-icon" className={cn("flex size-5 shrink-0 items-center justify-center", className)}>
      {children}
    </span>
  );
}
