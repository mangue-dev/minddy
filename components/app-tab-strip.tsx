"use client";
import { HugeiconsIcon } from "@hugeicons/react";
import { Add01Icon, Alert01Icon, AlertCircleIcon, Cancel01Icon, Home01Icon, MoreHorizontalIcon, PencilEdit02Icon } from "@hugeicons/core-free-icons";
import { memo, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  DndContext,
  DragOverlay,
  MouseSensor,
  closestCenter,
  useSensor,
  useSensors,
  type CollisionDetection,
  type Modifier,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { CodeUnreadDot } from "@/components/code-agent/code-activity-signal";
import { DragCursor } from "@/components/drag-cursor";
import { DRAG_ACTIVATION_DISTANCE, HORIZONTAL_DRAG, SETTLE_DROP_ANIMATION } from "@/lib/drag-feel";
import {
  SortableContext,
  arrayMove,
  horizontalListSortingStrategy,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useDragAnnouncements, useStripInstructions, dragAnnouncementHost } from "@/lib/use-drag-announcements";
import { useStableCallback } from "@/lib/use-stable-callback";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { useAppTabs } from "@/lib/app-tabs-context";
import { usePendingNavigation } from "@/lib/pending-navigation";
import { useProjects } from "@/lib/projects-context";
import { appTabRoute } from "@/lib/app-tab-location";
import { DEFAULT_ADMIN_TAB, resolveAdminTab } from "@/lib/admin-tabs";
import { APP_TAB_MAX_NAME, type AppTab } from "@/lib/app-tabs";
import { useOpenPullRequestCountQuery } from "@/lib/use-pull-request-queries";
import { useCodeActivitySignals } from "@/lib/code-agent/code-activity";
import { usePlanGates } from "@/lib/use-billing-query";
import { useAppTabMetadata } from "@/lib/use-app-tab-metadata";
import { appTabIndicator, type AppTabIndicator } from "@/lib/app-tab-indicators";
import type { AppTabsSession } from "@/lib/app-tabs-session";
import type { Project } from "@/lib/types";
import type { ObjectiveStatus } from "@/lib/objective-validation";
import { NotificationBadge } from "./notification-badge";
import { countLabel } from "./nav-badge";
import { useNotifications } from "@/lib/use-notifications";
import { useMyInvitations } from "@/lib/use-invitations-query";
import { useSmartAssignWarningsQuery } from "@/lib/use-smart-assign-warnings-query";
import { useTriageCountsQuery } from "@/lib/use-triage-counts-query";
import { AppTabIcon } from "./app-tab-icon";
import { AppTabItem } from "./app-tab-item";
import { AppTabActiveShape } from "./app-tab-active-shape";
import { AppTabSkeleton } from "./app-tab-skeleton";
import { Tooltip, TooltipContent, TooltipTrigger } from "./ui/tooltip";
import { KbdSequence } from "./ui/kbd";
import { useModKey } from "@/lib/keyboard/use-mod-shortcut";
import type { MessageKey } from "@/lib/i18n-keys";
import { AppTooltip } from "@/components/ui/app-tooltip";

const routeLabels: Record<string, MessageKey<"Nav">> = {
  home: "home", all: "myIssues", inbox: "inbox", routines: "routines",
  "pull-requests": "pullRequests", agents: "agentsPage", library: "library", trash: "trash", settings: "settings", billing: "billing",
  admin: "adminDashboard", pages: "pages", tickets: "tickets", objectives: "objectives", feedback: "feedback", triage: "triage",
};

/** Right padding of the strip's outer container (`pr-2`) — never tab room. */
const RAIL_PAD_RIGHT = 8;
/** The strip's left padding: the room of the first tab's left curve, which
 *  the strip's own clipping would otherwise cut when the tabs start after
 *  the window's buttons and the sidebar toggle. A matching negative margin
 *  keeps the tabs in place. */
const RAIL_PAD_LEFT = 12;
/** Slack the tab fit always keeps free before the "more tabs" menu takes over. */
const RAIL_MARGIN = 16;
/** Room the tab list keeps on each side for the curves at the active tab's
 *  feet (`px-3`, MIN-1226), taken
 *  back by an equal negative margin so the tabs stay where they were. */
const FLARE_ROOM = 12;
/** Extra space before the "+" (or the "more tabs" menu), on top of the tab
 *  gap: as far from the last tab as from the pane below it (8px). */
const NEW_TAB_OFFSET = 4;
/** Module-level, so the sensors keep their identity across strip renders. */
const MOUSE_SENSOR_OPTIONS = { activationConstraint: { distance: DRAG_ACTIVATION_DISTANCE } };

export function AppTabStrip({ onNewTab, onNewTabWarm }: { onNewTab: () => void; onNewTabWarm?: () => void }) {
  const { tabs: sessionTabs, activeId, session, busy, error, loading, loadError, reload } = useAppTabs();
  // The order a drop asked for, shown in the very render that ends the drag:
  // the session applies the move through its queue a moment later, and in
  // between dnd-kit has already reset the tab, which jumped back to its old
  // place before moving. Bound to the tabs it was computed from, so the
  // session's next list, reordered by then, simply takes over.
  const [dropOrder, setDropOrder] = useState<{ base: AppTab[]; tabs: AppTab[] } | null>(null);
  const tabs = dropOrder && dropOrder.base === sessionTabs ? dropOrder.tabs : sessionTabs;
  const { projects } = useProjects();
  const projectById = useMemo(() => new Map(projects.map((project) => [project.id, project])), [projects]);
  const t = useTranslations("AppTabs");
  const nav = useTranslations("Nav");
  const common = useTranslations("Common");
  const tFamily = useTranslations("IssueFamily");
  const tAdmin = useTranslations("Admin");
  const modKey = useModKey();
  // The active tab names the destination as soon as the shell shows it, like
  // the sidebar and the skeleton, rather than once the router commits it.
  const pendingHref = usePendingNavigation()?.href;
  const activeHref = pendingHref ?? session.getActiveHref();
  const hrefs = tabs.map((tab) => tab.id === activeId ? activeHref ?? tab.href : tab.href);
  const { pageById, objectiveById, prById, routineById, issueById, sessionById } = useAppTabMetadata(hrefs);

  // Notification badges on the tabs follow the same rules as the sidebar
  // (MIN-695): each tab carries its page's sidebar badge, from the same
  // queries, so inactive tabs stay current too. They sit ON the tab icon's
  // top-right corner, drawn plain — no pill, no ring — as if laid directly
  // over the icon.
  const openPrCount = useOpenPullRequestCountQuery();
  const { agentsAllowed } = usePlanGates();
  const { unreadCount } = useNotifications();
  const { invitations } = useMyInvitations();
  const { warnings: smartAssignWarnings } = useSmartAssignWarningsQuery();
  const { counts: triageCounts } = useTriageCountsQuery();
  const codeSignals = useCodeActivitySignals();
  const indicatorData = {
    openPullRequests: agentsAllowed ? openPrCount : 0,
    inbox: unreadCount + invitations.length,
    smartAssignWarning: smartAssignWarnings.length > 0,
    agents: codeSignals.unreadSessionId ? codeSignals.awaitsAnswer ? "question" as const : "unread" as const : null,
    triageCounts,
  };
  const sectionBadges = (section: string, projectId: string | null): ReactNode =>
    tabBadge(appTabIndicator({ section, projectId }, indicatorData), nav);

  const strip = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  // A dragged tab stays within the tab list's content box: never past the
  // first tab's place on the left, never past the last one's on the right,
  // before the "+" and the "more tabs" menu. The list clips anything wider,
  // and its side padding is the room the active tab's curves need.
  const dragModifiers = useMemo<Modifier[]>(() => [...HORIZONTAL_DRAG, ({ transform, draggingNodeRect }) => {
    const element = list.current;
    if (!element || !draggingNodeRect) return transform;
    const box = element.getBoundingClientRect();
    const style = getComputedStyle(element);
    const min = box.left + Number.parseFloat(style.paddingLeft) - draggingNodeRect.left;
    const max = box.right - Number.parseFloat(style.paddingRight) - draggingNodeRect.right;
    return { ...transform, x: Math.min(Math.max(transform.x, min), Math.max(max, min)) };
  }], []);
  const sensors = useSensors(useSensor(MouseSensor, MOUSE_SENSOR_OPTIONS));
  const [dragged, setDragged] = useState<string | null>(null);
  const [focused, setFocused] = useState<string | null>(null);
  const [renaming, setRenaming] = useState<AppTab | null>(null);
  const [name, setName] = useState("");
  // The strip never scrolls: tabs shrink, and the tail hides behind the
  // "more tabs" menu. This is the width the whole strip may occupy, measured
  // on the OUTER container (flex-1 min-w-0 — its width does not depend on
  // content); the rail itself is content-sized, capped so the trailing
  // button stays visible right after the last tab. The content box is what
  // counts: the container's own right padding must not pass for room the
  // tabs may occupy — counting it made the row overflow and clipped the
  // trailing buttons instead of yielding them to the "more tabs" menu.
  const [available, setAvailable] = useState(0);
  useEffect(() => {
    const rail = strip.current;
    if (!rail) return;
    const measure = (entries: ResizeObserverEntry[]) => setAvailable(entries[0].contentRect.width);
    const observer = new ResizeObserver(measure);
    observer.observe(rail);
    setAvailable(rail.clientWidth - RAIL_PAD_LEFT - RAIL_PAD_RIGHT);
    return () => observer.disconnect();
  }, []);
  const focusId = focused && tabs.some((tab) => tab.id === focused) ? focused : activeId;
  const close = useCallback((id: string) => {
    void session.close(id).then(() => {
      const active = session.getSnapshot().activeId;
      strip.current?.querySelector<HTMLElement>(`[data-app-tab-id="${active}"]`)?.focus();
    });
  }, [session]);
  const rename = useCallback((tab: AppTab) => { setName(tab.custom_name ?? ""); setRenaming(tab); }, []);
  const errorKey = error === "save_failed" ? "saveFailed" : error === "conflict" ? "conflict" : error === "last_tab" ? "lastTab" : error === "destination_unavailable" ? "destinationUnavailable" : "syncFailed";
  // Stable drag wiring: the strip re-renders for each of its badge queries,
  // and dnd-kit then keeps its context and the memoized tabs (MIN-875).
  const collisionDetection: CollisionDetection = useStableCallback((args) => {
    const source = tabs.find((tab) => tab.id === String(args.active.id));
    if (!source) return [];
    return closestCenter({
      ...args,
      droppableContainers: args.droppableContainers.filter((container) =>
        tabs.some((tab) => tab.id === String(container.id) && tab.pinned === source.pinned)
      ),
    });
  });
  const finishDrag = useStableCallback((event: DragEndEvent) => {
    setDragged(null);
    const active = String(event.active.id);
    const over = event.over ? String(event.over.id) : null;
    if (!over || active === over) return;
    const source = tabs.find((tab) => tab.id === active);
    const target = tabs.find((tab) => tab.id === over);
    if (!source || !target || source.pinned !== target.pinned) return;
    const group = tabs.filter((tab) => tab.pinned === source.pinned);
    const from = group.findIndex((tab) => tab.id === active);
    const to = group.findIndex((tab) => tab.id === over);
    const reordered = arrayMove(group, from, to);
    let next = 0;
    setDropOrder({
      base: sessionTabs,
      tabs: sessionTabs.map((tab) => (tab.pinned === source.pinned ? reordered[next++] : tab)),
    });
    void session.move(active, reordered[to + 1]?.id ?? null);
  });
  const draggedTab = dragged ? tabs.find((tab) => tab.id === dragged) : undefined;
  const describe = (tab: AppTab) => {
    const route = appTabRoute(tab.id === activeId ? activeHref ?? tab.href : tab.href);
    const { section, projectId, objectiveId, familyId, view: viewParam, prId, routineId, sessionId, adminTab } = route;
    const pageId = route.pageId;
    const project = projectId ? projectById.get(projectId) : undefined;
    const objective = objectiveId ? objectiveById.get(objectiveId) : undefined;
    const page = pageId ? pageById.get(pageId) : undefined;
    const prRef = prId ? prById.get(prId) : undefined;
    const routine = routineId ? routineById.get(routineId) : undefined;
    const familyParent = familyId ? issueById.get(familyId) : undefined;
    const sectionLabel = nav(routeLabels[section] ?? "home");
    // The tab names its CONTENT first: a pinned page, a selected PR,
    // routine or code conversation reads by itself; without one, the section-project pair stands.
    const contentLabel = page?.title || (prRef ? `#${prRef.number}${prRef.title ? ` ${prRef.title}` : ""}` : null) || routine?.title
      || (sessionId ? sessionById.get(sessionId)?.title : null) || null;
    // A board scoped to one issue family names its parent (with the project,
    // like every project tab); the cycle mode of the global board is its own
    // screen, not "All issues".
    const scopeLabel = familyParent
      ? `${tFamily("tabTitle", { parent: familyParent.title })} - ${project?.name ?? t("unavailableProject")}`
      : viewParam === "cycle"
        ? t("cycleTab")
        // The admin dashboard names the tab it is on, like a project tab
        // names its project: “Instance - Administration”.
        : section === "admin"
          ? `${tAdmin(`tabs.${resolveAdminTab(adminTab) ?? DEFAULT_ADMIN_TAB}`)} - ${sectionLabel}`
          : null;
    const label = tab.custom_name ?? (objective?.name ?? (contentLabel ?? (scopeLabel ?? (projectId ? `${sectionLabel} - ${project?.name ?? t("unavailableProject")}` : sectionLabel))));
    // EXPERIMENT (to revert): composite = project orb + screen icon.
    const composite = Boolean(projectId && project);
    const pageIcon = page?.icon;
    return { section, projectId, project, objectiveId, objective, familyId, pageIcon, composite, label };
  };
  // Which tabs stay on the rail and how wide the regular ones get: they all
  // shrink to a shared width while that fits, then the tail collapses to its
  // minimum and hides behind the "more tabs" menu. Pinned tabs keep their
  // exact size. Unmeasured rail (first paint) → everything visible.
  const described = tabs.map((tab) => ({ tab, view: describe(tab) }));
  const tabAnnouncements = useDragAnnouncements((id) =>
    described.find(({ tab }) => tab.id === id)?.view.label);
  const tabInstructions = useStripInstructions("tab");
  const accessibility = useMemo(
    () => ({ announcements: tabAnnouncements, screenReaderInstructions: tabInstructions, container: dragAnnouncementHost() }),
    [tabAnnouncements, tabInstructions],
  );
  const startDrag = useCallback((event: DragStartEvent) => setDragged(String(event.active.id)), []);
  const cancelDrag = useCallback(() => setDragged(null), []);
  const moveWithKeys = useStableCallback((tab: AppTab, event: React.KeyboardEvent<HTMLDivElement>) => {
    if (!event.altKey || !event.shiftKey || !["ArrowLeft", "ArrowRight"].includes(event.key)) return;
    event.preventDefault(); event.stopPropagation();
    const group = tabs.filter((row) => row.pinned === tab.pinned);
    const index = group.findIndex((row) => row.id === tab.id);
    if (event.key === "ArrowLeft" && index > 0) void session.move(tab.id, group[index - 1].id);
    if (event.key === "ArrowRight" && index < group.length - 1) void session.move(tab.id, group[index + 2]?.id ?? null);
  });
  const PINNED_COMPOSITE_W = 52;
  // A pinned tab with one icon is a square at least: as wide as the tab is
  // tall, never taller than wide.
  const PINNED_W = 40;
  // Regular tabs stop shrinking while the label still has a few words: below
  // this floor the tail hides behind the "more tabs" menu instead of robbing
  // the label down to a stray letter next to the two icons.
  const REGULAR_MIN_W = 140;
  const REGULAR_MAX_W = 200;
  const TAB_GAP = 4;
  // The trailing "+" sits right after the last tab, never pushed to the right
  // edge: the rail is content-sized, capped so this button (and the error
  // buttons, when present) keep their room. Overflowing tabs add the "more
  // tabs" button before it, which the fit reserves only then.
  const BUTTON_W = 28;
  const buttonReserve = BUTTON_W + TAB_GAP + NEW_TAB_OFFSET
    + ((loadError || error) ? BUTTON_W + TAB_GAP : 0)
    + (error === "destination_unavailable" ? BUTTON_W + TAB_GAP : 0)
    // Dynamic margin the fit never eats into: the measurement is not trusted
    // to the last pixel, and a row that ends flush at the container edge
    // leaves no room for the trailing buttons to breathe. Reaching the margin
    // is what tips the tail behind the "more tabs" menu — unpinned tabs
    // shrink uniformly to their floor first, the menu takes over after.
    + RAIL_MARGIN;
  const pinnedWidth = (composite: boolean) => (composite ? PINNED_COMPOSITE_W : PINNED_W);
  let visible = described;
  let hidden: typeof described = [];
  let regularWidth = REGULAR_MAX_W;
  if (available > 0) {
    const railBudget = Math.max(available - buttonReserve, 0);
    const minOf = ({ tab, view }: (typeof described)[number]) => (tab.pinned ? pinnedWidth(view.composite) : REGULAR_MIN_W);
    const minTotal = described.reduce((sum, d, i) => sum + minOf(d) + (i ? TAB_GAP : 0), 0);
    if (minTotal <= railBudget) {
      const regular = described.filter((d) => !d.tab.pinned).length;
      const pinnedTotal = described.reduce((sum, d) => sum + (d.tab.pinned ? pinnedWidth(d.view.composite) : 0), 0);
      regularWidth = regular
        ? Math.min(REGULAR_MAX_W, Math.floor((railBudget - pinnedTotal - (described.length - 1) * TAB_GAP) / regular))
        : REGULAR_MAX_W;
    } else {
      const overflowBudget = Math.max(railBudget - BUTTON_W - TAB_GAP, 0);
      let used = 0;
      let count = 0;
      for (const d of described) {
        const cost = minOf(d) + (count ? TAB_GAP : 0);
        if (used + cost > overflowBudget) break;
        used += cost;
        count++;
      }
      count = Math.max(count, 1);
      visible = described.slice(0, count);
      hidden = described.slice(count);
      // The tabs that stay share the room the next one could not take, so the
      // row reaches the "more tabs" menu at the strip's end rather than
      // stopping short of it at their floor width.
      const regular = visible.filter((d) => !d.tab.pinned).length;
      const pinnedTotal = visible.reduce((sum, d) => sum + (d.tab.pinned ? pinnedWidth(d.view.composite) : 0), 0);
      regularWidth = regular
        ? Math.min(REGULAR_MAX_W, Math.max(REGULAR_MIN_W,
            Math.floor((overflowBudget - pinnedTotal - (visible.length - 1) * TAB_GAP) / regular)))
        : REGULAR_MIN_W;
    }
  }
  const visibleKey = visible.map(({ tab }) => tab.id).join(" ");
  // Same ids, same array: a fresh one would refresh every sortable tab.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const visibleIds = useMemo(() => visibleKey ? visibleKey.split(" ") : [], [visibleKey]);
  return <>
    {/* The tabs stand on the bar's bottom edge, where the content pane begins:
        the active one opens into it (MIN-1226). The strip clips sideways
        only, so that tab still covers the pane's top border below the bar;
        the buttons after the tabs sit on the bar's midline, with the tabs'
        icons and labels. */}
    <div ref={strip} className="-ml-3 flex min-w-0 flex-1 items-end gap-1 self-stretch overflow-x-clip pr-2 pl-3">
      <div ref={list} role="tablist" aria-label={t("label")} aria-busy={loading || busy}
        className="relative -mx-3 flex min-w-0 items-end gap-1 self-stretch overflow-x-clip px-3"
        style={available > 0
          ? { maxWidth: Math.max(available - buttonReserve - (hidden.length > 0 ? BUTTON_W + TAB_GAP : 0), 0) + 2 * FLARE_ROOM }
          : undefined}
        onKeyDown={(event) => {
          const controls = [...event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]')];
          const index = controls.indexOf(document.activeElement as HTMLButtonElement);
          if (index < 0) return;
          let next: number;
          if (event.key === "ArrowRight") next = (index + 1) % controls.length;
          else if (event.key === "ArrowLeft") next = (index + controls.length - 1) % controls.length;
          else if (event.key === "Home") next = 0;
          else if (event.key === "End") next = controls.length - 1;
          else return;
          event.preventDefault(); controls[next]?.focus();
        }}>
        <AppTabActiveShape layoutKey={`${activeId} ${visibleKey} ${regularWidth} ${available}`} dragging={dragged != null} />
        <DndContext sensors={sensors} collisionDetection={collisionDetection} modifiers={dragModifiers}
          accessibility={accessibility}
          onDragStart={startDrag}
          onDragCancel={cancelDrag} onDragEnd={finishDrag}>
        <DragCursor />
        <SortableContext items={visibleIds} strategy={horizontalListSortingStrategy}>
        {visible.map(({ tab, view }) => {
          const { section, projectId, project, objectiveId, objective, pageIcon, composite, label } = view;
          const indicator = appTabIndicator({ section, projectId: projectId ?? null }, indicatorData);
          return <SortableAppTab key={tab.id} disabled={busy} onMoveKey={moveWithKeys}
            tab={tab} active={tab.id === activeId} focusable={tab.id === focusId} label={label}
            section={section} project={project} projectId={projectId ?? null}
            objectiveColor={objectiveId ? objective?.color ?? null : undefined}
            objectiveStatus={objectiveId ? objective?.status : undefined}
            pageIcon={pageIcon} composite={composite}
            indicatorKind={indicator?.kind} indicatorLabel={indicator?.kind === "count" ? indicator.label : undefined}
            indicatorCount={indicator?.kind === "count" ? indicator.count : undefined}
            busy={busy} last={tabs.length <= 1} width={tab.pinned ? undefined : regularWidth}
            session={session} onClose={close} onRename={rename} onFocusTab={setFocused} />;
        })}
        </SortableContext>
        <DragOverlay dropAnimation={SETTLE_DROP_ANIMATION} modifiers={dragModifiers}>
          {draggedTab && (() => {
            const { section, projectId, project, objectiveId, objective, composite, label } = describe(draggedTab);
            const activeCopy = draggedTab.id === activeId;
            // The dragged tab looks like the tab itself, which its place in
            // the row stops showing, and covers the tabs it passes over. The
            // active one does it with its shape on the pane, which follows
            // this copy and rises above the other tabs (AppTabActiveShape);
            // another one with the solid chrome color, in the tab's outline.
            return <div data-app-tab-drag-overlay data-active={activeCopy || undefined} className={cn(
              "flex h-10 items-center pb-1 text-sm",
              draggedTab.pinned ? `${composite ? "w-[52px]" : "w-10"} justify-center` : "gap-2 pr-7 pl-2.5",
              activeCopy
                ? "text-sidebar-foreground"
                : "rounded-t-[14px] bg-[var(--desktop-sidebar-solid,var(--sidebar))] text-muted-foreground",
            )}
              style={draggedTab.pinned ? undefined : { width: regularWidth }}>
              <AppTabIcon section={section} project={project} projectId={projectId}
                objectiveColor={objectiveId ? objective?.color ?? null : undefined}
                  objectiveStatus={objectiveId ? objective?.status : undefined} />
              {!draggedTab.pinned && <span className="truncate">{label}</span>}
            </div>;
          })()}
        </DragOverlay>
        </DndContext>
        {loading && tabs.length === 0 && <AppTabSkeleton label={t("loading")} />}
      </div>
      {/* Tabs that do not fit stay one menu away, before the "+" that ends
          the strip (MIN-1207). */}
      {hidden.length > 0 ? (
        <DropdownMenu>
          <AppTooltip label={t("moreTabs")}>
            <DropdownMenuTrigger asChild>
              <button type="button" aria-label={t("moreTabs")}
                className="mb-2 ml-1 flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-sidebar-accent focus-visible:ring-2 focus-visible:ring-ring">
                <HugeiconsIcon icon={MoreHorizontalIcon} className="size-4" aria-hidden />
              </button>
            </DropdownMenuTrigger>
          </AppTooltip>
          <DropdownMenuContent align="end" className="max-h-80 overflow-y-auto">
            {hidden.map(({ tab, view }) => {
              // A hidden tab closes from its row, as a linked issue unlinks
              // from its row: a trailing cross, or Delete with the row
              // focused. The menu stays open to close several in a row.
              const closable = !tab.pinned && !busy && tabs.length > 1;
              const closeHidden = () => { if (closable) void session.close(tab.id); };
              const stop = (event: { stopPropagation: () => void }) => event.stopPropagation();
              return <DropdownMenuItem key={tab.id} className={closable ? "group/hidden-tab pr-1" : undefined}
                onPointerEnter={() => session.prefetch(tab.href)} onFocus={() => session.prefetch(tab.href)}
                onSelect={() => { if (!busy) void session.activate(tab.id); }}
                onKeyDown={(event) => {
                  if (event.key !== "Delete" && event.key !== "Backspace") return;
                  event.preventDefault();
                  closeHidden();
                }}>
                <AppTabIcon section={view.section} project={view.project} projectId={view.projectId}
                  objectiveColor={view.objectiveId ? view.objective?.color ?? null : undefined}
                  objectiveStatus={view.objectiveId ? view.objective?.status : undefined} />
                <span className="truncate">{view.label}</span>
                <span className="ml-auto flex shrink-0 items-center gap-1">
                  {sectionBadges(view.section, view.projectId ?? null)}
                  {closable && (
                    // The row is the menu item; the cross is reached by
                    // pointer and stays out of the arrow-key order, where
                    // Delete does the same thing.
                    <Button variant="ghost" size="icon-sm" tabIndex={-1}
                      aria-label={t("closeNamed", { name: view.label })}
                      className="size-6 text-muted-foreground hover:text-foreground"
                      onPointerDown={stop} onPointerUp={stop}
                      onClick={(event) => { event.stopPropagation(); closeHidden(); }}>
                      <HugeiconsIcon icon={Cancel01Icon} className="size-3.5" aria-hidden />
                    </Button>
                  )}
                </span>
              </DropdownMenuItem>;
            })}
          </DropdownMenuContent>
        </DropdownMenu>
      ) : null}
      <Tooltip><TooltipTrigger asChild><button type="button" aria-label={t("newTab")} disabled={busy || loading || loadError}
          onClick={onNewTab} onMouseEnter={onNewTabWarm} onFocus={onNewTabWarm}
          className={cn(hidden.length > 0 ? "" : "ml-1", "mb-2 flex size-7 shrink-0 items-center justify-center rounded-md text-sidebar-foreground/65 outline-none transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground focus-visible:bg-sidebar-accent focus-visible:text-sidebar-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40")}>
          <HugeiconsIcon icon={Add01Icon} className="size-4" aria-hidden />
        </button></TooltipTrigger><TooltipContent side="bottom" className="flex items-center gap-2">
          <span>{t("newTab")}</span>
          <KbdSequence keys={[[modKey, "T"]]} size="sm" />
        </TooltipContent></Tooltip>
      {(loadError || error) && <Tooltip><TooltipTrigger asChild><button type="button" aria-label={t("retry")}
        onClick={() => { reload(); void session.retry(); }} className="mb-2 flex size-7 shrink-0 items-center justify-center text-destructive">
        <HugeiconsIcon icon={AlertCircleIcon} className="size-4" aria-hidden /><span role="alert" className="sr-only">{t(errorKey)}</span>
      </button></TooltipTrigger><TooltipContent side="bottom">{t(errorKey)} {t("retry")}</TooltipContent></Tooltip>}
      {error === "destination_unavailable" && <Tooltip><TooltipTrigger asChild><button type="button" aria-label={nav("home")}
        disabled={busy} onClick={() => { void session.goHome(); }} className="mb-2 flex size-7 shrink-0 items-center justify-center rounded-md hover:bg-sidebar-accent">
        <HugeiconsIcon icon={Home01Icon} className="size-4" aria-hidden />
      </button></TooltipTrigger><TooltipContent side="bottom">{nav("home")}</TooltipContent></Tooltip>}
    </div>
    <Dialog open={Boolean(renaming)} onOpenChange={(open) => { if (!open) setRenaming(null); }}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader icon={PencilEdit02Icon}><DialogTitle>{t("rename")}</DialogTitle><DialogDescription>{t("renameHint")}</DialogDescription></DialogHeader>
        <form onSubmit={(event) => { event.preventDefault(); if (renaming) void session.update(renaming.id, { custom_name: name.trim() || null }).then(() => { if (!session.getSnapshot().error) setRenaming(null); }); }}>
          <label htmlFor="app-tab-name" className="mb-2 block text-sm">{t("name")}</label>
          <Input id="app-tab-name" autoFocus value={name} maxLength={APP_TAB_MAX_NAME} onChange={(event) => setName(event.target.value)} />
          <DialogFooter className="mt-6"><Button type="button" variant="outline" onClick={() => setRenaming(null)}>{common("cancel")}</Button>
            <Button type="submit" disabled={busy}>{common("save")}</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  </>;
}

type NavTranslator = ReturnType<typeof useTranslations<"Nav">>;

function tabBadge(indicator: AppTabIndicator | null, nav: NavTranslator): ReactNode {
  if (!indicator) return null;
  if (indicator.kind === "alert") {
    return (
      <HugeiconsIcon icon={Alert01Icon} className="size-2.5 text-warning-strong"
        aria-label={nav("smartAssignIncomplete")} />
    );
  }
  if (indicator.kind === "unread" || indicator.kind === "question") {
    return <CodeUnreadDot question={indicator.kind === "question"} className="m-0.5" />;
  }
  // The Inbox count asks for attention, like its sidebar entry (MIN-727).
  if (indicator.label === "inboxBadge") {
    return (
      <NotificationBadge size="sm" count={indicator.count}
        label={nav("inboxBadge", { count: indicator.count })} />
    );
  }
  // Smaller than the sidebar sticker: the tab icon badge reads as a dot
  // of digits; the tab paints its own background around it.
  return (
    <span
      aria-label={nav(indicator.label, { count: indicator.count })}
      className="px-1 text-[0.5625rem] font-medium leading-3 tabular-nums text-muted-foreground"
    >
      {countLabel(indicator.count)}
    </span>
  );
}

/**
 * One tab on the rail, memoized on plain values: the strip re-renders for
 * each of the ten queries behind its badges and labels, and every tab mounts
 * two tooltips and a context menu (MIN-875). Handlers are rebuilt here from
 * stable session actions, so a tab re-renders only when what it shows changes.
 */
type StripTabProps = {
  tab: AppTab; active: boolean; focusable: boolean; label: string;
  section: string; project?: Project; projectId: string | null;
  objectiveColor?: string | null; objectiveStatus?: ObjectiveStatus;
  pageIcon?: string | null; composite: boolean;
  indicatorKind?: AppTabIndicator["kind"];
  indicatorLabel?: Extract<AppTabIndicator, { kind: "count" }>["label"];
  indicatorCount?: number;
  busy: boolean; last: boolean; width?: number;
  session: AppTabsSession;
  onClose: (id: string) => void;
  onRename: (tab: AppTab) => void;
  onFocusTab: (id: string) => void;
};

const StripTab = memo(function StripTab({
  tab, active, focusable, label, section, project, projectId, objectiveColor, objectiveStatus, pageIcon, composite,
  indicatorKind, indicatorLabel, indicatorCount, busy, last, width, session, onClose, onRename, onFocusTab,
}: StripTabProps) {
  const nav = useTranslations("Nav");
  const indicator: AppTabIndicator | null = indicatorKind === "alert" ? { kind: "alert" }
    : indicatorKind === "unread" || indicatorKind === "question" ? { kind: indicatorKind }
    : indicatorKind === "count" && indicatorLabel && indicatorCount !== undefined
      ? { kind: "count", label: indicatorLabel, count: indicatorCount } : null;
  return <AppTabItem tab={tab} active={active} focusable={focusable} label={label}
    icon={<AppTabIcon section={section} project={project} projectId={projectId}
      objectiveColor={objectiveColor} objectiveStatus={objectiveStatus} pageIcon={pageIcon} />}
    badge={tabBadge(indicator, nav)} busy={busy} last={last}
    compositeIcon={composite} width={width}
    onActivate={() => { if (!busy) void session.activate(tab.id); }} onClose={() => onClose(tab.id)}
    onWarm={() => { if (!active) session.prefetch(tab.href); }}
    onPin={() => { void session.update(tab.id, { pinned: !tab.pinned }); }}
    onRename={() => onRename(tab)} onFocus={() => onFocusTab(tab.id)} />;
});

/** The sortable wrapper renders its tab itself, so both stay memoized. */
const SortableAppTab = memo(function SortableAppTab({ disabled, onMoveKey, ...tabProps }: StripTabProps & {
  disabled: boolean;
  onMoveKey: (tab: AppTab, event: React.KeyboardEvent<HTMLDivElement>) => void;
}) {
  const { tab } = tabProps;
  const { setNodeRef, transform, transition, isDragging, listeners } = useSortable({ id: tab.id, disabled });
  return <div ref={setNodeRef} role="presentation" {...listeners} onKeyDown={(event) => onMoveKey(tab, event)}
    className={isDragging ? "shrink-0 opacity-0" : "shrink-0"}
    style={{ transform: CSS.Translate.toString(transform), transition, WebkitAppRegion: "no-drag" } as React.CSSProperties}>
    <StripTab {...tabProps} />
  </div>;
});
