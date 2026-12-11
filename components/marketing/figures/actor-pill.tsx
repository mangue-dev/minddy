"use client";

import type { ReactNode } from "react";
import { motion } from "framer-motion";

/** The pill a figure's card wears for a moment: who acted, and what they did. */
export function ActorPill({ avatar, children }: { avatar: ReactNode; children: ReactNode }) {
  return (
    <motion.span
      initial={{ opacity: 0, y: 6, scale: 0.9 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.3, ease: "easeOut" }}
      className="absolute -top-3.5 right-3 z-10 flex items-center gap-1.5 rounded-full bg-foreground py-0.5 pr-2.5 pl-0.5 text-xs font-medium whitespace-nowrap text-background shadow-lg"
    >
      <span className="flex size-5 items-center justify-center rounded-full bg-background text-foreground">{avatar}</span>
      {children}
    </motion.span>
  );
}

/** The lavender edge of a card that just changed: its own border, twice as thick. */
export const FRESH_CARD =
  "[&>[data-card-surface]]:border-primary/55 [&>[data-card-surface]]:shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--primary)_55%,transparent)]";
