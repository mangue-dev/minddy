"use client";

import { useEffect } from "react";

/**
 * Notes the place at `href` for as long as it is on screen, for Home's quick
 * access. Null notes nothing. Every screen of the app runs this, so the code
 * that reads and ranks the visits is loaded apart, once the page is shown.
 */
export function useRecordVisitedPlace(href: string | null): void {
  useEffect(() => {
    if (href === null) return;
    let stop: (() => void) | undefined;
    let left = false;
    void import("./visited-places").then(({ recordVisitedPlace }) => {
      if (!left) stop = recordVisitedPlace(href);
    }, () => { /* Offline: this visit is not counted. */ });
    return () => {
      left = true;
      stop?.();
    };
  }, [href]);
}
