"use client";

import { useEffect, useRef } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { useScrollFade } from "@/lib/use-scroll-fade";
import { cn } from "@/lib/utils";

/**
 * The replies the agent offers once its turn ended (MIN-1302), over the
 * composer: in the thread, a long answer would leave them out of view. They
 * hold on one line that scrolls sideways, faded on the side that hides some,
 * so the composer never moves with their number. A click sends the text as it
 * reads: nothing in it is cut, so the person knows what they say. With Shift
 * held, it goes into the composer instead, to be changed before it is sent.
 */
export function CodeNextReplies({ replies, onPick, onEdit }: {
  replies: readonly string[];
  onPick: (reply: string) => void;
  onEdit: (reply: string) => void;
}) {
  const t = useTranslations("CodeAgent");
  const { ref, scrollProps } = useScrollFade<HTMLUListElement>("x");
  const list = useRef<HTMLUListElement | null>(null);

  // A mouse has no sideways wheel: over the line, its vertical one scrolls it.
  // At either end the gesture goes on to the thread, as anywhere around the composer.
  useEffect(() => {
    const node = list.current;
    if (!node) return;
    const onWheel = (event: WheelEvent) => {
      if (event.ctrlKey || event.shiftKey || event.deltaMode !== WheelEvent.DOM_DELTA_PIXEL && event.deltaMode !== WheelEvent.DOM_DELTA_LINE) return;
      if (Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return;
      const before = node.scrollLeft;
      node.scrollLeft += event.deltaY * (event.deltaMode === WheelEvent.DOM_DELTA_LINE ? 16 : 1);
      if (node.scrollLeft !== before) event.preventDefault();
    };
    node.addEventListener("wheel", onWheel, { passive: false });
    return () => node.removeEventListener("wheel", onWheel);
  }, []);

  return (
    <ul
      ref={(node) => {
        list.current = node;
        ref(node);
      }}
      aria-label={t("nextReplies")}
      {...scrollProps}
      className={cn("no-scrollbar flex gap-2 overflow-x-auto overscroll-x-contain")}
    >
      {replies.map((reply) => (
        <li key={reply} className="shrink-0">
          <Button
            type="button"
            variant="outline"
            className="rounded-full font-normal"
            // A reply reached with the keyboard comes fully into view.
            onFocus={(event) => event.currentTarget.scrollIntoView({ block: "nearest", inline: "nearest" })}
            onClick={(event) => (event.shiftKey ? onEdit : onPick)(reply)}
          >
            {reply}
          </Button>
        </li>
      ))}
    </ul>
  );
}
