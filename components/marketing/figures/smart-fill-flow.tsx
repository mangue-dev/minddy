"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import { SmartFillAvatar } from "@/components/actor-avatars";
import { IssueCardAssigneeAvatar, IssueCardFace } from "@/components/issue-card-face";
import { SmartFillSweep } from "@/components/smart-fill-sweep";
import type { IssueCardCategory, IssueCardIssue } from "@/lib/types";
import { cn } from "@/lib/utils";
import { CreateDialog } from "./create-dialog";
import { MEMBER_MAP, PEOPLE, PROJECT_KEY, cardIssue, type Person } from "./figure-data";
import { MotionPauseButton, useLandingMotionPaused } from "../motion-pause";

/**
 * Smart Fill at work, on a loop: someone types a problem in the dialog that
 * creates issues, the issue appears empty, Smart Fill writes its title and
 * properties under the app's own sweep (MIN-1032), then picks who takes it.
 * The card leaves and the dialog comes back with the next example. The card is
 * the app's `IssueCardFace`.
 */

export type FillExample = {
  number: number;
  description: string;
  title: string;
  fields: Pick<IssueCardIssue, "priority" | "effort" | "category_ids">;
  assignee: Person;
};

/** typing → created (empty card) → filled (the sweep) → assigned → leaving. */
type Phase = "typing" | "created" | "filled" | "assigned" | "leaving";

const CHAR_MS = 32;
const TYPING_HOLD_MS = 700;
/** How long each phase lasts once reached; `filled` holds the sweep. */
const PHASE_MS: Record<Exclude<Phase, "typing">, number> = { created: 1400, filled: 2100, assigned: 2400, leaving: 500 };
const NEXT_PHASE = { created: "filled", filled: "assigned", assigned: "leaving" } as const;

function watchMotion(notify: () => void) {
  const query = window.matchMedia("(prefers-reduced-motion: reduce)");
  query.addEventListener("change", notify);
  return () => query.removeEventListener("change", notify);
}

/** What Smart Fill just did, on the card for a moment. */
function FillPill({ children }: { children: string }) {
  return (
    <span className="absolute -top-3.5 right-3 z-10 flex animate-in items-center gap-1.5 rounded-full bg-foreground py-0.5 pr-2.5 pl-0.5 text-xs font-medium whitespace-nowrap text-background shadow-lg fade-in-0 slide-in-from-bottom-1.5 motion-reduce:animate-none">
      <span className="flex size-5 items-center justify-center rounded-full bg-background text-foreground"><SmartFillAvatar className="size-5" /></span>
      {children}
    </span>
  );
}

export function SmartFillFlow({ examples, categories, className }: { examples: FillExample[]; categories: Map<string, IssueCardCategory>; className?: string }) {
  const tField = useTranslations("Field");
  const reduced = useSyncExternalStore(watchMotion, () => window.matchMedia("(prefers-reduced-motion: reduce)").matches, () => false);
  const paused = useLandingMotionPaused();
  const box = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("typing");
  const [typed, setTyped] = useState(0);
  const [swept, setSwept] = useState(false);
  const { number, description, title, fields, assignee } = examples[index];

  useEffect(() => {
    if (!box.current) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.3 });
    observer.observe(box.current);
    return () => observer.disconnect();
  }, []);

  // One timer drives the loop: a letter at a time, then each phase in turn.
  useEffect(() => {
    if (reduced || paused || !visible) return;
    const typing = phase === "typing" && typed < description.length;
    const delay = typing ? CHAR_MS : phase === "typing" ? TYPING_HOLD_MS : PHASE_MS[phase];
    const timer = window.setTimeout(() => {
      if (typing) setTyped(typed + 1);
      else if (phase === "typing") setPhase("created");
      else if (phase !== "leaving") setPhase(NEXT_PHASE[phase]);
      else {
        setIndex((index + 1) % examples.length);
        setTyped(0);
        setSwept(false);
        setPhase("typing");
      }
    }, delay);
    return () => window.clearTimeout(timer);
  }, [description.length, examples.length, index, paused, phase, reduced, typed, visible]);

  // Reduced motion: the first example, filled and assigned.
  const shown: Phase = reduced ? "assigned" : phase;
  const assigned = shown === "assigned" || shown === "leaving";

  const face = (filled: boolean) => (
    <IssueCardFace
      issue={cardIssue({
        number,
        // Until Smart Fill has written the title, the card shows the
        // description, muted, as the app does.
        title: filled ? title : "",
        status: "backlog",
        priority: "none",
        ...(filled ? fields : {}),
        assignee: assigned ? assignee : undefined,
      })}
      description={filled ? null : description}
      projectKey={PROJECT_KEY}
      memberMap={MEMBER_MAP}
      categoryMap={categories}
      slots={{
        assignee: (
          <span key={assigned ? assignee : "none"} className={cn("flex", assigned && "animate-in duration-300 fade-in-0 motion-reduce:animate-none")}>
            <IssueCardAssigneeAvatar assignee={assigned ? (MEMBER_MAP.get(assignee) ?? null) : null} smartAssign emptyLabel={tField("smartAssign")} />
          </span>
        ),
      }}
    />
  );

  return (
    <div ref={box} className={cn("relative flex items-center justify-center text-foreground", className)}>
      {shown === "typing" ? (
        <CreateDialog
          key={`dialog-${index}`}
          number={number}
          pressed={typed >= description.length}
          className="w-full max-w-2xl animate-in duration-300 fade-in-0 slide-in-from-bottom-3"
        >
          {description.slice(0, typed)}
          <span className="ml-px inline-block h-[1.1em] w-px translate-y-[0.2em] animate-pulse bg-foreground" />
        </CreateDialog>
      ) : (
        <div
          key={`card-${index}`}
          className={cn(
            "relative w-[min(100%,24rem)] animate-in transition-[opacity,translate] duration-300 [--card-fill:var(--card)]! fade-in-0 slide-in-from-top-1.5 motion-reduce:animate-none",
            shown === "leaving" && "translate-y-16 opacity-0 duration-500 ease-in",
          )}
        >
          {shown === "filled" && !swept ? (
            <SmartFillSweep revealing placeholder={face(false)} onDone={() => setSwept(true)}>{face(true)}</SmartFillSweep>
          ) : (
            <div className="rounded-2xl">{face(shown !== "created")}</div>
          )}
          {shown !== "leaving" && (
            <FillPill key={assigned ? "assign" : "fill"}>{assigned ? `Smart Fill → ${PEOPLE[assignee].name}` : "Smart Fill"}</FillPill>
          )}
        </div>
      )}
      <MotionPauseButton className="absolute right-4 bottom-4" />
    </div>
  );
}
