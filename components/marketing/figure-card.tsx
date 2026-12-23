import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { BAND_TONES, type BandTone } from "./card-tones";

/** An illustration on a flat card that cuts it, with its title and sentence underneath. */
export function FigureCard({ tone, title, body, figure, className }: {
  tone: BandTone;
  title: string;
  body: string;
  figure: ReactNode;
  className?: string;
}) {
  return (
    <li className={cn("min-w-0", className)}>
      <div aria-hidden inert className={cn("h-[330px] overflow-hidden rounded-[32px] select-none lg:h-[400px]", BAND_TONES[tone])}>{figure}</div>
      <h3 className="mt-5 text-xl font-medium tracking-[-0.03em] lg:text-[22px]">{title}</h3>
      <p className="mt-1.5 max-w-[34em] text-base leading-normal text-pretty text-muted-foreground lg:text-[17px]">{body}</p>
    </li>
  );
}

/** Three figure cards on a row, or cards that span more of it (`className` on the card). */
export function FigureCards({ className, children }: { className?: string; children: ReactNode }) {
  return <ul className={cn("grid gap-11 md:grid-cols-3 md:gap-6", className)}>{children}</ul>;
}
