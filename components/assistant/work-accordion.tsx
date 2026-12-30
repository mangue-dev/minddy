"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowDown01Icon } from "@hugeicons/core-free-icons";
import { memo, useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { PreviewHoldContext } from "@/components/preview-hold";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { clockParts } from "@/lib/clock-parts";
import { transitions } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * This device's clock, every second while `running`. It is right from the
 * first render: next-intl's `useNow` starts each mount from the instant the
 * page was served, so a timer mounted again mid-turn (the message sent, then
 * its echo) read one second until the next tick.
 */
function useSecondsClock(running: boolean): number {
  const [now, setNow] = useState(() => Date.now());
  // Before the paint: a turn that resumes never shows the instant it paused at.
  useLayoutEffect(() => {
    if (!running) return;
    const tick = () => setNow(Date.now());
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [running]);
  return now;
}

/**
 * Shared turn accordion for the assistant and agent feeds. Active turns stay open
 * with a live timer; completed turns close unless they contain a live credential.
 * Keep its key stable so completion animates without remounting the work.
 */
export function WorkAccordion({
  startedAt,
  endedAt,
  active,
  empty = false,
  revealKey,
  children,
}: {
  /** ISO — start of the round. */
  startedAt: string;
  /** ISO — end of the turn; `null` while it is working. */
  endedAt: string | null;
  active: boolean;
  /** No work to unfold: the time shows alone. */
  empty?: boolean;
  /** Keep newly received one-time credentials visible when the turn finishes. */
  revealKey?: string;
  children: ReactNode;
}) {
  const t = useTranslations("Agent");

  // Open by default as long as it WORKS; closes automatically when
  // work transition → completed, while remaining foldable by hand.
  // A turn that RESUMES after a pause (an answered ask_user re-activates the
  // same instance) unfolds again, so the reader keeps following the work.
  const [open, setOpen] = useState(active || Boolean(revealKey));
  const wasActive = useRef(active);
  useEffect(() => {
    if (wasActive.current && !active && !revealKey) setOpen(false);
    if (!wasActive.current && active) setOpen(true);
    if (revealKey) setOpen(true);
    wasActive.current = active;
  }, [active, revealKey]);

  // Chrono: live count (1 s tick) while active, otherwise fixed duration.
  const now = useSecondsClock(active);
  const startMs = Date.parse(startedAt);
  // The count never goes back: a start that moves later (a message echoed
  // after it was shown) keeps the earliest one this turn had.
  const [earliest, setEarliest] = useState(startMs);
  if (!Number.isNaN(startMs) && !(earliest <= startMs)) setEarliest(startMs);
  const known = Number.isNaN(earliest) ? startMs : Math.min(earliest, startMs);
  const safeStart = Number.isNaN(known) ? now : known;
  const ms = active
    ? Math.max(0, now - safeStart)
    : Math.max(0, Date.parse(endedAt ?? startedAt) - safeStart);
  const totalSec = Math.max(1, Math.round(ms / 1000));
  const { hours, minutes, seconds } = clockParts(totalSec);
  const label = active
    ? hours > 0
      ? t("workingSinceHours", { hours, minutes })
      : minutes > 0
        ? t("workingSinceMinutes", { minutes, seconds })
        : t("workingSinceSeconds", { seconds })
    : hours > 0
      ? t("workedForHours", { hours, minutes })
      : minutes > 0
        ? t("workedForMinutes", { minutes, seconds })
        : t("workedForSeconds", { seconds });

  return (
    <Collapsible open={open} onOpenChange={active ? undefined : setOpen}>
      {/* Body size, greyed like the action lines (MIN-918), and like them it
          darkens on hover. Only its text and chevron are the toggle, so the
          row does not darken when the pointer is elsewhere on it. */}
      {active || empty ? (
        <div className="flex w-full min-w-0 items-center pb-2.5 text-sm text-muted-foreground">
          <span className={cn("min-w-0 truncate", active && "text-shimmer")}>{label}</span>
        </div>
      ) : (
        <CollapsibleTrigger className="group flex w-fit max-w-full min-w-0 items-center gap-1.5 pb-2.5 text-sm text-muted-foreground outline-hidden transition-colors hover:text-foreground">
          <span className="min-w-0 truncate">{label}</span>
          <HugeiconsIcon icon={ArrowDown01Icon} className="size-3.5 shrink-0 transition-transform group-data-[state=open]:rotate-180" />
        </CollapsibleTrigger>
      )}
      {/* Full-width fixed border under the toggle: separates the indicator from the
 messages. Always visible (open as closed), it does not move —
 the content animates below. */}
      <div className="border-t border-border" />
      <CollapsibleContent>
        <div className="flex flex-col gap-4 not-empty:pt-4">{children}</div>
      </CollapsibleContent>
    </Collapsible>
  );
}

interface TurnLayoutProps {
  work: ReactNode | null;
  children: ReactNode;
}

/**
 * One turn: its work, then its answer. The work shows for as long as the turn
 * runs, even when all there is so far is the answer being written, so nothing
 * above that text comes and goes. A turn that ends on a one-line reply without
 * any work lets its header leave gradually.
 *
 * The space between the two is the one the accordion puts between its own
 * lines: text that turns out to introduce more work joins it without moving.
 *
 * While a preview opened from the turn is on screen, the turn stays as it was:
 * its work would fold or regroup and close the preview with it (MIN-1397). It
 * catches up as soon as the preview has closed.
 */
export function TurnLayout(props: TurnLayoutProps) {
  const [previews, setPreviews] = useState(0);
  const hold = useCallback(() => {
    setPreviews((count) => count + 1);
    return () => setPreviews((count) => count - 1);
  }, []);
  return (
    <PreviewHoldContext.Provider value={hold}>
      <TurnContent {...props} held={previews > 0} />
    </PreviewHoldContext.Provider>
  );
}

const TurnContent = memo(function TurnContent({ work, children }: TurnLayoutProps & { held: boolean }) {
  const reducedMotion = useReducedMotion();
  return (
    <div className="flex flex-col gap-4">
      <AnimatePresence initial={false}>
        {work ? (
          <motion.div
            key="work"
            // The margin takes the gap below with it.
            exit={{ height: 0, opacity: 0, marginBottom: -16, overflow: "hidden" }}
            transition={reducedMotion ? { duration: 0 } : transitions.shell}
          >
            {work}
          </motion.div>
        ) : null}
      </AnimatePresence>
      {children}
    </div>
  );
}, (_before, after) => after.held);
