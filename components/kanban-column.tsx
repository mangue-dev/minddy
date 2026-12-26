"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import { Add01Icon } from "@hugeicons/core-free-icons";
import { memo, useCallback, useRef } from "react";
import { useAppRouter } from "@/lib/use-app-router";
import { useDroppable } from "@dnd-kit/core";
import { cn } from "@/lib/utils";
import { BOARD_COLUMN_CLASS } from "@/lib/board-layout";
import type { DropPreview } from "@/lib/board-drag";
import {
  type BoardLandingPreview,
  useRevealDropIndicator,
} from "@/components/board-drop-indicator";
import { useTranslations } from "next-intl";
import type { StatusMeta, IssueStatus } from "@/lib/issue-constants";
import type { Issue, IssueRelationType, IssueUpdateInput } from "@/lib/types";
import type { BoardProject } from "@/lib/board-projects";
import { useScrollFade } from "@/lib/use-scroll-fade";
import { ScrollFadeEdges } from "@/components/scroll-fade-edges";
import { BoardWindowedItems } from "@/components/board-windowed-items";
import { IssueCard } from "@/components/issue-card";
import { StatusIndicator } from "@/components/issue-indicators";
import type { ChipRelation } from "@/components/relation-chips";
import type { RelationKinds } from "@/lib/use-relation-mutations";
import type { ContextMenuAction } from "@/components/issue-context-menu";

/** A card's project, as the board resolves it for the viewer. */
export interface BoardCardProject extends BoardProject {
  canWrite: boolean;
  /** Read lazily when the relation picker opens or a prompt is copied. */
  getCandidateIssues: () => Issue[] | undefined;
}

const UNKNOWN_PROJECT: BoardCardProject = {
  id: "",
  key: "",
  members: new Map(),
  categories: new Map(),
  objectives: new Map(),
  canWrite: false,
  getCandidateIssues: () => undefined,
};

/**
 * ⚠ Memoized (MIN-316): the board used to re-render every column, and so every
 * card, on any of its renders. Its props must stay stable for that to hold.
 */
export const KanbanColumn = memo(function KanbanColumn({
  status,
  issues,
  issueMap,
  relationsByIssue,
  projects,
  onOpenIssue,
  onOpenIssueById,
  onOpenPlan,
  onCreateIssue,
  onUpdateIssue,
  onSetCategories,
  onAddRelation,
  onRemoveRelation,
  onDeleteIssue,
  buildMenuActions,
  currentCycleId,
  selectedIds,
  activeId,
  draggingIds,
  dropPreview,
  landingPreview,
  onSelect,
}: {
  status: StatusMeta;
  issues: Issue[];
  /** Every board issue by id — resolves a sub-issue's parent. */
  issueMap: Map<string, Issue>;
  /** Resolved relation chips per issue id (MIN-25). */
  relationsByIssue: Map<string, ChipRelation[]>;
  /** Each card's project, by `issue.project_id`. */
  projects: ReadonlyMap<string, BoardCardProject>;
  onOpenIssue: (issue: Issue) => void;
  onOpenIssueById?: (issueId: string) => void;
  onOpenPlan: (issue: Issue) => void;
  /** Absent → the column has no "new issue" slot. */
  onCreateIssue?: (status: IssueStatus) => void;
  onUpdateIssue: (issueId: string, patch: IssueUpdateInput) => void;
  onSetCategories: (issueId: string, ids: string[]) => void;
  onAddRelation?: (
    sourceId: string,
    type: IssueRelationType,
    targetId: string,
    kinds?: RelationKinds,
  ) => void;
  onRemoveRelation?: (relationId: string) => void;
  /** Trash from right-clicking a card (absent → the entry disappears). */
  onDeleteIssue?: (issueId: string) => Promise<boolean>;
  /** Per-issue extra right-click actions (cycle add/remove — MIN-32). */
  buildMenuActions?: (issue: Issue) => ContextMenuAction[];
  /** My current cycle's id — its cards show the blue cycle icon. */
  currentCycleId?: string | null;
  selectedIds: Set<string>;
  /** The card held at the pointer: its row stays mounted while it scrolls away. */
  activeId?: string | null;
  /** The issues the current drag carries — dimmed like the dragged card, so
      the bundle's content shows. */
  draggingIds?: Set<string>;
  /** The drop mark, when dragging is aimed at THIS column. */
  dropPreview?: DropPreview;
  /** The reserved destination slot while the overlay is landing. */
  landingPreview?: BoardLandingPreview;
  /** Offered only on the cards of projects the viewer may edit (MIN-693). */
  onSelect?: (issueId: string) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: status.value });
  const { ref: fadeRef, scrollProps, edges } = useScrollFade<HTMLDivElement>();
  const router = useAppRouter();
  const t = useTranslations("Board");
  const ts = useTranslations("Status");

  // dnd-kit needs the droppable node; useScrollFade needs it to measure scroll;
  // the drop mark is scrolled there when it falls out of the field of vision.
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const setScrollRef = useCallback(
    (node: HTMLDivElement | null) => {
      scrollerRef.current = node;
      setNodeRef(node);
      fadeRef(node);
    },
    [setNodeRef, fadeRef],
  );
  useRevealDropIndicator(scrollerRef, dropPreview);
  const landingHere = landingPreview?.status === status.value;
  const displayedCount = landingPreview
    ? issues.filter((issue) => !landingPreview.activeIds.has(issue.id)).length +
      (landingHere ? landingPreview.activeIds.size : 0)
    : issues.length;

  return (
    <div className={cn("flex flex-col", BOARD_COLUMN_CLASS)}>
      <div className="relative z-30 mb-2 flex items-center gap-2 bg-background px-1">
        <StatusIndicator status={status.value} className="size-4" />
        <h2 className="text-sm font-semibold">{ts(status.value)}</h2>
        <span className="relative top-px text-xs text-muted-foreground">
          {displayedCount}
        </span>
      </div>

      {/* Draw the edge fade beside the scroller. A mask on the scrolling
          container would be recomposited every frame (MIN-319). */}
      <div
        className={cn(
          "relative flex min-h-0 flex-1 flex-col rounded-xl",
          // Highlight the destination column. Hovering a card does not set the
          // column's `isOver`, which previously made the background flicker.
          //
          // Keep the rounded background on this wrapper, not the scroller. A
          // rounded scrolling container clips the drop marker in its corner
          // arcs when the marker is at the top (PR 66).
          (dropPreview || landingHere || isOver) && "bg-muted/50",
        )}
      >
        <div
          ref={setScrollRef}
          data-board-column-scroller
          data-board-column-status={status.value}
          onScroll={scrollProps.onScroll}
          // Layout, style and paint containment: a card that changes or moves
          // during a drag relays out this column only, not the whole board.
          // The scroller already clips its content, so paint containment
          // hides nothing more; the drag overlay renders outside the columns.
          className="no-scrollbar flex min-h-24 flex-1 flex-col gap-2 overflow-y-auto p-2 [contain:layout_style_paint] max-sm:px-1"
        >
          <BoardWindowedItems
            issues={issues}
            status={status.value}
            scrollerRef={scrollerRef}
            activeId={activeId}
            dropPreview={dropPreview}
            landingPreview={landingPreview}
            renderIssue={(issue, onInteractionChange) => {
              const project = projects.get(issue.project_id) ?? UNKNOWN_PROJECT;
              const parent = issue.parent_id
                ? (issueMap.get(issue.parent_id) ?? null)
                : null;
              return (
                <IssueCard
                  onInteractionChange={onInteractionChange}
                  onNavigate={router.push}
                  issue={issue}
                  projectId={issue.project_id}
                  projectKey={project.key}
                  project={project.chip}
                  memberMap={project.members}
                  categoryMap={project.categories}
                  objectiveMap={project.objectives}
                  parent={parent}
                  relations={relationsByIssue.get(issue.id)}
                  getCandidateIssues={project.getCandidateIssues}
                  onOpenRelated={onOpenIssueById}
                  onAddRelation={onAddRelation}
                  onRemoveRelation={onRemoveRelation}
                  onOpenPlan={onOpenPlan}
                  onOpenIssue={onOpenIssue}
                  onUpdateIssue={onUpdateIssue}
                  onSetCategories={onSetCategories}
                  onDelete={onDeleteIssue}
                  selected={selectedIds.has(issue.id)}
                  dragging={draggingIds?.has(issue.id)}
                  landingOutOfFlow={
                    landingPreview?.activeIds.has(issue.id) ? true : undefined
                  }
                  onSelect={project.canWrite ? onSelect : undefined}
                  buildMenuActions={buildMenuActions}
                  inCurrentCycle={
                    !!currentCycleId && issue.cycle_id === currentCycleId
                  }
                />
              );
            }}
          />

          {onCreateIssue && (
            <button
              type="button"
              onClick={() => onCreateIssue(status.value)}
              className="flex w-full shrink-0 items-center justify-center gap-1.5 rounded-2xl border border-dashed border-border py-6 text-sm font-medium text-muted-foreground transition-colors hover:border-foreground/30 hover:bg-muted/40 hover:text-foreground"
            >
              <HugeiconsIcon icon={Add01Icon} className="size-4" />
              {t("newIssue")}
            </button>
          )}
        </div>
        <ScrollFadeEdges edges={edges} className="z-30" />
      </div>
    </div>
  );
}, sameKanbanColumnProps);

function sameRelations(
  previous: ChipRelation[] | undefined,
  current: ChipRelation[] | undefined,
) {
  if (previous === current) return true;
  if (!previous || !current || previous.length !== current.length) return false;
  return previous.every((relation, index) => {
    const next = current[index];
    return (
      relation.id === next.id &&
      relation.relation === next.relation &&
      relation.otherId === next.otherId &&
      relation.otherNumber === next.otherNumber &&
      relation.resolved === next.resolved
    );
  });
}

type ComparableKanbanColumnProps = {
  issues: Issue[];
  issueMap: Map<string, Issue>;
  relationsByIssue: Map<string, ChipRelation[]>;
};

function sameKanbanColumnProps(
  previous: ComparableKanbanColumnProps,
  current: ComparableKanbanColumnProps,
) {
  const before = previous as unknown as Record<string, unknown>;
  const after = current as unknown as Record<string, unknown>;
  for (const key of Object.keys(before)) {
    if (key === "issueMap" || key === "relationsByIssue") continue;
    if (before[key] !== after[key]) return false;
  }
  for (const issue of current.issues) {
    const parentId = issue.parent_id;
    if (
      parentId &&
      previous.issueMap.get(parentId)?.number !==
        current.issueMap.get(parentId)?.number
    ) {
      return false;
    }
    if (
      !sameRelations(
        previous.relationsByIssue.get(issue.id),
        current.relationsByIssue.get(issue.id),
      )
    ) {
      return false;
    }
  }
  return true;
}
