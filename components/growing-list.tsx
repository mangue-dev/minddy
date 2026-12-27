"use client";

// A long cmdk list that mounts a first batch of rows, then more as its end
// comes near. cmdk walks the rows it finds in the DOM and moves the highlight
// to the first one when the highlighted row unmounts, so its lists cannot
// drop the rows that scroll away, as SectionedRows does; they can grow.

import { useCallback, useEffect, useRef, useState } from "react";
import { scrollerOf } from "@/components/ui/menu-scroll-fade";

/** Rows mounted at first, and added each time the end comes near. */
export const GROWING_LIST_BATCH = 60;
/** How far ahead of the end the next batch mounts. */
const AHEAD = "320px";

/** How many rows to mount. `resetKey` (the query, the open state) starts over
    from the first batch. */
export function useGrowingLimit(resetKey: string) {
  const [grown, setGrown] = useState({ resetKey, limit: GROWING_LIST_BATCH });
  const limit = grown.resetKey === resetKey ? grown.limit : GROWING_LIST_BATCH;
  const grow = useCallback(() => setGrown({ resetKey, limit: limit + GROWING_LIST_BATCH }), [resetKey, limit]);
  return { limit, grow };
}

/** Goes right after the mounted rows while others wait. Key it by the limit,
    so each batch watches its own end. */
export function GrowingListEnd({ onNear }: { onNear: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const latest = useRef(onNear);
  latest.current = onNear;
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) latest.current();
    }, { root: scrollerOf(node), rootMargin: `0px 0px ${AHEAD} 0px` });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return <div ref={ref} aria-hidden className="h-px" />;
}
