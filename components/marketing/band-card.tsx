import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { BAND_TONES, type BandTone } from "./card-tones";

/**
 * A large flat card: its text, and an illustration that may run off one of its
 * sides. `size` sets the title: a card sharing its row, or one that fills it.
 */
export function BandCard({
  id,
  tone,
  title,
  body,
  size = "md",
  action,
  children,
  className,
  textClassName,
  figureClassName,
}: {
  id?: string;
  tone: BandTone | "neutral";
  title: string;
  body: string;
  size?: "md" | "lg" | "xl";
  /** The card's button, under its text. */
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  textClassName?: string;
  figureClassName?: string;
}) {
  return (
    <article
      id={id}
      className={cn(
        "relative scroll-mt-24 overflow-hidden rounded-[28px] lg:rounded-[40px]",
        tone === "neutral" ? "bg-[#f4f4f4] text-muted-foreground dark:bg-[#1c1c1e]" : BAND_TONES[tone],
        className,
      )}
    >
      <div className={cn("p-6 pb-0 lg:p-11 lg:pb-0", textClassName)}>
        <h3
          className={cn(
            "text-[28px] leading-[1.12] font-medium tracking-[-0.04em] text-balance text-foreground",
            size === "md" && "lg:text-[32px]",
            size === "lg" && "lg:text-[clamp(2.25rem,3.05vw,2.75rem)]",
            size === "xl" && "lg:text-[clamp(2.75rem,3.9vw,3.5rem)] lg:leading-[1.07] lg:tracking-[-0.05em]",
          )}
        >
          {title}
        </h3>
        <p className={cn("mt-2.5 text-base leading-normal font-medium text-pretty", size === "md" ? "lg:text-lg" : "lg:mt-6 lg:text-xl")}>{body}</p>
        {action && <div className="mt-6">{action}</div>}
      </div>
      <div aria-hidden className={cn("select-none", figureClassName)}>{children}</div>
    </article>
  );
}
