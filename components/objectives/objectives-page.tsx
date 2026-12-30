"use client";

import { expandParam } from "@/lib/ref-registry";
import { objectiveBoardHref, objectiveHref, projectPath } from "@/lib/app-urls";
import { useMobileCollectionState } from "@/lib/mobile-collection-state";

import { HugeiconsIcon } from "@hugeicons/react";
import { Add01Icon, CircleIcon, Delete02Icon, PaintBoardIcon, FilterIcon, Target01Icon, TaskEdit01Icon, UserCircleIcon } from "@hugeicons/core-free-icons";
import { CATEGORY_COLORS, CATEGORY_COLOR_NAMES } from "@/lib/category-colors";
import { useCreateOptional } from "@/lib/create-context";
import { MobileContentHeader } from "@/components/mobile-content-header";
import { ConfirmDeleteDialog } from "@/components/ui/confirm-delete-dialog";
import { OBJECTIVE_TEXT, objectiveTextStyle } from "@/components/objective-label";
import { TRASH_RETENTION_DAYS } from "@/lib/trash-retention";
import type { ContextMenuAction } from "@/components/issue-context-menu";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useAppRouter } from "@/lib/use-app-router";
import { AppTabRouteBoundary, ProjectRouteReady, useAppTabActive, useAppTabRoute } from "@/lib/app-tab-route-context";
import { ListDetailSkeleton } from "@/components/route-skeletons";
import { useOptionalAppTabNavigation } from "@/lib/app-tab-navigation-context";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { Kbd } from "@/components/ui/kbd";
import { useProjectLookup } from "@/lib/use-project-lookup";
import { ProjectUnavailable } from "@/components/project-unavailable";
import { useProjectCapabilities } from "@/lib/use-project-capabilities";
import {
  useAssistantContext,
  useAssistantPanelActions,
} from "@/lib/assistant-panel-context";
import { useNumoAvailable } from "@/lib/use-ai-availability";
import { usePublishCurrentView } from "@/lib/current-view-context";
import { buildViewHref } from "@/lib/view-href";
import { useObjectivesQuery, objectiveProgress } from "@/lib/use-objectives-query";
import { useIssuesQuery } from "@/lib/use-issues-query";
import { useMembersQuery } from "@/lib/use-members-query";
import {
  OBJECTIVE_STATUSES,
  OBJECTIVE_STATUS_MAP,
  type ObjectiveStatus,
} from "@/lib/objective-constants";
import { EmptyScene } from "@/components/empty-scene";
import { ObjectiveStatusIndicator } from "@/components/issue-indicators";
import { NumoIcon } from "@/components/numo-icon";
import { SMART_FILL_ICON } from "@/components/feature-icons";
import { objectiveSmartAssignEligible } from "@/lib/smart-assign-config";
import { ObjectiveProgressStat } from "@/components/objective-progress";
import { FilterMenu } from "@/components/filter-menu";
import { CollectionSidebar, type SidebarBrowseTarget } from "@/components/secondary-sidebar";
import { matchesFilter } from "@/components/sidebar-filter-field";
import { UserAvatar } from "@/components/user-avatar";
import { displayName } from "@/lib/display-name";
import { SIDEBAR_HEADER_ACTION_CLASS, SIDEBAR_ROW_HOVER_CLASS, SIDEBAR_ROW_SELECTED_CLASS } from "@/lib/sidebar-control-styles";
import { ObjectiveDetail } from "@/components/objective-detail";
import type { MessageKey } from "@/lib/i18n-keys";
import type { Member, Objective } from "@/lib/types";
import { useQueryClient } from "@tanstack/react-query";
import { prefetchObjectiveDetail } from "@/lib/secondary-view-queries";
import { prefetchDescriptionSnapshot } from "@/lib/description-collaboration";
import { matchesObjectiveState, secondarySelectionId } from "@/lib/secondary-view-selection";
import { deepLinkNeedsAllFilter } from "@/lib/sidebar-deep-link";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { commentTarget } from "@/lib/comment-focus";
import { BulkIssueActionsPresence } from "@/components/bulk-issue-actions";
import { BulkEntityActions } from "@/components/bulk-entity-actions";
import type { EntityBulkAction } from "@/lib/bulk-actions-context";
import { useEntitySelection } from "@/lib/use-entity-selection";
import { selectedItemsPageContext } from "@/lib/assistant-selected-items";
import {
  PALETTE_NONE,
  assigneeOptions,
  colorOptions,
  objectiveStatusOptions,
  sharedCurrent,
} from "@/components/command-palette-options";
import { useDocumentEditorForFirstContent } from "@/components/editor/document-editor-lazy";
import { PageScroll } from "@/components/page-scroll";
import { loadObjectiveDialog } from "@/lib/lazy-app-surfaces";
import { lazySurface } from "@/lib/lazy-surface";
import { usePaletteVisit } from "@/lib/palette-visits";

const ObjectiveDialog = lazySurface(loadObjectiveDialog, (m) => m.ObjectiveDialog);

/**
 * What the column shows. The four states of a goal, plus the two that
 * are not: “active” — that which is neither finished nor canceled, and the point of
 * start of the page — and “all”.
 *
 * The status of a goal is DERIVED from its tickets (migration
 * `objective_status_auto`): a goal that has just been set is “planned”
 * as long as none of its tickets have started. This is why the defect is not
 * not the only “in progress” status — it would hide everything we have just created.
 */
type ObjectiveStateFilter = "active" | ObjectiveStatus | "all";

const matchesState = matchesObjectiveState;

/**
 * The title of the empty column when it is THIS state, and only this state, which empties it —
 * “no objective completed” says what we were looking for, where “none in these
 * filters" returns the user to reopen the menu to remember which ones.
 * “All” does not appear there: a state which excludes nothing has nothing to name, and
 * this surface is processed before rendering the column.
 *
 * Typed as `MessageKey` and not as `string`: a key that does not exist does not compile
 * not (see CLAUDE.md), where a `Record<string, string>` would calmly display
 * “Objectives.emptyDone” on screen.
 */
const EMPTY_BY_STATE: Record<
  Exclude<ObjectiveStateFilter, "all">,
  MessageKey<"Objectives">
> = {
  active: "emptyActive",
  planned: "emptyPlanned",
  in_progress: "emptyInProgress",
  done: "emptyDone",
  canceled: "emptyCanceled",
};

/**
 * The column filter — the same searchable menu as pull requests and
 * feedback, for the same reason: on a line of 320 px there is no space left
 * only an icon, and what a label would have said goes into the tooltip. A
 * pellet signals from afar that a filter is installed; without it, a list
 * restricted would have nothing left to say about it.
 */
function ObjectiveFilterMenu({
  state,
  onStateChange,
}: {
  state: ObjectiveStateFilter;
  onStateChange: (state: ObjectiveStateFilter) => void;
}) {
  const t = useTranslations("Objectives");
  const tStatus = useTranslations("ObjectiveStatus");

  const stateLabel =
    state === "active"
      ? t("filterActive")
      : state === "all"
        ? t("filterAll")
        : tStatus(state);
  // “Assets” is the starting point: nothing to report. Everything else restricted
  // the list, and should be seen without opening the menu.
  const active = state !== "active";
  const tooltip = t("filterTooltip", { state: stateLabel });

  // A lens, not a set of toggles: picking one closes the menu.
  const choice = (id: string, label: string, value: ObjectiveStateFilter, icon?: ReactNode): ContextMenuAction => ({
    id, label, icon, checked: state === value, onSelect: () => onStateChange(value),
  });

  return (
    <FilterMenu
      label={tooltip}
      actions={[
        choice("state-active", t("filterActive"), "active"),
        ...OBJECTIVE_STATUSES.map((s) => choice(`state-${s.value}`, tStatus(s.value), s.value,
          <ObjectiveStatusIndicator status={s.value} className="size-4" />)),
        choice("state-all", t("filterAll"), "all"),
      ]}
      trigger={
        <Button
          variant="ghost"
          size="icon-sm"
          className={SIDEBAR_HEADER_ACTION_CLASS}
          aria-label={tooltip}
        >
          <span className="relative flex items-center justify-center">
            <HugeiconsIcon icon={FilterIcon} className="size-4" />
            {active ? (
              /* The ring in the color of the bar detaches the pellet from the line
 of the icon, which passes just below. */
              <span
                aria-hidden
                className="absolute -top-0.5 -right-0.5 size-1.5 rounded-full bg-primary ring-2 ring-sidebar"
              />
            ) : null}
          </span>
        </Button>
      }
    />
  );
}

/** A color in a menu row: a dot centered in the 16px icon slot. */
function ColorSwatch({ color }: { color: string }) {
  return (
    <span className="flex size-4 shrink-0 items-center justify-center" aria-hidden>
      <span className="size-3 rounded-full" style={{ backgroundColor: color }} />
    </span>
  );
}

/**
 * One row of the column — same template as sort, returns and pull
 * requests: a rounded pellet in an 8 px gutter. What the line
 * door is what we compare from one objective to another: its color, its name, its
 * status, its progress, its manager.
 */
function ObjectiveRow({
  projectId,
  objective,
  selected,
  progress,
  lead,
  picked = false,
  onSelect,
  onTogglePicked,
}: {
  projectId: string;
  objective: Objective;
  selected: boolean;
  progress: { done: number; total: number; percent: number };
  lead: Member | null;
  /** Taken in the multi-selection (MIN-873). */
  picked?: boolean;
  onSelect: () => void;
  /** ⇧-click: adds the objective to the selection or takes it out. */
  onTogglePicked?: (objectiveId: string) => void;
}) {
  const tStatus = useTranslations("ObjectiveStatus");
  const status = OBJECTIVE_STATUS_MAP[objective.status];
  const queryClient = useQueryClient();
  // Browsing intent warms the detail's reads; the description session snapshot
  // is short-lived, so it waits for the pointer-down that precedes the click.
  const warmDetail = () => prefetchObjectiveDetail(queryClient, projectId, objective.id);
  return (
    <button
      type="button"
      data-sidebar-filter-result
      onPointerEnter={warmDetail}
      onFocus={warmDetail}
      onPointerDown={() => {
        warmDetail();
        prefetchDescriptionSnapshot("objective", objective.id);
      }}
      data-navigation-href={objectiveHref(projectId, objective.id)}
      data-comment-target={commentTarget("objective", objective.id)}
      data-objective-id={objective.id}
      onClick={(event) => {
        if (event.shiftKey && onTogglePicked) {
          event.preventDefault();
          onTogglePicked(objective.id);
          return;
        }
        onSelect();
      }}
      aria-current={selected ? "true" : undefined}
      aria-pressed={onTogglePicked ? picked : undefined}
      className={cn(
        "flex w-full flex-col gap-1.5 rounded-lg px-3 py-2.5 text-left outline-none transition-colors",
        // Taken in the selection, the triage's shade alone says it.
        picked ? "bg-primary/10" : selected ? SIDEBAR_ROW_SELECTED_CLASS : SIDEBAR_ROW_HOVER_CLASS
      )}
    >
      {/* Status, then the name in the objective's color (MIN-785). */}
      <div className="flex min-w-0 items-center gap-2" style={objectiveTextStyle(objective.color)}>
        <ObjectiveStatusIndicator status={status.value} className="size-4 shrink-0" />
        <span className={cn("min-w-0 flex-1 truncate text-sm font-medium", OBJECTIVE_TEXT)}>
          {objective.name}
        </span>
        {lead && (
          <UserAvatar
            seed={lead.avatar_seed}
            title={displayName(lead)}
            className="size-5 shrink-0"
          />
        )}
      </div>
      <div className="flex items-center gap-2 pl-6">
        <span className="shrink-0 text-xs text-muted-foreground">
          {tStatus(status.value)}
        </span>
        {/* The count first, then the ring: it is the ring that falls on the
 right edge, at the same abscissa from one row to the next — the column se
 iterates over this row of circles, not over numbers which
 change width. */}
        <ObjectiveProgressStat progress={progress} countFirst className="ml-auto" />
      </div>
    </button>
  );
}

function ObjectivesInner({ projectId: browseProjectId, browse, board }: {
  projectId?: string;
  browse?: SidebarBrowseTarget;
  /** The project board of one objective mounts the list as its sidebar: the
      board's objective is the highlighted row, and a row opens its board. */
  board?: { objectiveId: string; onOpen: (objectiveId: string) => void };
} = {}) {
  const t = useTranslations("Objectives");
  const tField = useTranslations("Field");
  const tCommon = useTranslations("Common");
  const tSeed = useTranslations("Seed");
  const { projectId: routeProjectId, pathname: livePathname, searchParams } = useAppTabRoute();
  const projectId = browseProjectId ?? routeProjectId!;
  // The list alone (a mobile browse, a board's sidebar) owns no address.
  const listOnly = !!browse || !!board;
  const pathname = listOnly ? projectPath(projectId, "objectives") : livePathname;
  const active = useAppTabActive();
  const navigation = useOptionalAppTabNavigation();
  const consumeSelection = useCallback(() => {
    if (active && window.location.pathname === pathname &&
        (!navigation || navigation.session.getSnapshot().activeId === navigation.activeId)) {
      window.history.replaceState(null, "", pathname);
    }
  }, [active, navigation, pathname]);
  const newParam = listOnly ? null : searchParams.get("new");
  const openParam = listOnly ? null : expandParam(searchParams.get("open"));

  // "Project not found" only once a fresh list confirms it (MIN-937).
  const projectLookup = useProjectLookup(projectId);
  const { project } = projectLookup;
  // Project readers (MIN-693) browse objectives without creating any.
  const { canWrite } = useProjectCapabilities(projectId);

  const { objectives, loading, createObjective, updateObjective, deleteObjective } =
    useObjectivesQuery(projectId);
  const tStatus = useTranslations("ObjectiveStatus");
  const tIssue = useTranslations("Issue");
  const tNav = useTranslations("Nav");
  const tColors = useTranslations("Categories.colors");
  const colorLabel = (hex: string) => {
    const name = tColors(CATEGORY_COLOR_NAMES[hex]);
    return name.charAt(0).toLocaleUpperCase() + name.slice(1);
  };
  const create = useCreateOptional();
  const router = useAppRouter();
  // The objective a row's right-click menu moves to the trash, once confirmed.
  const [trashTarget, setTrashTarget] = useState<Objective | null>(null);

  /**
   * The right-click menu of an objective row, built from the row under the
   * pointer: its status, its tickets on the board, and the trash. Readers get
   * the board only.
   */
  const itemContextActions = (target: Element): ContextMenuAction[] => {
    const id = target.closest<HTMLElement>("[data-objective-id]")?.dataset.objectiveId;
    const objective = id ? objectives.find((o) => o.id === id) : undefined;
    if (!objective) return [];
    const viewIssues: ContextMenuAction = {
      id: "objective-issues",
      label: t("viewLinkedIssues", { issues: tIssue("entityPlural").toLowerCase() }),
      icon: <HugeiconsIcon icon={TaskEdit01Icon} className="size-4" />,
      onSelect: () => router.push(objectiveBoardHref(projectId, objective.id)),
    };
    if (!canWrite) return [viewIssues];
    const lead = objective.lead_user_id ? memberMap.get(objective.lead_user_id) ?? null : null;
    const leadSmartAssign = objectiveSmartAssignEligible(project?.smart_assign_enabled, objective.status);
    const update = (updates: Parameters<typeof updateObjective>[1]) =>
      void updateObjective(objective.id, updates).catch((err: Error) => toast.error(err.message));
    return [
      {
        id: "objective-status",
        label: t("statusFieldLabel"),
        icon: <ObjectiveStatusIndicator status={objective.status} className="size-4" />,
        children: OBJECTIVE_STATUSES.map((s) => ({
          id: `objective-status-${s.value}`,
          label: tStatus(s.value),
          icon: <ObjectiveStatusIndicator status={s.value} className="size-4" />,
          checked: s.value === objective.status,
          onSelect: () => update({ status: s.value }),
        })),
      },
      {
        id: "objective-lead",
        label: t("leadFieldLabel"),
        // The current lead's face, as in the row; the person icon when none.
        icon: lead
          ? <UserAvatar seed={lead.avatar_seed} title={displayName(lead)} className="size-4" />
          : <HugeiconsIcon icon={leadSmartAssign ? SMART_FILL_ICON : UserCircleIcon} className="size-4" />,
        // Only the owner or a Member can lead (MIN-693).
        children: [
          {
            id: "objective-lead-none",
            // Smart Fill picks an empty lead (MIN-919).
            label: leadSmartAssign ? tField("smartAssign") : t("noLead"),
            icon: leadSmartAssign
              ? <HugeiconsIcon icon={SMART_FILL_ICON} strokeWidth={1.75} className="size-4" />
              : undefined,
            checked: objective.lead_user_id === null,
            onSelect: () => update({ lead_user_id: null }),
          },
          ...members.filter((m) => m.role !== "reader").map((m) => ({
            id: `objective-lead-${m.user_id}`,
            label: displayName(m),
            icon: <UserAvatar seed={m.avatar_seed} className="size-4" />,
            checked: objective.lead_user_id === m.user_id,
            onSelect: () => update({ lead_user_id: m.user_id }),
          })),
        ],
      },
      {
        id: "objective-color",
        label: t("colorFieldLabel"),
        icon: <ColorSwatch color={objective.color ?? "var(--muted-foreground)"} />,
        children: [
          {
            id: "objective-color-none",
            label: t("noColor"),
            checked: objective.color === null,
            onSelect: () => update({ color: null }),
          },
          ...CATEGORY_COLORS.map((hex) => ({
            id: `objective-color-${hex}`,
            label: colorLabel(hex),
            icon: <ColorSwatch color={hex} />,
            checked: objective.color?.toLowerCase() === hex,
            onSelect: () => update({ color: hex }),
          })),
        ],
      },
      {
        id: "objective-new-issue",
        label: tNav("newIssue"),
        icon: <HugeiconsIcon icon={Add01Icon} className="size-4" />,
        separatorBefore: true,
        transfersFocus: true,
        onSelect: () => create?.openCreateIssue({ projectId, objectiveId: objective.id }),
      },
      viewIssues,
      {
        id: "objective-trash",
        label: tCommon("moveToTrash"),
        icon: <HugeiconsIcon icon={Delete02Icon} className="size-4" />,
        variant: "destructive",
        separatorBefore: true,
        transfersFocus: true,
        onSelect: () => setTrashTarget(objective),
      },
    ];
  };
  const { issues } = useIssuesQuery(projectId);
  // The route resolved its project under the viewer's RLS (projects/[id]/layout.tsx):
  // members are read with the issues, not after the project list (MIN-875).
  // A project browsed from elsewhere waits for the project list.
  const { members } = useMembersQuery(projectId, !!project || projectId === routeProjectId);
  const { open: openAssistant } = useAssistantPanelActions();
  // Without AI (MIN-851) the empty state does not offer Numo.
  const numoAvailable = useNumoAvailable();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogMounted, setDialogMounted] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  // The one someone picked or followed a link to, unlike a default selection.
  const [openedId, setOpenedId] = useState<string | null>(null);
  const [query, setQuery] = useMobileCollectionState(projectPath(projectId, "objectives"), "query", "");
  /**
   * The state shown by the column. Default “Assets”: an objectives page
   * which piles up two years of completed projects no longer says where we are.
   */
  const [state, setState] = useMobileCollectionState<ObjectiveStateFilter>(projectPath(projectId, "objectives"), "state", "active");
  /** In-flight dictation in detail — see `ObjectiveDetail.onBusyChange`. */
  const [dictationBusy, setDictationBusy] = useState(false);

  const memberMap = useMemo(
    () => new Map(members.map((m) => [m.user_id, m])),
    [members]
  );

  /**
   * What the state filter lets pass — and therefore what the selection
   * lives. A lens taken out of the filter (completed while looking at it) must
   * hand over to the next one, as if it had been deleted.
   */
  const stateFiltered = useMemo(
    () => objectives.filter((o) => matchesState(o, state)),
    [objectives, state]
  );
  // A search looks through every objective, whatever the state filter: the
  // filter narrows the resting list, the query finds anything.
  const searching = query.trim() !== "";
  const filtered = searching ? objectives : stateFiltered;

  const selected = filtered.find((o) => o.id === selectedId) ?? null;
  usePaletteVisit("objective", listOnly ? null : selected?.id, openedId === selected?.id);

  /**
   * What the column DISPLAYS. One notch BELOW `filtered`, which carries the
   * selection: the text filter must not move it, otherwise each keystroke
   * would change the lens open to the right - whereas we filter precisely for
   * go find another one, and choose it yourself.
   */
  const listed = useMemo(() => {
    if (!query.trim()) return filtered;
    return filtered.filter((o) => matchesFilter(query, [o.name, o.description]));
  }, [filtered, query]);

  /**
   * Progress per objective, computed once per data/filter change instead of
   * once per row per render: `objectiveProgress` filters the whole issue list
   * for each call, so the naive per-row call turned every keystroke of this
   * filter into an objectives × issues scan. One pass buckets the issues by
   * objective, each row then only walks its own bucket.
   */
  const progressByObjectiveId = useMemo(() => {
    const linkedByObjective = new Map<string, typeof issues>();
    for (const issue of issues) {
      if (!issue.objective_id) continue;
      const bucket = linkedByObjective.get(issue.objective_id);
      if (bucket) bucket.push(issue);
      else linkedByObjective.set(issue.objective_id, [issue]);
    }
    return new Map(
      listed.map((objective) => [
        objective.id,
        objectiveProgress(objective.id, linkedByObjective.get(objective.id) ?? []),
      ]),
    );
  }, [listed, issues]);

  // Publish the objective being viewed (else just the project) to Numo.
  useAssistantContext(
    !listOnly && project
      ? selected
        ? {
            projectId,
            objectiveId: selected.id,
            objectiveName: selected.name,
            objectiveColor: selected.color,
            objectiveStatus: selected.status,
          }
        : { projectId }
      : null
  );

  /**
   * Change objective—denied as long as Numo holds dictation on which one is
   * open: its patch aims for THIS objective, and changing it now would throw it away.
   * A selection without effect would pass for a failure, hence the word.
   */
  const select = useCallback(
    (id: string) => {
      if (dictationBusy && id !== selectedId) {
        toast.info(t("dictationInFlight"), { id: "dictation-in-flight" });
        return;
      }
      setSelectedId(id);
      setOpenedId(id);
    },
    [dictationBusy, selectedId, t]
  );

  // Keep a valid selection: the first objective by default, and the next
  // when the one that was open disappears (deletion, change of filter).
  useEffect(() => {
    const next = secondarySelectionId(filtered, null, selectedId);
    if (next !== selectedId) setSelectedId(next);
  }, [filtered, selectedId]);

  // The New objective command opens the create dialog through ?new=1.
  useEffect(() => {
    if (active && newParam === "1") {
      setDialogOpen(true);
      consumeSelection();
    }
  }, [active, newParam, consumeSelection]);

  useEffect(() => {
    if (dialogOpen) setDialogMounted(true);
  }, [dialogOpen]);

  // Deep link (notifications, palette): ?open=<id> selects THIS goal
  // rather than the first one in the list, then purges the setting so that one
  // background refetch does not bring the selection back here. We wait for him to be
  // really loaded: purging before the arrival of the objectives would leave the effect
  // above fall back on the first, and the link would be lost cold.
  //
  // Keep the current lens when it already contains the target. Completed or
  // canceled objectives still widen it so the deep link always opens.
  //
  // Each link settles ONCE (MIN-814). A retained app tab keeps `?open=` in its
  // route — it is the published selection — so without this guard every lens
  // change re-ran the widening: picking "Active" while a completed objective
  // was open snapped the filter straight back to "All". Once settled, the
  // filter is the reader's, and the effect above picks a matching objective.
  const settledOpenRef = useRef<string | null>(null);
  useEffect(() => {
    if (!openParam) {
      settledOpenRef.current = null;
      return;
    }
    if (!active || settledOpenRef.current === openParam) return;
    if (secondarySelectionId(objectives, openParam) !== openParam) return;
    settledOpenRef.current = openParam;
    if (
      deepLinkNeedsAllFilter(
        objectives,
        (objective) => objective.id === openParam,
        (objective) => matchesState(objective, state),
      )
    ) {
      setState("all");
    }
    setSelectedId(openParam);
    setOpenedId(openParam);
    consumeSelection();
  }, [active, openParam, objectives, consumeSelection, state]);

  // The open objective in the right pane is a SELECTION on the page, not an
  // overlay — it belongs to the screen's address. It leaves the URL as soon as
  // `?open=` is consumed above, hence this publication for the app tab;
  // `?open=` is also what restores it.
  usePublishCurrentView(listOnly ? null : {
    href: buildViewHref(pathname, searchParams.toString(), {
      open: selected?.id ?? null,
    }),
  });

  // Objective creation is keyboard-driven by the app-wide `O` shortcut now
  // (see CreateProvider) — no page-local `C` handler.

  // ⇧-click multi-selection (MIN-873), on the objectives page itself (a
  // browsed list or a board's sidebar has no room for the pill).
  const tBulk = useTranslations("BulkActions");
  const { openIntent: openNumo } = useAssistantPanelActions();
  const objectiveSelection = useEntitySelection(objectives);
  const selectedObjectives = objectiveSelection.selected;
  const askNumoAboutObjectives = () =>
    openNumo({
      source: selectedObjectives.length > 1 ? "bulk" : "objective",
      action: "discuss",
      projectId,
      pageContext: {
        projectId,
        ...selectedItemsPageContext(
          "objective",
          selectedObjectives.map((objective) => ({ id: objective.id, title: objective.name })),
        ),
      },
    });
  const updateSelectedObjectives = (updates: Parameters<typeof updateObjective>[1]) => {
    for (const objective of selectedObjectives) {
      void updateObjective(objective.id, updates).catch((err: Error) => toast.error(err.message));
    }
  };
  const bulkObjectiveActions: EntityBulkAction[] = canWrite && selectedObjectives.length > 0
    ? [
        {
          id: "objectives-status",
          title: tBulk("changeStatus"),
          icon: CircleIcon,
          keywords: ["status", "statut"],
          choices: {
            options: objectiveStatusOptions(
              (status) => tStatus(status),
              sharedCurrent(selectedObjectives, (objective) => objective.status),
            ),
            onPick: (value) => updateSelectedObjectives({ status: value as Objective["status"] }),
            appliedMessage: (label) =>
              tBulk("statusApplied", { count: selectedObjectives.length, status: label }),
          },
        },
        {
          id: "objectives-lead",
          title: tBulk("changeLead"),
          icon: UserCircleIcon,
          keywords: ["lead", "owner", "responsable"],
          choices: {
            // Only the owner or a Member can lead (MIN-693), as in the row menu.
            options: assigneeOptions(
              members.filter((member) => member.role !== "reader"),
              selectedObjectives.every((objective) =>
                objectiveSmartAssignEligible(project?.smart_assign_enabled, objective.status))
                ? { label: tField("smartAssign"), smartAssign: true }
                : { label: t("noLead") },
              sharedCurrent(selectedObjectives, (objective) => objective.lead_user_id),
            ),
            onPick: (value) =>
              updateSelectedObjectives({ lead_user_id: value === PALETTE_NONE ? null : value }),
            appliedMessage: (label) =>
              tBulk("leadApplied", { count: selectedObjectives.length, lead: label }),
          },
        },
        {
          id: "objectives-color",
          title: tBulk("changeColor"),
          icon: PaintBoardIcon,
          keywords: ["color", "colour", "couleur"],
          choices: {
            options: colorOptions(
              CATEGORY_COLORS,
              { none: t("noColor"), color: colorLabel },
              sharedCurrent(selectedObjectives, (objective) => objective.color?.toLowerCase() ?? null),
            ),
            onPick: (value) => updateSelectedObjectives({ color: value === PALETTE_NONE ? null : value }),
            appliedMessage: (label) =>
              tBulk("colorApplied", { count: selectedObjectives.length, color: label }),
          },
        },
      ]
    : [];
  const trashSelectedObjectives = async () => {
    const ids = selectedObjectives.map((objective) => objective.id);
    const results = await Promise.allSettled(ids.map((id) => deleteObjective(id)));
    const failed = results.filter((result) => result.status === "rejected").length;
    if (failed > 0) toast.error(tBulk("trashFailed", { count: failed }));
    else toast.success(tBulk("trashedObjectives", { count: ids.length }));
    objectiveSelection.clear();
  };

  if (!project) {
    if (projectLookup.state === "loading") {
      return <>
        <MobileContentHeader />
        <div className="px-6 py-10">
          <Skeleton className="h-8 w-64" />
        </div>
      </>;
    }
    return <ProjectUnavailable lookup={projectLookup} />;
  }

  /* `projectId` is not just the button label: it is the prefix of
 attachment storage, the scope of local drafts, and the
 project that the dictation route is querying. */
  const createDialog = dialogMounted ? (
    <ObjectiveDialog
      open={dialogOpen}
      onOpenChange={setDialogOpen}
      members={members}
      objective={null}
      // The objectives page creates in its own project: the "Create in"
      // row names it without offering another one.
      projects={[project]}
      projectId={projectId}
      projectKey={project.key}
      onCreate={async (input) => {
        const { objective, persisted } = createObjective(input);
        // Its page opens once the server has the row it reads.
        persisted.then(
          (created) => browse?.onSelect(objectiveHref(projectId, created.id)),
          () => undefined,
        );
        return objective;
      }}
      onUpdate={updateObjective}
    />
  ) : null;

  // No objective at all (not “nothing in this filter”): the column stays,
  // with its search and its “+”, and carries a compact scene with the first
  // gesture; the pane says where to start rather than "select a goal".
  const sidebar = (
      <CollectionSidebar browse={browse}
        onBlankClick={objectiveSelection.clear}
        title={t("title")}
        itemContextActions={itemContextActions}
        hiddenOnMobile
        filter={{
          value: query,
          onChange: setQuery,
          placeholder: t("filterPlaceholder", { count: objectives.length }),
          clearLabel: tCommon("clearFilter"),
        }}
        actions={
          /* Icons alone: ​​the complete labels ate up the line. This
 they said comes back to hover — the app tooltip, not
 the browser tooltip. The `-mr-2` only goes on the LAST:
 it is this which must align with the right edge of the lines of the
 list, not 8 px below. */
          <>
            <ObjectiveFilterMenu state={state} onStateChange={setState} />
            {canWrite && (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  className={SIDEBAR_HEADER_ACTION_CLASS}
                  aria-label={t("newObjective")}
                  onClick={() => setDialogOpen(true)}
                >
                  <HugeiconsIcon icon={Add01Icon} className="size-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent className="flex items-center gap-2">
                <span>{t("newObjective")}</span>
                <Kbd size="sm">O</Kbd>
              </TooltipContent>
            </Tooltip>
            )}
          </>
        }
      >
        {loading ? (
          <div className="flex flex-col gap-2 p-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-14 rounded-lg" />
            ))}
          </div>
        ) : listed.length === 0 ? (
          /* No objective at all: the scene offers the first one. Otherwise a
 filter emptied the column. Which is not a detail — "nothing matches"
 is fixed by deleting three letters, "no goals completed" asks to
 reopen the status menu, hence the button, which has nothing to offer
 as long as it is the input that is restricting. */
          <EmptyScene
            size="compact"
            icon={Target01Icon}
            title={
              objectives.length === 0 ? t("emptyTitle") : !query.trim() && state !== "all"
                ? t(EMPTY_BY_STATE[state])
                : tCommon("noFilterMatch")
            }
            className="py-10"
          >
            {objectives.length === 0 ? (
              canWrite ? (
                <Button size="sm" onClick={() => setDialogOpen(true)}>
                  <HugeiconsIcon icon={Add01Icon} />
                  {t("newObjective")}
                </Button>
              ) : null
            ) : query.trim() || state === "all" ? null : (
              <Button variant="outline" size="sm" onClick={() => setState("all")}>
                {t("emptyShowAll")}
              </Button>
            )}
          </EmptyScene>
        ) : (
          <div className="flex flex-col gap-1 pt-2 pb-4">
            {listed.map((objective) => (
              <ObjectiveRow
                projectId={projectId}
                key={objective.id}
                objective={objective}
                selected={objective.id === (board ? board.objectiveId : selectedId)}
                progress={progressByObjectiveId.get(objective.id) ?? { done: 0, total: 0, percent: 0 }}
                lead={
                  objective.lead_user_id
                    ? memberMap.get(objective.lead_user_id) ?? null
                    : null
                }
                onSelect={() => (board ? board.onOpen(objective.id) : select(objective.id))}
                picked={objectiveSelection.isSelected(objective.id)}
                onTogglePicked={listOnly ? undefined : objectiveSelection.toggle}
              />
            ))}
          </div>
        )}
      </CollectionSidebar>
  );

  const trashDialog = (
    <ConfirmDeleteDialog
      repeatable="objective"
      open={trashTarget !== null}
      onOpenChange={(open) => {
        if (!open) setTrashTarget(null);
      }}
      title={t("deleteConfirmTitle", { name: trashTarget?.name ?? "" })}
      description={t("deleteConfirmDescription", {
        issues: tIssue("entityPlural").toLowerCase(),
        days: TRASH_RETENTION_DAYS,
      })}
      confirmLabel={tCommon("moveToTrash")}
      cancelLabel={tCommon("cancel")}
      onConfirm={async () => {
        if (!trashTarget) return;
        await deleteObjective(trashTarget.id);
        toast.success(t("deletedToast"));
      }}
    />
  );

  if (listOnly) return <>{sidebar}{createDialog}{trashDialog}</>;

  if (!loading && objectives.length === 0) {
    return (
      <div className="flex h-full min-h-0">
        {sidebar}
        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          <MobileContentHeader title={t("title")} />
          <PageScroll className="px-6 py-8">
            <div className="mx-auto max-w-content">
              {/* Same form as the empty board (MIN-173): a scene, a sentence,
 the gestures that fill the page. The scene is the
 tab icon, placed on the ground — the page can be recognized by what names it
 in the sidebar. No import here: an objective cannot be exported from any tool. */}
              <EmptyScene icon={Target01Icon} title={t("emptyTitle")}>
                {canWrite && (
                <Button onClick={() => setDialogOpen(true)}>
                  <HugeiconsIcon icon={Add01Icon} />
                  {t("newObjective")}
                  <Kbd
                    size="sm"
                    className="ml-1 border-transparent bg-primary-foreground/15 text-primary-foreground"
                  >
                    O
                  </Kbd>
                </Button>
                )}
                {numoAvailable ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() =>
                    openAssistant({
                      projectId,
                      prompt: t("emptyNumoPrompt", { name: project.name }),
                    })
                  }
                >
                  <NumoIcon state="idle" className="size-4" />
                  {tSeed("emptyBoardCta")}
                </Button>
                ) : null}
              </EmptyScene>
            </div>
          </PageScroll>
        </div>
        {createDialog}
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0">
      {/* ── Column: project objectives ────────────────────────────── */}
      {sidebar}

      {/* ── Detail: the open lens ───────────────────────────────────── */}
      <div
        data-comment-surface
        className="flex min-h-0 min-w-0 flex-1 flex-col"
      >
        {selected ? (
          <ObjectiveDetail
            key={selected.id}
            objective={selected}
            projectId={projectId}
            projectKey={project?.key ?? ""}
            members={members}
            issues={issues}
            onUpdate={updateObjective}
            onDelete={async (id) => {
              await deleteObjective(id);
            }}
            onBusyChange={setDictationBusy}
          />
        ) : (
          <>
            <MobileContentHeader title={t("title")} />
            <div className="flex flex-1 items-center justify-center p-6">
              <p className="text-sm text-muted-foreground">{t("noSelection")}</p>
            </div>
          </>
        )}
      </div>

      {createDialog}
      {trashDialog}

      <BulkIssueActionsPresence>
        {selectedObjectives.length > 0 && (
          <BulkEntityActions
            key="bulk-objective-actions"
            surface="objectives"
            placeholder={tBulk("objectivesPlaceholder", { count: selectedObjectives.length })}
            label={tBulk("selectedObjectives", { count: selectedObjectives.length })}
            count={selectedObjectives.length}
            actions={bulkObjectiveActions}
            trash={canWrite ? {
              title: tBulk("trashObjectivesConfirm", { count: selectedObjectives.length }),
              onConfirm: trashSelectedObjectives,
            } : undefined}
            onAskNumo={askNumoAboutObjectives}
            onClear={objectiveSelection.clear}
          />
        )}
      </BulkIssueActionsPresence>
    </div>
  );
}

export function ObjectivesCollection(props: { projectId: string; browse: SidebarBrowseTarget }) {
  return <AppTabRouteBoundary><ObjectivesInner {...props} /></AppTabRouteBoundary>;
}

/** The objectives list as the sidebar of an objective's board. */
export function ObjectivesBoardSidebar({ projectId, objectiveId }: { projectId: string; objectiveId: string }) {
  const router = useAppRouter();
  const board = useMemo(() => ({
    objectiveId,
    onOpen: (id: string) => router.push(objectiveBoardHref(projectId, id)),
  }), [objectiveId, projectId, router]);
  return <AppTabRouteBoundary><ObjectivesInner projectId={projectId} board={board} /></AppTabRouteBoundary>;
}

export default function ObjectivesPage() {
  // The opened objective's description and comment field are first content.
  useDocumentEditorForFirstContent();
  return (
    <AppTabRouteBoundary><Suspense
      fallback={
        <>
          <MobileContentHeader />
          <div className="px-6 py-10">
            <Skeleton className="h-8 w-64" />
          </div>
        </>
      }
    >
      <ProjectRouteReady fallback={<ListDetailSkeleton />}><ObjectivesInner /></ProjectRouteReady>
    </Suspense></AppTabRouteBoundary>
  );
}
