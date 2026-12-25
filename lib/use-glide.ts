"use client";

import { useLayoutEffect, type RefObject } from "react";

const GLIDE_MS = 240;

/**
 * Makes an element that sits under growing content slide to its new place
 * instead of dropping a line at a time. The page is laid out as usual: only
 * the drawing lags, so nothing is measured or moved around it. A move that
 * starts during another adds to it.
 */
export function useGlide(ref: RefObject<HTMLElement | null>): void {
  useLayoutEffect(() => {
    const element = ref.current;
    const parent = element?.parentElement;
    if (!element || !parent || typeof ResizeObserver === "undefined") return;
    let top = element.offsetTop;
    // Heard after the layout and before the paint: the new place never shows first.
    const observer = new ResizeObserver(() => {
      const moved = element.offsetTop - top;
      top = element.offsetTop;
      if (moved === 0 || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      element.animate(
        [{ transform: `translateY(${-moved}px)` }, { transform: "translateY(0)" }],
        { duration: GLIDE_MS, easing: "cubic-bezier(0.32, 0.72, 0, 1)", composite: "add" },
      );
    });
    observer.observe(parent);
    return () => observer.disconnect();
  }, [ref]);
}
