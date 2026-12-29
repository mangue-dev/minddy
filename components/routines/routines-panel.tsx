"use client";

import { projectHref, projectPath, routineHref } from "@/lib/app-urls";
import { useMobileCollectionState } from "@/lib/mobile-collection-state";

import { HugeiconsIcon } from "@hugeicons/react";
import { Add01Icon, Clock01Icon, Delete02Icon, Edit04Icon, PauseCircleIcon, PlayCircleIcon, PlayIcon } from "@hugeicons/core-free-icons";
import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { useLocale, useTranslations } from "next-intl";
import { useQueryClient } from "@tanstack/react-query";
import { MobileContentHeader } from "@/components/mobile-content-header";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { RoutineDetailSkeleton } from "@/components/routines/routine-detail-skeleton";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { EmptyScene } from "@/components/empty-scene";
import { CollectionSidebar, type SidebarBrowseTarget } from "@/components/secondary-sidebar";
import { matchesFilter } from "@/components/sidebar-filter-field";
import { useAssistantContext, useAssistantPanelActions } from "@/lib/assistant-panel-context";
import { BulkIssueActionsPresence } from "@/components/bulk-issue-actions";
import { BulkEntityActions } from "@/components/bulk-entity-actions";
import type { EntityBulkAction } from "@/lib/bulk-actions-context";
import { useEntitySelection } from "@/lib/use-entity-selection";
import { selectedItemsPageContext } from "@/lib/assistant-selected-items";
import { useAuth } from "@/lib/auth-context";
import { useProjects } from "@/lib/projects-context";
import { prefetchRoutineDetail, routinesQueryKey, useRoutineSchedulingConfigured, useRoutinesQuery } from "@/lib/use-routines-query";
import { describeSchedule } from "@/lib/routine-schedule";
import { orderRoutinesWithinWeek } from "@/lib/routine-week-order";
import { SIDEBAR_HEADER_ACTION_CLASS, SIDEBAR_ROW_HOVER_CLASS, SIDEBAR_ROW_SELECTED_CLASS } from "@/lib/sidebar-control-styles";
import type { Routine } from "@/lib/routines-api";
import type { ContextMenuAction } from "@/components/issue-context-menu";
import type { RoutineStart } from "@/components/routines/create-routine-wizard";
import type { RoutineDetailIntent } from "@/components/routines/routine-detail";
import { RoutineTrashDialog, useRoutineActions } from "@/components/routines/use-routine-actions";
import { ROUTINE_ICON } from "@/components/feature-icons";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useWeekStart } from "@/lib/use-week-start";
import { TruncatedText } from "@/components/ui/truncated-text";

// Shared with the row-intent preload: both resolve the same module promise.
const loadRoutineDetail = () => import("@/components/routines/routine-detail");

const RoutineDetail = dynamic(
  () => loadRoutineDetail().then((m) => m.RoutineDetail),
  {
    ssr: false,
    loading: () => <RoutineDetailSkeleton />,
  },
);

const RoutinesHome = dynamic(
  () => import("@/components/routines/routines-home").then((m) => m.RoutinesHome),
  { ssr: false },
);

const CreateRoutineWizard = dynamic(
  () =>
    import("@/components/routines/create-routine-wizard").then(
      (m) => m.CreateRoutineWizard,
    ),
  { ssr: false },
);

/**
 * A project's ROUTINES screen (MIN-185, per project since MIN-1100): the
 * project's routines on the left, the chosen routine on the right.
 *
 * Two rules govern what the screen offers:
 * - **the “+” only exists when the account OWNS the project**: the owner's
 * budget pays for every run, and a button that leads to a 403 is not displayed;
 * - **a member still SEES** the project's routines and their runs. What runs
 * on a shared project is not a secret; only the gesture of placing it belongs
 * to the one who pays.
 */
export function RoutinesPanel({
  projectId,
  selectedId,
  onSelect,
  browse,
  intent,
  onIntentConsumed,
  onIntent,
  createIntent = false,
  onCreateIntentConsumed,
}: {
  /** The project whose routines the screen lists. */
  projectId: string;
  browse?: SidebarBrowseTarget;
  selectedId: string | null;
  onSelect: (routineId: string | null) => void;
  /** The pending sidebar request for the selected routine, if any. */
  intent?: RoutineDetailIntent | null;
  onIntentConsumed?: () => void;
  /** Open a routine on its editor or latest run; absent while browsing. */
  onIntent?: (routineId: string, action: RoutineDetailIntent) => void;
  /** The sidebar's "New routine" entry asked to open the wizard once. */
  createIntent?: boolean;
  onCreateIntentConsumed?: () => void;
}) {
  const t = useTranslations("Routines");
  const tCommon = useTranslations("Common");
  const locale = useLocale();
  const weekStart = useWeekStart();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { projects, loading: projectsLoading } = useProjects();
  const { routines: allRoutines, loading } = useRoutinesQuery();
  // The account-wide list is one cached read; the screen shows its project's.
  const routines = useMemo(
    () => allRoutines.filter((routine) => routine.project_id === projectId),
    [allRoutines, projectId],
  );
  const routineSchedulingConfigured = useRoutineSchedulingConfigured();

  const actions = useRoutineActions({ schedulingConfigured: routineSchedulingConfigured });
  const [trashTarget, setTrashTarget] = useState<Routine | null>(null);
  const [wizardStart, setWizardStart] = useState<RoutineStart | undefined>(undefined);
  // A fresh wizard per opening: its draft starts from what was given then.
  const [wizardSession, setWizardSession] = useState(0);
  const [wizardOpen, setWizardOpen] = useState(false);
  const [wizardMounted, setWizardMounted] = useState(false);
  const [homeFocusRequest, setHomeFocusRequest] = useState(0);
  const [query, setQuery] = useMobileCollectionState(projectPath(projectId, "routines"), "query", "");

  // The detail and wizard live in their own chunks, fetched at the first
  // selection (or first "+"). An idle tab is the cheapest moment to pull
  // them: the first routine click then paints without a chunk wait.
  useEffect(() => {
    if (browse || selectedId) return;
    const warm = () => {
      void import("@/components/routines/routine-detail");
      void import("@/components/routines/create-routine-wizard");
      void import("@/components/routines/routines-home");
    };
    if (typeof requestIdleCallback === "function") {
      const id = requestIdleCallback(warm, { timeout: 4000 });
      return () => cancelIdleCallback(id);
    }
    const timer = setTimeout(warm, 2000);
    return () => clearTimeout(timer);
  }, [selectedId, browse]);

  // A selection that arrives with the URL (cold load, link, palette) would
  // otherwise start its chunk and runs only after the list has resolved and
  // the pane has mounted. Starting them now overlaps both with the list read.
  useEffect(() => {
    if (browse || !selectedId) return;
    void loadRoutineDetail();
    prefetchRoutineDetail(queryClient, selectedId);
  }, [selectedId, browse, queryClient]);

  const project = useMemo(
    () => projects.find((candidate) => candidate.id === projectId) ?? null,
    [projects, projectId],
  );
  const isOwner = !!project && project.owner_id === user?.id;
  /**
   * Whether the “+” exists: scheduling is available and the account owns the
   * project. Repository availability is checked only if Numo delegates code
   * work later.
   */
  const canCreate = routineSchedulingConfigured && isOwner;

  /**
   * What the column SHOWS, in the order the week runs them. The filter does
   * not touch `routines`, which carries the selection: otherwise typing three
   * letters would skip the open routine, one time per letter. A routine is
   * searched by its name or its instruction, the two things its row and its
   * detail show.
   */
  const visible = useMemo(() => {
    const matching = query.trim()
      ? routines.filter((r) => matchesFilter(query, [r.title, r.prompt]))
      : routines;
    return orderRoutinesWithinWeek(
      matching.map((routine) => ({ ...routine, daysOfMonth: routine.days_of_month })),
      locale,
      new Date(),
      weekStart,
    );
  }, [routines, query, locale, weekStart]);

  const selected = routines.find((r) => r.id === selectedId) ?? null;

  /**
 * Publishes the open routine to Numo — “change her time”, “put her in
 * pause”, “what is she doing again? » are then resolved on this one,
 * without looking for it, exactly as the ticket panel publishes its ticket
 * and the feedback dashboard its return.
 *
 * The PROJECT leaves with it: a routine only exists in its own, and the
 * routine tools ask for it. Without a routine selected, nothing is
 * published here: the project layout already announces the project.
 */
  useAssistantContext(
    !browse && selected
      ? {
          projectId: selected.project_id,
          routineId: selected.id,
          routineTitle: selected.title,
        }
      : null,
  );

  /**
   * WHY nothing can be created here, when this is the case: the instance has
   * no scheduler, or the account does not own the project (only the owner
   * commits budget). A blank screen would read like a bug.
   */
  const emptyReason =
    !routineSchedulingConfigured
      ? "emptyNoScheduler"
      : canCreate
        ? null
        : "emptyNotOwner";
  /**
 * What the screen says when there is NO routine — the same phrase on both
 * sides, the column and the pane. A wall that prevents putting one (no
 * scheduler, no project, no owner) instead says: "create
 * your first routine" to someone who can't would be a dead end.
 */
  const emptyTitle = emptyReason
    ? t(emptyReason)
    : t("emptyTitle");

  const refresh = () => queryClient.invalidateQueries({ queryKey: routinesQueryKey() });

  /** The manual wizard, in this project: blank, or filled in from an example of the home. */
  const openWizard = (start?: RoutineStart) => {
    setWizardStart(start);
    setWizardSession((n) => n + 1);
    setWizardMounted(true);
    setWizardOpen(true);
  };

  /**
   * Every "+" leads to the routines home (MIN-983), where the user describes
   * the routine to Numo, picks an example or starts from scratch. Browsing
   * from another page, the "+" navigates to the project's Routines screen.
   */
  const goHome = () => {
    if (browse) {
      browse.onSelect(projectHref(projectId, "routines", { new: 1 }));
      return;
    }
    onSelect(null);
    setHomeFocusRequest((n) => n + 1);
  };

  // "New routine" from the Routines row of the sidebar: wait for the
  // scheduler and project ownership to be known, then show the home — or
  // say why no routine can be created here.
  useEffect(() => {
    if (!createIntent || projectsLoading) return;
    if (canCreate) goHome();
    else if (emptyReason) toast.error(t(emptyReason));
    onCreateIntentConsumed?.();
  }, [createIntent, projectsLoading, canCreate]); // eslint-disable-line react-hooks/exhaustive-deps

  const openIntent = (routine: Routine, action: RoutineDetailIntent) => {
    if (onIntent) onIntent(routine.id, action);
    else browse?.onSelect(`${routineHref(routine.id, projectId)}&action=${action}`);
  };

  /**
   * The right-click menu of a routine row (MIN-685), built from the row
   * under the pointer — not from the selection. Members read runs; only the
   * owner gets the gestures that write or spend (same rule as the pane).
   */
  const itemContextActions = (target: Element): ContextMenuAction[] => {
    const id = target.closest<HTMLElement>("[data-routine-id]")?.dataset.routineId;
    const routine = id ? routines.find((r) => r.id === id) : undefined;
    if (!routine) return [];
    const owner = isOwner;
    const pending = actions.isPending(routine.id);
    const menu: ContextMenuAction[] = [];
    menu.push({
      id: "routine-latest-run",
      label: t("openLatestRun"),
      icon: <HugeiconsIcon icon={Clock01Icon} className="size-4" />,
      disabled: !routine.last_run_at,
      onSelect: () => openIntent(routine, "latest-run"),
    });
    if (!owner) return menu;
    menu.push(
      {
        id: "routine-run-now",
        label: t("runNow"),
        icon: <HugeiconsIcon icon={PlayIcon} className="size-4" />,
        disabled: pending,
        onSelect: () => void actions.runNow(routine),
      },
      routine.enabled
        ? {
            id: "routine-pause",
            label: t("pause"),
            icon: <HugeiconsIcon icon={PauseCircleIcon} className="size-4" />,
            disabled: pending,
            onSelect: () => actions.toggleEnabled(routine, false),
          }
        : {
            id: "routine-resume",
            label: t("resume"),
            icon: <HugeiconsIcon icon={PlayCircleIcon} className="size-4" />,
            disabled: pending || !routineSchedulingConfigured,
            onSelect: () => actions.toggleEnabled(routine, true),
          },
      {
        id: "routine-edit",
        label: tCommon("edit"),
        icon: <HugeiconsIcon icon={Edit04Icon} className="size-4" />,
        onSelect: () => openIntent(routine, "edit"),
      },
      {
        id: "routine-trash",
        label: tCommon("moveToTrash"),
        icon: <HugeiconsIcon icon={Delete02Icon} className="size-4" />,
        variant: "destructive",
        disabled: pending,
        transfersFocus: true,
        onSelect: () => setTrashTarget(routine),
      },
    );
    return menu;
  };

  // ⇧-click multi-selection (MIN-873). Numo gets every selected routine; the
  // writes only reach them when the user owns the project (the owner's budget
  // pays for a routine, so only the owner changes one).
  const tBulk = useTranslations("BulkActions");
  const { openIntent: openNumo } = useAssistantPanelActions();
  const routineSelection = useEntitySelection(routines);
  const selectedRoutines = routineSelection.selected;
  const ownedSelected = isOwner ? selectedRoutines : [];
  const askNumoAboutRoutines = () => {
    openNumo({
      source: selectedRoutines.length > 1 ? "bulk" : "routine",
      action: "discuss",
      projectId,
      pageContext: {
        projectId,
        ...selectedItemsPageContext("routine", selectedRoutines),
      },
    });
  };
  const toPause = ownedSelected.filter((routine) => routine.enabled);
  const toResume = ownedSelected.filter((routine) => !routine.enabled);
  const bulkRoutineActions: EntityBulkAction[] = [
    ...(ownedSelected.length > 0
      ? [{
          id: "routines-run-now",
          title: tBulk("runRoutinesNow", { count: ownedSelected.length }),
          icon: PlayIcon,
          keywords: ["run", "now", "start", "lancer", "exécuter"],
          // Each run consumes usage, like the row menu's "Run now".
          run: () => {
            for (const routine of ownedSelected) void actions.runNow(routine);
          },
        }]
      : []),
    ...(toPause.length > 0
      ? [{
          id: "routines-pause",
          title: tBulk("pauseRoutines", { count: toPause.length }),
          icon: PauseCircleIcon,
          keywords: ["pause", "disable", "stop", "désactiver"],
          run: () => {
            for (const routine of toPause) actions.toggleEnabled(routine, false);
            toast.success(tBulk("routinesPaused", { count: toPause.length }));
          },
        }]
      : []),
    ...(toResume.length > 0
      ? [{
          id: "routines-resume",
          title: tBulk("resumeRoutines", { count: toResume.length }),
          icon: PlayCircleIcon,
          keywords: ["resume", "enable", "start", "activer", "reprendre"],
          run: () => {
            // Resuming needs the scheduler; the action says why it refuses.
            if (!routineSchedulingConfigured) {
              toast.error(t("unavailableScheduler"));
              return;
            }
            for (const routine of toResume) actions.toggleEnabled(routine, true);
            toast.success(tBulk("routinesResumed", { count: toResume.length }));
          },
        }]
      : []),
  ];
  const trashSelectedRoutines = async () => {
    const targets = ownedSelected;
    const removed = await Promise.all(targets.map((routine) => actions.remove(routine)));
    const trashed = removed.filter(Boolean).length;
    if (trashed > 0) toast.success(tBulk("trashedRoutines", { count: trashed }));
    if (selectedId && targets.some((routine, i) => removed[i] && routine.id === selectedId)) onSelect(null);
    routineSelection.clear();
  };

  const trashDialog = (
    <RoutineTrashDialog
      routine={trashTarget}
      open={trashTarget !== null}
      onOpenChange={(open) => { if (!open) setTrashTarget(null); }}
      onConfirm={() => {
        const routine = trashTarget;
        if (!routine) return;
        void actions.remove(routine).then((removed) => {
          if (removed && routine.id === selectedId) onSelect(null);
        });
      }}
    />
  );

  const list = loading ? (
    // The rows' own shape: a title over its cadence. Tinted with the
    // foreground like the code review list's, since the default skeleton gray
    // disappears on the sidebar's background.
    <div aria-busy="true" data-testid="routine-list-skeleton" className="flex flex-col gap-1 pt-2">
      {Array.from({ length: 3 }, (_, row) => (
        <div key={row} className={cn("flex flex-col gap-1.5 py-2", ROUTINE_ROW_INDENT)}>
          <Skeleton className="h-3.5 w-40 rounded-md bg-foreground/10" />
          <Skeleton className="h-3 w-28 rounded-md bg-foreground/10" />
        </div>
      ))}
    </div>
  ) : routines.length === 0 ? (
    /* NO routine in the project: a sentence and, for the owner, the button
       that leads to the routines home, where the examples are. */
    <div className="px-3 py-6">
      <EmptyScene icon={ROUTINE_ICON} title={emptyTitle} size="compact">
        {canCreate ? (
          <Button size="sm" onClick={() => goHome()}>
            <HugeiconsIcon icon={Add01Icon} />
            {t("createFirst")}
          </Button>
        ) : null}
      </EmptyScene>
    </div>
  ) : query.trim() && visible.length === 0 ? (
    // The filter has simply emptied the list: a discrete line is enough, the
    // column is not empty, it is restricted.
    <p className="px-4 py-6 text-center text-sm text-muted-foreground">
      {tCommon("noFilterMatch")}
    </p>
  ) : (
    // The same rhythm as the other secondary sidebars (objectives, feedback,
    // pull requests): a gap between rows and a roomier row.
    <div className="flex flex-col gap-1 pt-2 pb-4">
      {visible.map((routine) => (
        <RoutineRow
          key={routine.id}
          projectId={projectId}
          routine={routine}
          selected={routine.id === selectedId}
          onSelect={() => onSelect(routine.id)}
          onIntent={() => {
            void loadRoutineDetail();
            prefetchRoutineDetail(queryClient, routine.id);
          }}
          picked={routineSelection.isSelected(routine.id)}
          onTogglePicked={browse ? undefined : routineSelection.toggle}
        />
      ))}
    </div>
  );

  const sidebar = (
      <CollectionSidebar browse={browse}
        onBlankClick={routineSelection.clear}
        title={t("title")}
        itemContextActions={itemContextActions}
        hiddenOnMobile
        filter={{
          value: query,
          onChange: setQuery,
          placeholder: t("filterPlaceholder", { count: routines.length }),
          clearLabel: tCommon("clearFilter"),
        }}
        actions={
          /* The “+” of the column. It ONLY exists when the account owns the
             project: a button that leads to a 403 is not displayed. */
          canCreate ? (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  size="icon-sm"
                  variant="ghost"
                  onClick={() => goHome()}
                  className={SIDEBAR_HEADER_ACTION_CLASS}
                  aria-label={t("newRoutine")}
                >
                  <HugeiconsIcon icon={Add01Icon} className="size-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>{t("newRoutine")}</TooltipContent>
            </Tooltip>
          ) : undefined
        }
      >
        {list}
      </CollectionSidebar>
  );

  const wizard = wizardMounted ? (
        <CreateRoutineWizard
          key={wizardSession}
          open={wizardOpen}
          onOpenChange={setWizardOpen}
          initialProjectId={projectId}
          start={wizardStart}
          onCreated={(routine) => {
            void refresh();
            onSelect(routine.id);
          }}
        />
      ) : null;

  if (browse) return <>{sidebar}{wizard}{trashDialog}</>;

  return (
    <>
      {sidebar}

      <div
        className="flex min-h-0 min-w-0 flex-1 flex-col"
      >
        {selected ? (
          <RoutineDetail
            key={selected.id}
            routine={selected}
            project={project}
            isOwner={isOwner}
            onChanged={() => void refresh()}
            onDeleted={() => {
              onSelect(null);
              void refresh();
            }}
            intent={intent}
            onIntentConsumed={onIntentConsumed}
          />
        ) : loading ? (
          /* The page's own skeleton while loading: announcing "no routine"
             before having the answer would flash an empty state on a list
             that is not empty, and a blank pane read as nothing coming. */
          <RoutineDetailSkeleton />
        ) : projectsLoading ? (
          // Whether the home can be offered is not known yet.
          <MobileContentHeader title={t("title")} />
        ) : canCreate ? (
          /* Nothing selected: the routines home (MIN-983), where a routine
             starts — described to Numo, from an example, or by hand. */
          <RoutinesHome
            projectId={projectId}
            focusRequest={homeFocusRequest}
            onStartFresh={openWizard}
          />
        ) : routines.length === 0 ? (
          /* NO routine and no way to create one: the pane says WHY, in large,
             the same sentence as the column. */
          <>
            <MobileContentHeader title={t("title")} />
            <div className="flex flex-1 flex-col items-center justify-center p-6">
              <EmptyScene icon={ROUTINE_ICON} title={emptyTitle} />
            </div>
          </>
        ) : (
          <>
            <MobileContentHeader title={t("title")} />
            <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6">
              <p className="text-sm text-muted-foreground">{t("noSelection")}</p>
            </div>
          </>
        )}
      </div>

      {wizard}
      {trashDialog}

      <BulkIssueActionsPresence>
        {selectedRoutines.length > 0 && (
          <BulkEntityActions
            key="bulk-routine-actions"
            surface="routines"
            placeholder={tBulk("routinesPlaceholder", { count: selectedRoutines.length })}
            label={tBulk("selectedRoutines", { count: selectedRoutines.length })}
            count={selectedRoutines.length}
            actions={bulkRoutineActions}
            trash={ownedSelected.length > 0 ? {
              title: tBulk("trashRoutinesConfirm", { count: ownedSelected.length }),
              onConfirm: trashSelectedRoutines,
            } : undefined}
            onAskNumo={askNumoAboutRoutines}
            onClear={routineSelection.clear}
          />
        )}
      </BulkIssueActionsPresence>
    </>
  );
}

/**
 * A routine in the list: its title, and its cadence in the sub-line - this is the
 * question that we ask ourselves when browsing the column ("this one runs
 * when?"). A dull point when it is paused, an alert point when
 * its last passage was skipped.
 */
/** Rows sit flush with the column's filter field. */
const ROUTINE_ROW_INDENT = "pl-3";

function RoutineRow({
  projectId,
  routine,
  selected,
  picked = false,
  onSelect,
  onIntent,
  onTogglePicked,
}: {
  projectId: string;
  routine: Routine;
  selected: boolean;
  /** Taken in the multi-selection (MIN-873). */
  picked?: boolean;
  onSelect: () => void;
  /** Browsing intent (hover, focus, pointer down): warms the pane's reads. */
  onIntent?: () => void;
  /** ⇧-click: adds the routine to the selection or takes it out. */
  onTogglePicked?: (routineId: string) => void;
}) {
  const t = useTranslations("Routines");
  const locale = useLocale();
  const weekStart = useWeekStart();
  const statusT = useTranslations("Status");
  const cadence = routine.trigger && routine.trigger.type !== "schedule" ? (routine.trigger.type === "database" ? t("trigger_database") : (routine.trigger.status ? t("triggerWithTarget", { trigger: t(`event_${routine.trigger.event.replaceAll(".", "_")}` as "event_issue_created"), target: statusT(routine.trigger.status as "triage") }) : t(`event_${routine.trigger.event.replaceAll(".", "_")}` as "event_issue_created"))) : describeSchedule(
    {
      frequency: routine.frequency,
      hour: routine.hour,
      minute: routine.minute,
      weekdays: routine.weekdays,
      daysOfMonth: routine.days_of_month,
      timezone: routine.timezone,
    },
    (key, values) => t(key, values),
    // Without the time zone: on a column line, “(Europe/Paris)” takes more
    // more space than the cadence itself. It reads in the routine.
    { locale, omitTimezone: true, weekStart },
  );

  return (
    <button
      type="button"
      data-sidebar-filter-result
      aria-current={selected ? "true" : undefined}
      data-navigation-href={routineHref(routine.id, projectId)}
      data-routine-id={routine.id}
      aria-pressed={onTogglePicked ? picked : undefined}
      onPointerEnter={onIntent}
      onFocus={onIntent}
      onPointerDown={onIntent}
      onClick={(event) => {
        if (event.shiftKey && onTogglePicked) {
          event.preventDefault();
          onTogglePicked(routine.id);
          return;
        }
        onSelect();
      }}
      className={cn(
        // `pr-3` and not `pr-2`: the status point (paused, missed passage)
        // touched the right edge of the column.
        "flex items-center gap-2 rounded-lg py-2 pr-3 text-left outline-none transition-colors",
        ROUTINE_ROW_INDENT,
        // Taken in the selection, the triage's shade alone says it.
        picked ? "bg-primary/10" : selected ? SIDEBAR_ROW_SELECTED_CLASS : SIDEBAR_ROW_HOVER_CLASS,
      )}
    >
      <span className="flex min-w-0 flex-1 flex-col">
        <TruncatedText
          text={routine.title}
          className={cn(
            "truncate text-sm",
            routine.enabled ? "" : "text-muted-foreground",
          )}
        />
        <span className="truncate text-xs text-muted-foreground">{cadence}</span>
      </span>
      {routine.last_error ? (
        <span
          role="img"
          className="size-2 shrink-0 rounded-full bg-warning"
          aria-label={t("lastErrorBadge")}
        />
      ) : !routine.enabled ? (
        <span
          role="img"
          className="size-2 shrink-0 rounded-full bg-muted-foreground/40"
          aria-label={t("paused")}
        />
      ) : null}
    </button>
  );
}
