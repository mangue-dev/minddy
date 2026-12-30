"use client";

import {
  useCallback,
  type ComponentPropsWithoutRef,
  type Ref,
  type UIEvent,
} from "react";
import { ScrollFadeEdges } from "@/components/scroll-fade-edges";
import { cn } from "@/lib/utils";
import { useScrollFade } from "@/lib/use-scroll-fade";

type PageScrollProps = ComponentPropsWithoutRef<"div"> & {
  ref?: Ref<HTMLDivElement>;
  /**
   * Whether the edges fade. Off for content whose sticky headers already say
   * that the page continues (the Files tab of a pull request): a mask would
   * fade them too. Edges are still measured, so the fade returns at once.
   */
  fade?: boolean;
  /**
   * The background behind the page, as a Tailwind `from-` class: the edges
   * then fade beside the scroller instead of masking it. They look the same on
   * a plain background. A mask over a large database costs up to three times
   * the work for each hovered row and each scrolled frame, on a screen of
   * ordinary density (MIN-1413).
   */
  fadeFrom?: string;
};

function assignRef<T>(ref: Ref<T> | undefined, value: T | null) {
  if (typeof ref === "function") ref(value);
  else if (ref) ref.current = value;
}

/**
 * The vertical scroller of a page. Its top and bottom edges fade only on the
 * side that has more to scroll, over `--page-scroll-fade`, so every page tells
 * "there is more" the same way. Padding stays with the caller. The scrollbar's
 * room is kept even when nothing scrolls: the content has the same width from
 * one tab of a page to the next, whatever its height.
 */
export function PageScroll({
  ref,
  fade = true,
  fadeFrom,
  className,
  style,
  onScroll,
  ...props
}: PageScrollProps) {
  const { ref: fadeRef, scrollProps, edges } = useScrollFade<HTMLDivElement>(
    "y",
    "var(--page-scroll-fade)",
  );
  // Stable as long as the caller's ref is: an identity that changes on every
  // render would detach and reattach the node each time (MIN-560).
  const setRef = useCallback(
    (node: HTMLDivElement | null) => {
      fadeRef(node);
      assignRef(ref, node);
    },
    [fadeRef, ref],
  );
  const measure = scrollProps.onScroll;
  const handleScroll = useCallback(
    (event: UIEvent<HTMLDivElement>) => {
      measure();
      onScroll?.(event);
    },
    [measure, onScroll],
  );

  const beside = fadeFrom !== undefined;
  const scroller = (
    <div
      {...props}
      ref={setRef}
      onScroll={handleScroll}
      style={fade && !beside && scrollProps.style ? { ...style, ...scrollProps.style } : style}
      // Isolated like a masked scroller: what floats inside it stays under the
      // fade, and under what floats over the page.
      className={cn("scrollbar-pane-inset min-h-0 flex-1 overflow-y-auto [scrollbar-gutter:stable]", beside && "isolate", className)}
    />
  );
  if (!beside) return scroller;
  return (
    <div className="relative isolate flex min-h-0 flex-1 flex-col">
      {scroller}
      {fade && <ScrollFadeEdges edges={edges} from={fadeFrom} className="h-(--page-scroll-fade)" />}
    </div>
  );
}
