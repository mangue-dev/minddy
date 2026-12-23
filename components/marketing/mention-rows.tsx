"use client";

import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";
import { AgentsIcon } from "@/components/agents-icon";
import { CircleIcon, GitPullRequestIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useLandingMotionPaused } from "./motion-pause";

const ROWS = 7;
/** Sequences per row: one passes by in a loop, and the rest must still cover a 2560 px window. The loop in app/globals.css moves by one of them. */
const SEQUENCES = 5;
/** Where the first row starts in the sequence, then how far each row moves on. */
const FIRST_SHIFT = 0.12;
const ROW_SHIFT = 0.37;

const CHIP =
  "flex h-9 shrink-0 items-center gap-[7px] rounded-lg pr-3.5 pl-2.5 text-2xl font-medium tracking-[-0.022em] whitespace-nowrap md:h-[60px] md:gap-3 md:rounded-[14px] md:pr-6 md:pl-[17px] md:text-[40px]";
const ICON = "size-[22px] shrink-0 md:size-[37px]";

/**
 * The bottom of the footer: how minddy works, repeated as the mention pills of
 * its editor. Decoration only: hidden from assistive tech, cut by the window's
 * edges. The rows run without end, one to the left, the next to the right
 * (`.mention-row` in app/globals.css). They stop with the page's pause switch
 * and stay still under `prefers-reduced-motion`.
 */
export function MentionRows({ describe, code, review }: { describe: string; code: string; review: string }) {
  const paused = useLandingMotionPaused();
  return (
    <div className="flex flex-col gap-[9px] md:gap-3.5">
      {Array.from({ length: ROWS }, (_, row) => (
        <div
          key={row}
          className="mention-row flex w-max"
          data-paused={paused || undefined}
          style={{ "--mention-shift": (FIRST_SHIFT + row * ROW_SHIFT) % 1 / SEQUENCES } as CSSProperties}
        >
          {Array.from({ length: SEQUENCES }, (_, index) => (
            // The trailing padding equals the gap, so every sequence has the same width.
            <div key={index} className="flex gap-[9px] pr-[9px] md:gap-3.5 md:pr-3.5">
              <span className={cn(CHIP, "bg-[#e3efff] text-[#0051c7] dark:bg-[#16263d] dark:text-[#8dbcff]")}>
                <HugeiconsIcon icon={CircleIcon} className={ICON} strokeWidth={2.2} />
                {describe}
              </span>
              <span className={cn(CHIP, "bg-[#efeff1] text-[#111111] dark:bg-[#242426] dark:text-[#ededee]")}>
                <AgentsIcon className="h-[21px] w-[26px] shrink-0 md:h-9 md:w-11" />
                {code}
              </span>
              <span className={cn(CHIP, "bg-[#def3e9] text-[#006f38] dark:bg-[#15291f] dark:text-[#7fd3a6]")}>
                <HugeiconsIcon icon={GitPullRequestIcon} className={ICON} strokeWidth={1.8} />
                {review}
              </span>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
