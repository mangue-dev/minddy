import type { ReactNode } from "react";
import type { ComparisonFigureKind } from "@/lib/comparisons";
import { cn } from "@/lib/utils";
import { BAND_TONES, type BandTone } from "./card-tones";
import { AppWindow } from "./figures/app-window";
import { BoardColumn, BoardViews, useAuroraCards } from "./figures/board";
import { IssueHistory } from "./figures/issue-history";
import { DatabasePage, WikiFigure } from "./figures/project-page";
import { PullRequestPage } from "./figures/pull-request";
import { SmartFillFigure } from "./figures/smart-fill";
import { useTabs } from "./figures/steps";
import { StatusRules } from "./status-rules";

function Board() {
  const { todo, inProgress, inReview, done } = useAuroraCards();
  const tabs = useTabs();
  const columns = [
    { status: "todo", count: 8, cards: todo },
    { status: "in_progress", count: 3, cards: inProgress },
    { status: "in_review", count: 2, cards: inReview },
    { status: "done", count: 24, cards: done },
  ] as const;
  return (
    <>
      <AppWindow rail="home" sidebarHidden tabs={[{ ...tabs.board, active: true }, tabs.agents]} className="mx-auto mt-14 h-[640px] w-[1180px] max-w-[calc(100%-5rem)] max-lg:hidden">
        <div className="flex min-w-0 flex-1 flex-col">
          <BoardViews className="px-3" />
          <div className="flex gap-1 px-3 pt-3">
            {columns.map((column) => <BoardColumn key={column.status} {...column} className="w-[300px] xl:w-auto xl:min-w-0 xl:flex-1" />)}
          </div>
        </div>
      </AppWindow>
      <div className="flex gap-3 pt-6 pl-5 lg:hidden">
        {columns.slice(1, 3).map((column) => <BoardColumn key={column.status} {...column} className="[--card-fill:var(--background)]" />)}
      </div>
    </>
  );
}

const FIGURES: Record<ComparisonFigureKind, { tone: BandTone; height: string; figure: ReactNode }> = {
  board: { tone: "sky", height: "h-[430px] lg:h-[580px]", figure: <Board /> },
  database: { tone: "sky", height: "h-[430px] lg:h-[540px]", figure: <DatabasePage className="mt-8 ml-5 h-full rounded-tl-[20px] lg:mx-15 lg:mt-15 lg:rounded-t-[20px]" /> },
  fill: { tone: "butter", height: "", figure: <SmartFillFigure className="px-6 py-9 lg:grid-cols-2 lg:gap-14 lg:px-15 lg:py-15" /> },
  history: { tone: "lavender", height: "h-[520px] lg:h-[620px]", figure: <IssueHistory className="mx-5 mt-8 h-full rounded-t-[25px] bg-card lg:mx-auto lg:mt-14 lg:w-[640px] lg:px-8 lg:pt-7" /> },
  review: {
    tone: "sage",
    height: "h-[520px] lg:h-[620px]",
    figure: (
      <>
        <PullRequestPage className="mx-15 mt-15 h-[1100px] rounded-t-[20px] max-lg:hidden" />
        <PullRequestPage compact className="mt-8 ml-5 h-full w-[370px] rounded-tl-[20px] pr-8 lg:hidden" />
      </>
    ),
  },
  status: { tone: "sage", height: "", figure: <StatusRules className="m-3.5 lg:mx-auto lg:my-15 lg:max-w-[820px]" /> },
  wiki: { tone: "peach", height: "h-[480px] lg:h-[600px]", figure: <div className="h-full lg:pl-15"><WikiFigure className="w-[1400px]" /></div> },
};

/** minddy itself, on a comparison page. The status table is text; the other pictures are decoration. */
export function ComparisonFigure({ kind, className }: { kind: ComparisonFigureKind; className?: string }) {
  const { tone, height, figure } = FIGURES[kind];
  return (
    <div aria-hidden={kind === "status" ? undefined : true} className={cn("overflow-hidden rounded-[28px] lg:rounded-[40px]", kind !== "status" && "select-none", BAND_TONES[tone], height, className)}>
      {figure}
    </div>
  );
}
