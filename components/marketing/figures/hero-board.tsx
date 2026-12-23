"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode, type RefObject } from "react";
import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import { GitBranchIcon, GitMergeIcon, GitPullRequestIcon } from "@hugeicons/core-free-icons";
import { SmartFillAvatar } from "@/components/actor-avatars";
import { IssueCardAssigneeAvatar, IssueCardFace } from "@/components/issue-card-face";
import { SmartFillSweep } from "@/components/smart-fill-sweep";
import type { IssueStatus } from "@/lib/issue-constants";
import type { IssueCardCategory, IssueCardIssue } from "@/lib/types";
import { cn } from "@/lib/utils";
import { MotionPauseButton, useLandingMotionPaused } from "../motion-pause";
import { AppWindow, type WindowTab } from "./app-window";
import { ColumnShell } from "./board-column";
import { CreateDialog } from "./create-dialog";
import { MEMBER_MAP, PEOPLE, PROJECT_KEY, cardIssue, type Person } from "./figure-data";

/**
 * The hero's picture: one issue on Aurora's board, from the sentence that
 * creates it to the merge that completes it. Someone types a problem, Smart
 * Fill writes the title and the properties under the app's own sweep
 * (MIN-1032), then the card changes column with its branch and its pull
 * request, as `resolveForgeWorkStatus` moves a real one (MIN-1037).
 *
 * A window on wide screens; on a phone, the columns alone, which slide to keep
 * the card in view. Reduced motion shows the board once, with the pull request
 * under review.
 */

export type HeroIssue = {
  number: number;
  pullRequest: number;
  description: string;
  title: string;
  fields: Pick<IssueCardIssue, "priority" | "effort" | "category_ids">;
  assignee: Person;
};

type Phase = "typing" | "created" | "filled" | "assigned" | "in_progress" | "in_review" | "done" | "leaving";

/** What follows each phase, and how long the phase lasts. `filled` holds the sweep. */
const STEPS: Record<Exclude<Phase, "typing">, { next: Phase; ms: number }> = {
  created: { next: "filled", ms: 1200 },
  filled: { next: "assigned", ms: 2000 },
  assigned: { next: "in_progress", ms: 1800 },
  in_progress: { next: "in_review", ms: 2200 },
  in_review: { next: "done", ms: 2400 },
  done: { next: "leaving", ms: 3400 },
  leaving: { next: "typing", ms: 500 },
};

const CHAR_MS = 32;
const TYPING_HOLD_MS = 700;
const MOVE_MS = 750;

const COLUMNS = ["todo", "in_progress", "in_review", "done"] as const satisfies readonly IssueStatus[];
type Column = (typeof COLUMNS)[number];

/** The other issues of each column, rendered by the server. */
export type HeroColumns = Record<Column, { count: number; cards: ReactNode }>;
/** The figure's own words, passed down: the landing's namespace stays on the server. */
export type HeroLabels = Record<"alt" | "branch" | "opened" | "merged", string>;

function columnOf(phase: Phase): Column {
  if (phase === "in_progress" || phase === "in_review" || phase === "done") return phase;
  return phase === "leaving" ? "done" : "todo";
}

const REDUCED = "(prefers-reduced-motion: reduce)";
function watchMotion(notify: () => void) {
  const query = window.matchMedia(REDUCED);
  query.addEventListener("change", notify);
  return () => query.removeEventListener("change", notify);
}

/** The sentence, one letter at a time. It keeps its own clock, so a letter does not render the board again. */
function TypedText({ text, running, onDone }: { text: string; running: boolean; onDone: () => void }) {
  const [typed, setTyped] = useState(0);
  const done = typed >= text.length;
  useEffect(() => {
    if (!running) return;
    const timer = window.setTimeout(() => (done ? onDone() : setTyped(typed + 1)), done ? TYPING_HOLD_MS : CHAR_MS);
    return () => window.clearTimeout(timer);
  }, [done, onDone, running, typed]);
  return (
    <>
      {text.slice(0, typed)}
      <span className="ml-px inline-block h-[1.1em] w-px translate-y-[0.2em] animate-pulse bg-foreground motion-reduce:animate-none" />
    </>
  );
}

/** Where a card sits in the board, whatever the transforms in progress. */
function placeIn(board: HTMLElement, card: HTMLElement) {
  let x = 0;
  let y = 0;
  for (let node: HTMLElement | null = card; node && node !== board; node = node.offsetParent as HTMLElement | null) {
    x += node.offsetLeft;
    y += node.offsetTop;
  }
  return { x, y };
}

/** Cards glide from their previous place to the new one each time `phase` moves them. */
function useCardMoves(board: RefObject<HTMLDivElement | null>, phase: Phase) {
  const places = useRef(new Map<string, { x: number; y: number }>());
  useLayoutEffect(() => {
    if (!board.current) return;
    const still = window.matchMedia(REDUCED).matches;
    const next = new Map<string, { x: number; y: number }>();
    for (const card of board.current.querySelectorAll<HTMLElement>("[data-card]")) {
      const id = card.dataset.card ?? "";
      const place = placeIn(board.current, card);
      const before = places.current.get(id);
      next.set(id, place);
      if (still || !before || (before.x === place.x && before.y === place.y)) continue;
      card.animate(
        [{ translate: `${before.x - place.x}px ${before.y - place.y}px` }, { translate: "0px 0px" }],
        { duration: MOVE_MS, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
      );
    }
    places.current = next;
  }, [board, phase]);
}

/** What just changed the card, over its corner for a moment. */
function EventPill({ icon, children }: { icon: ReactNode; children: string }) {
  return (
    <span className="absolute -top-3.5 right-3 z-10 flex animate-in items-center gap-1.5 rounded-full bg-foreground py-0.5 pr-2.5 pl-0.5 text-xs font-medium whitespace-nowrap text-background shadow-lg fade-in-0 slide-in-from-bottom-1.5 motion-reduce:animate-none">
      <span className="flex size-5 items-center justify-center rounded-full bg-background text-foreground">{icon}</span>
      {children}
    </span>
  );
}

function BoardStage({ phase, card, columns, columnClassName, className }: { phase: Phase; card: ReactNode; columns: HeroColumns; columnClassName: string; className?: string }) {
  const board = useRef<HTMLDivElement>(null);
  const column = columnOf(phase);
  useCardMoves(board, phase);
  const shown = phase !== "typing";
  return (
    <div ref={board} className={cn("relative flex", className)}>
      {COLUMNS.map((status) => (
        <ColumnShell key={status} status={status} count={columns[status].count + (shown && status === column ? 1 : 0)} className={columnClassName}>
          {shown && status === column ? card : null}
          {columns[status].cards}
        </ColumnShell>
      ))}
    </div>
  );
}

export function HeroBoard({ issues, categories, columns, labels, tabs, views }: {
  issues: HeroIssue[];
  categories: Map<string, IssueCardCategory>;
  columns: HeroColumns;
  labels: HeroLabels;
  tabs: WindowTab[];
  /** The bar of views above the columns. */
  views: ReactNode;
}) {
  const tField = useTranslations("Field");
  const reduced = useSyncExternalStore(watchMotion, () => window.matchMedia(REDUCED).matches, () => false);
  const paused = useLandingMotionPaused();
  const box = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [index, setIndex] = useState(0);
  const [current, setPhase] = useState<Phase>("typing");
  const [swept, setSwept] = useState(false);
  const issue = issues[index];
  const phase: Phase = reduced ? "in_review" : current;
  const running = visible && !paused && !reduced;

  useEffect(() => {
    if (!box.current) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.3 });
    observer.observe(box.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!running || current === "typing") return;
    const { next, ms } = STEPS[current];
    const timer = window.setTimeout(() => {
      if (next === "typing") {
        setIndex((index + 1) % issues.length);
        setSwept(false);
      }
      setPhase(next);
    }, ms);
    return () => window.clearTimeout(timer);
  }, [current, index, issues.length, running]);

  const card = useMemo(() => {
    const assigned = phase !== "typing" && phase !== "created" && phase !== "filled";
    const status = columnOf(phase);
    const pullRequest = status === "in_review" ? "open" : status === "done" ? "merged" : null;
    const face = (filled: boolean) => (
      <IssueCardFace
        issue={cardIssue({
          number: issue.number,
          // Until Smart Fill has written the title, the card shows the
          // description, muted, as the app does.
          title: filled ? issue.title : "",
          status,
          priority: "none",
          ...(filled ? issue.fields : {}),
          assignee: assigned ? issue.assignee : undefined,
        })}
        description={filled ? null : issue.description}
        projectKey={PROJECT_KEY}
        memberMap={MEMBER_MAP}
        categoryMap={categories}
        pr={pullRequest ? { prId: "figure", prNumber: issue.pullRequest, state: pullRequest } : null}
        slots={{
          assignee: (
            <IssueCardAssigneeAvatar assignee={assigned ? (MEMBER_MAP.get(issue.assignee) ?? null) : null} smartAssign emptyLabel={tField("smartAssign")} />
          ),
        }}
      />
    );
    const smartFill = <SmartFillAvatar className="size-5" />;
    const events: Partial<Record<Phase, { icon: ReactNode; label: string }>> = {
      filled: { icon: smartFill, label: "Smart Fill" },
      assigned: { icon: smartFill, label: `Smart Fill → ${PEOPLE[issue.assignee].name}` },
      in_progress: { icon: <HugeiconsIcon icon={GitBranchIcon} className="size-3" />, label: labels.branch },
      in_review: { icon: <HugeiconsIcon icon={GitPullRequestIcon} className="size-3" />, label: labels.opened },
      done: { icon: <HugeiconsIcon icon={GitMergeIcon} className="size-3" />, label: labels.merged },
    };
    const event = events[phase];
    return (
      <div
        key={issue.number}
        data-card={issue.number}
        className={cn(
          "relative z-10 rounded-2xl text-foreground transition-opacity duration-500",
          phase === "created" && "animate-in duration-300 fade-in-0 slide-in-from-top-1.5 motion-reduce:animate-none",
          phase === "leaving" && "opacity-0",
        )}
      >
        {phase === "filled" && !swept ? (
          <SmartFillSweep revealing placeholder={face(false)} onDone={() => setSwept(true)}>{face(true)}</SmartFillSweep>
        ) : (
          face(phase !== "created")
        )}
        {event && <EventPill key={phase} icon={event.icon}>{event.label}</EventPill>}
      </div>
    );
  }, [categories, issue, labels, phase, swept, tField]);

  const dialog = (className: string) =>
    phase === "typing" && (
      <div className="absolute inset-0 z-20 animate-in bg-background/70 duration-300 fade-in-0 motion-reduce:animate-none">
        <CreateDialog number={issue.number} status="todo" className={className}>
          <TypedText key={index} text={issue.description} running={running} onDone={() => setPhase("created")} />
        </CreateDialog>
      </div>
    );

  return (
    <div ref={box} className="relative">
      <div role="img" aria-label={labels.alt}>
        <div aria-hidden className="select-none md:text-left">
          <AppWindow rail="home" sidebarHidden tabs={tabs} className="mx-auto hidden h-[640px] w-full max-w-[1220px] rounded-b-none border-b-0 md:flex">
            <div className="relative flex min-w-0 flex-1 flex-col">
              {views}
              <BoardStage phase={phase} card={card} columns={columns} className="gap-1 px-3 pt-3" columnClassName="w-[320px] xl:w-auto xl:min-w-0 xl:flex-1" />
              {dialog("absolute top-[88px] left-1/2 w-[calc(100%-6rem)] max-w-2xl -translate-x-1/2")}
            </div>
          </AppWindow>
          <div className="relative mx-[17px] h-[430px] overflow-hidden rounded-t-[28px] border border-b-0 border-foreground/10 bg-background text-foreground md:hidden">
            <BoardStage
              phase={phase}
              card={card}
              columns={columns}
              className={cn(
                "gap-4 px-4 pt-5 transition-transform duration-[750ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
                // One column (270 px) and its gap at a time.
                { todo: "", in_progress: "-translate-x-[286px]", in_review: "-translate-x-[572px]", done: "-translate-x-[858px]" }[columnOf(phase)],
              )}
              columnClassName="w-[270px]"
            />
            {dialog("absolute inset-x-3 top-8")}
          </div>
        </div>
      </div>
      <MotionPauseButton className="absolute right-[29px] bottom-44 z-10 md:right-6 md:bottom-60 xl:right-[calc(50%-586px)]" />
    </div>
  );
}
