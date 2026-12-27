"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { COARSE_HIT_AREA } from "@/components/ui/touch-target";
import { cn } from "@/lib/utils";

/** The tallest a sent message stands before it folds: about ten lines. */
export const BUBBLE_MAX_HEIGHT = 240;
/** Folding must hide more than the button that undoes it. */
const WORTH_FOLDING = 80;

/**
 * The words of a sent message. A long one (a pasted log, a whole plan) folds
 * to its first lines, which fade out above "Show more", so that the answer
 * stays near. The text stays in the page: find and screen readers reach it.
 */
export function ClampedBubble({ children }: { children: ReactNode }) {
  const t = useTranslations("Common");
  const tAssistant = useTranslations("Assistant");
  const content = useRef<HTMLDivElement>(null);
  const [long, setLong] = useState(false);
  const [open, setOpen] = useState(false);

  // Before the first paint: the thread is placed on heights already folded.
  useLayoutEffect(() => {
    const node = content.current;
    if (!node) return;
    const measure = () => setLong(node.offsetHeight > BUBBLE_MAX_HEIGHT + WORTH_FOLDING);
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const folded = long && !open;
  return (
    <>
      <div
        style={folded ? { maxHeight: BUBBLE_MAX_HEIGHT } : undefined}
        className={cn(folded && "overflow-hidden [mask-image:linear-gradient(to_bottom,black_calc(100%-3.5rem),transparent)]")}
        // Tab reached a link in the hidden part.
        onFocus={folded ? () => setOpen(true) : undefined}
      >
        <div ref={content} className="flow-root">{children}</div>
      </div>
      {long ? (
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          className={cn("relative mt-1 mb-0.5 block rounded-sm text-sm font-medium text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring", COARSE_HIT_AREA)}
        >
          {open ? tAssistant("collapse") : t("showMore")}
        </button>
      ) : null}
    </>
  );
}
