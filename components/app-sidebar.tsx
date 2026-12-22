"use client";

import { projectPath } from "@/lib/app-urls";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowDown01Icon, ArrowLeft01Icon, ArrowRight01Icon, ArrowUpRight01Icon, Book02Icon, CreditCardIcon, Delete02Icon, FolderLibraryIcon, HelpCircleIcon, Home01Icon, KeyboardIcon, LogOutIcon, NewspaperIcon, Comment01Icon, Settings01Icon, Shield01Icon, CheckIcon } from "@hugeicons/core-free-icons";
import { AppIcon } from "@/components/icon";
import { useMobileAccountIdentity } from "@/components/mobile-account";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { MobileSheetScrollArea } from "@/components/ui/mobile-sheet";
import {
  memo,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent,
  type ReactNode,
  type Ref,
} from "react";
import Link from "@/components/app-link";
import dynamic from "next/dynamic";
import { APP_VERSION } from "@/lib/app-version";
import { getDesktopBridge } from "@/lib/desktop/bridge";
import { getMobileBridge } from "@/lib/mobile/bridge";
import { useDisplayedPathname, useDisplayedSearchParam } from "@/lib/pending-navigation";
import { objectiveIdFromBoardLocation } from "@/lib/objective-board-route";
import { animate, motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { useTranslations } from "next-intl";
import { useDocumentationHref } from "@/lib/use-documentation-href";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import {
  Popover,
  PopoverAnchor,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import type { NavItem, NavSection } from "@/components/nav-types";
import { Kbd, KbdSequence } from "@/components/ui/kbd";
import {
  IssueContextMenu,
  type ContextMenuAction,
} from "@/components/issue-context-menu";
import { useNavigationContextActions } from "@/components/navigation-context-actions";
import { useProjectRowActions } from "@/components/project-context-actions";
import { composeSidebarContextActions } from "@/lib/sidebar-context-actions";
import { useAuth } from "@/lib/auth-context";
import { authDisplayName, type AuthNameMeta } from "@/lib/display-name";
import { useAdminAccess } from "@/lib/use-is-admin";
import { usePurchasesHidden } from "@/lib/native-app";
import { useBillingSummary } from "@/lib/use-billing-query";
import { type BillingPlanId } from "@/lib/billing-plans";
import { useMyAvatarSource } from "@/lib/use-my-avatar";
import { ProjectOrb } from "@/components/project-orb";
import { UserAvatar } from "@/components/user-avatar";
import { projectOrbSeed } from "@/lib/project-orb-colors";
import { HOME_BACK_NAV_KEY } from "@/components/project-nav-model";
import { useChordPrefix, useCheatsheet, CHORD_PREFIX } from "@/lib/keyboard/keyboard-context";
import { sidebarTakesProjectSwitch } from "@/lib/keyboard/project-switch-shortcut";
import { useModKey } from "@/lib/keyboard/use-mod-shortcut";
import { useAppRouter } from "@/lib/use-app-router";
import { SearchSelect } from "@/components/search-select";
import { transitions } from "@/lib/motion";
import { isPlainNavigationClick } from "@/components/editor-node-link";
import { useSecondarySidebar, sidebarPanelForRoute } from "@/lib/secondary-sidebar-context";
import { projectIdFromPath, projectSegmentFromPath, projectTabHref } from "@/lib/project-id-from-path";
import { usePrefetchProject } from "@/lib/use-prefetch-project";
import { usePrefetchPages } from "@/lib/use-pages-query";
import { useQueryClient } from "@tanstack/react-query";
import { useOptionalAppTabSession } from "@/lib/app-tab-session-context";
import { isPreparedAppTabDestination } from "@/lib/prefetch-tab-destination";
import {
  PANEL_OFFSET,
  SidebarPanelTransition,
  panelRowVariants,
  usePanelDirection,
} from "@/components/sidebar-panel-transition";
import { useSidebarScrollEdges } from "@/lib/use-sidebar-scroll-edges";
import { useRuntimeConfig } from "@/lib/runtime-config-provider";
import { NewMenu } from "@/components/new-menu";
import { UsageIndicator } from "@/components/usage-indicator";
import {
  RAIL_BUTTON_CLASS,
  SIDEBAR_COMPACT_CONTROL_CLASS,
  SIDEBAR_ROW_SELECTED_CLASS,
  SIDEBAR_TOOLTIP_DELAY_MS,
  SIDEBAR_ROW_INDENT_CLASS,
  SIDEBAR_SECTION_LABEL_CLASS,
} from "@/lib/sidebar-control-styles";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { MessageKey } from "@/lib/i18n-keys";
import type { Project } from "@/lib/types";
import { AppTooltip } from "@/components/ui/app-tooltip";
import { MinddyLogo } from "@/components/minddy-logo";
import { ENV_LOGO_TINT, getAppEnv } from "@/lib/env";
import { countLabel } from "@/components/nav-badge";
import { DndContext, MouseSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { DRAG_ACTIVATION_DISTANCE, VERTICAL_DRAG } from "@/lib/drag-feel";
import { useDragAnnouncements, dragAnnouncementHost } from "@/lib/use-drag-announcements";
import { DragCursor } from "@/components/drag-cursor";

/**
 * ─── The icon column ────────────────────── ──────────────────────
 *
 * An icon must NOT move one pixel between the open bar and the bar
 * folded: it is the only mark that survives the animation, and see it slide
 * of a few pixels makes the whole bar look like it's floating.
 *
 * The timing historically started from the 56 px rail, where the icon is in the
 * middle:
 *
 * rail 56 = 10 (gutter) + 9 + 18 (icon) + 9 + 10
 * └── center at 28, left edge at 19 ──┘
 *
 * Hence two constants held by hand — the gutter of the nav (`px-2.5`) and
 * the withdrawal of the line (`pl-[9px]`). Change them without redoing the
 * addition resets the offset.
 *
 * What counts is the CENTER of the icon, not the edge: the edge is only enough
 * for 18 px glyphs. Two exceptions, both based on the center — the account
 * avatar (22 px, indented by 7) and the logo (26 px of large, viewBox
 * 104×96 at `h-6`).
 */
/** Nav, foot and brand line gutter. */
const GUTTER = "px-2.5";
/** Removing a line: 18 px icon. */
const ROW_PL = SIDEBAR_ROW_INDENT_CLASS;
/** Same for the account avatar, wider by 4 px. */
const AVATAR_PL = "pl-[7px]";
/**
 * Tooltips in the bar wait before appearing. Without this delay they
 * spring up under the pointer which only crosses the bar to
 * come out, and then land across the secondary sidebar.
 * `disableHoverableContent` finishes the job: the tooltip does not hover,
 * it therefore cannot retain the pointer that we thought we had output.
 */

/** A sidebar nav item that can advertise its `G`-chord second key (e.g. "M"). */
export type AppNavItem = Omit<NavItem, "icon"> & {
  /** Hugeicons icon data, or a React SVG component (Lucide, bespoke icons). */
  icon?: AppIcon;
  shortcut?: string;
  /**
   * This page descends in the sidebar's navigation levels (MIN-546): reaching
   * it swaps the primary sidebar to the page's teleported bar. The row bears
   * a chevron-right, after any badge, to say so before clicking.
   */
  descends?: boolean;
  /** Additional right-click actions for rows that represent editable objects. */
  contextActions?: ContextMenuAction[];
  /** A mobile browse target; selecting it changes levels without navigation. */
  browseKey?: string;
};
/**
 * Rows of a section that the person can put in their own order (MIN-968):
 * dragged with the mouse, or moved with Alt+Shift+Up/Down from the focused
 * row. The other rows of the section stay where they are.
 */
export interface AppNavReorder {
  /** Keys of the movable items, in the order shown. */
  keys: string[];
  /** Moves `activeKey` to the place `overKey` holds. */
  onMove: (activeKey: string, overKey: string) => void;
  /** What a screen reader says the movable rows offer. */
  instructions: string;
}
export type AppNavSection = Omit<NavSection, "items"> & {
  items: AppNavItem[];
  reorder?: AppNavReorder;
};

const MotionLink = motion.create(Link);

const WhatsNewDialog = dynamic(
  () => import("@/components/whats-new-dialog").then((m) => m.WhatsNewDialog),
  { ssr: false },
);

// The app's rich description for the "Share feedback" dialog; tiptap itself
// stays deferred behind LazyDocumentEditor.
const FeedbackRichBody = dynamic(
  () => import("@/components/feedback/feedback-rich-body").then((m) => m.FeedbackRichBody),
  { ssr: false },
);
const ProductFeedbackDialog = dynamic(
  () => import("@/components/product-feedback-dialog").then((m) => m.ProductFeedbackDialog),
  { ssr: false },
);

/* ─── Nav ──────────────────────────────────────────────────────────── */

function SidebarRow({ item, keyShortcuts }: { item: AppNavItem; keyShortcuts?: string }) {
  const Icon = item.icon;
  const active = item.active;
  const tk = useTranslations("Keyboard");
  const navigationActions = useNavigationContextActions(item.href);
  const contextActions = composeSidebarContextActions(item.contextActions ?? [], navigationActions);
  // While a G-chord is armed, surface this row's second key as a Kbd hint
  // (AutoKap-style) — takes the trailing slot over the badge for the moment.
  const chordPrefix = useChordPrefix();
  const hint = chordPrefix === CHORD_PREFIX && item.shortcut ? item.shortcut : null;

  const rowClass = cn(
    "group relative flex h-9 items-center gap-3 rounded-lg text-sm font-medium transition-colors",
    // The left indent aligns the 18 px icons with the account avatar and
    // the keyboard chord hints from the same edge.
    ROW_PL,
    "pr-3",
    active
      ? SIDEBAR_ROW_SELECTED_CLASS
      : "text-sidebar-foreground/70 hover:bg-sidebar-accent/60 hover:text-sidebar-foreground",
    item.disabled && "pointer-events-none opacity-50",
  );

  const inner = (
    <>
      {Icon ? (
        <AppIcon icon={Icon} className="h-[18px] w-[18px] shrink-0" />
      ) : null}
      <span className="min-w-0 truncate">{item.label}</span>
      {hint ? (
        <Kbd size="sm" className="ml-auto shrink-0">
          {hint}
        </Kbd>
      ) : (item.badge != null || item.descends) && (
        <span className="ml-auto flex items-center gap-2">
          {item.badge}
          {item.descends ? (
            <HugeiconsIcon icon={ArrowRight01Icon} className="size-3.5 shrink-0 text-sidebar-foreground/40" aria-hidden />
          ) : null}
        </span>
      )}
    </>
  );

  // Preheating of board caches on hover / keyboard focus (MIN-89): on
  // a project entry only — other routes do not have a range of
  // requests to be covered. `projectIdFromPath` only returns an id for
  // /projects/<uuid>, so the section links (…/objectives) preheat it
  // also, what exactly is wanted.
  const prefetchProject = usePrefetchProject();
  const prefetchPages = usePrefetchPages();
  const session = useOptionalAppTabSession();
  const warm = item.href
    ? () => {
        // The tab strip's intent path: surface code, route prefetch and the
        // destination's queries, once per href for the session.
        session?.prefetch(item.href as string);
        const projectId = projectIdFromPath(item.href as string);
        if (!projectId) return;
        prefetchProject(projectId);
        if (/\/pages(?:\/|$)/.test(item.href as string)) {
          prefetchPages(projectId);
        }
      }
    : undefined;

  // Right click: the same menu anchored to the pointer as the board cards, on
  // every row that has something to offer — its object's actions (projects,
  // project tabs, drafts) and, for a link, the shared navigation entries.
  const [menuPosition, setMenuPosition] = useState<{
    x: number;
    y: number;
  } | null>(null);
  const openContextMenu = contextActions.length
    ? (e: MouseEvent) => {
        e.preventDefault();
        setMenuPosition({ x: e.clientX, y: e.clientY });
      }
    : undefined;

  let row: ReactNode;
  if (item.href) {
    row = (
      <MotionLink
        href={item.href}
        data-sidebar-navigation-item
        aria-disabled={item.disabled || undefined}
        className={rowClass}
        aria-current={active ? "page" : undefined}
        aria-keyshortcuts={keyShortcuts}
        onMouseEnter={warm}
        onFocus={warm}
        onPointerDown={warm}
        onContextMenu={openContextMenu}
        whileTap={{ scale: 0.97 }}
        transition={transitions.snappy}
      >
        {inner}
      </MotionLink>
    );
  } else {
    row = (
      <motion.button
        type="button"
        data-sidebar-navigation-item
        aria-current={active ? "page" : undefined}
        onClick={item.onClick}
        data-mobile-menu-branch={item.browseKey}
        aria-keyshortcuts={keyShortcuts}
        disabled={item.disabled}
        onContextMenu={openContextMenu}
        className={cn(rowClass, "text-left", "w-full")}
        whileTap={{ scale: 0.97 }}
        transition={transitions.snappy}
      >
        {inner}
      </motion.button>
    );
  }

  // The tooltip repeats what the row already says — a project name under its
  // own label is noise (MIN-546 review) — so only rows that carry REAL extra
  // information (a gating explanation, the resume hint of a draft, a G-chord)
  // get one. Entries that gain/lose their `tooltip` keep their DOM shape:
  // the wrapper is chosen by data, not hover state.
  const hasTooltip = Boolean(item.tooltip || item.shortcut);

  row = (
    <Tooltip
      delayDuration={SIDEBAR_TOOLTIP_DELAY_MS}
      disableHoverableContent
      open={hasTooltip ? undefined : false}
    >
      <TooltipTrigger asChild>{row}</TooltipTrigger>
      <TooltipContent side="right" className="flex items-center gap-2 [overflow-wrap:normal]">
        <span className="min-w-0">{item.tooltip ?? item.label}</span>
        {item.shortcut && (
          <span className="flex shrink-0 items-center gap-2 whitespace-nowrap">
            <Kbd size="sm">{CHORD_PREFIX.toUpperCase()}</Kbd>
            <span>{tk("then")}</span>
            <Kbd size="sm">{item.shortcut}</Kbd>
          </span>
        )}
      </TooltipContent>
    </Tooltip>
  );
  return (
    <>
      {row}
      {/* Short menu: no search field, it would only add noise. */}
      <IssueContextMenu
        position={menuPosition}
        onClose={() => setMenuPosition(null)}
        actions={contextActions}
        searchable={false}
      />
    </>
  );
}

/** Mobile and desktop navigation use the same rows and section geometry. */
export function SidebarRows({ sections, renderItem }: { sections: AppNavSection[]; renderItem?: (item: AppNavItem) => ReactNode }) {
  const reduce = useReducedMotion();
  // Rows follow their panel's variants (MIN-877): when a level swap brings
  // the panel in, they arrive in reading order. The index runs across
  // sections; -1 under reduced motion appears at once.
  let row = 0;
  return <>{sections.map((section, index) => {
    const reorder = section.reorder && section.reorder.keys.length > 1 ? section.reorder : undefined;
    const list = <ul className="flex flex-col gap-1">{section.items.map((item) => {
      const movable = reorder?.keys.includes(item.key);
      const content = renderItem?.(item) ?? <SidebarRow item={item} keyShortcuts={movable ? REORDER_SHORTCUTS : undefined} />;
      return <motion.li key={item.key} variants={panelRowVariants} custom={reduce ? -1 : row++}>
        {movable && reorder ? <SortableSidebarItem itemKey={item.key} reorder={reorder}>{content}</SortableSidebarItem> : content}
      </motion.li>;
    })}</ul>;
    return <section key={section.key ?? index} className={cn(index > 0 && "mt-4")}>
      {section.label && <motion.h2 variants={panelRowVariants} custom={reduce ? -1 : row} className={cn("pt-1", SIDEBAR_ROW_INDENT_CLASS, SIDEBAR_SECTION_LABEL_CLASS)}>{section.label}</motion.h2>}
      {reorder ? <ReorderableSidebarList items={section.items} reorder={reorder}>{list}</ReorderableSidebarList> : list}
    </section>;
  })}</>;
}

/** Announced on a movable row, as the tabs announce Alt+Shift+Left/Right. */
const REORDER_SHORTCUTS = "Alt+Shift+ArrowUp Alt+Shift+ArrowDown";

/** Module-level, so the sensors keep their identity across renders. */
const SIDEBAR_MOUSE_SENSOR_OPTIONS = { activationConstraint: { distance: DRAG_ACTIVATION_DISTANCE } };

/**
 * The drag context of a section's movable rows (MIN-968). Mouse only, like
 * the app tabs: on a phone, a finger on the list scrolls it.
 */
function ReorderableSidebarList({ items, reorder, children }: {
  items: AppNavItem[];
  reorder: AppNavReorder;
  children: ReactNode;
}) {
  const sensors = useSensors(useSensor(MouseSensor, SIDEBAR_MOUSE_SENSOR_OPTIONS));
  const announcements = useDragAnnouncements((id) => items.find((item) => item.key === id)?.label);
  const accessibility = useMemo(
    () => ({ announcements, screenReaderInstructions: { draggable: reorder.instructions }, container: dragAnnouncementHost() }),
    [announcements, reorder.instructions],
  );
  const onDragEnd = ({ active, over }: DragEndEvent) => {
    swallowNextClick();
    if (over && active.id !== over.id) reorder.onMove(String(active.id), String(over.id));
  };
  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      modifiers={VERTICAL_DRAG}
      accessibility={accessibility}
      onDragEnd={onDragEnd}
      onDragCancel={swallowNextClick}
    >
      <DragCursor />
      <SortableContext items={reorder.keys} strategy={verticalListSortingStrategy}>
        {children}
      </SortableContext>
    </DndContext>
  );
}

/** The click that ends a drag must not open the row under the pointer. */
function swallowNextClick() {
  const swallow = (event: globalThis.MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
  };
  window.addEventListener("click", swallow, { capture: true, once: true });
  window.setTimeout(() => window.removeEventListener("click", swallow, true), 0);
}

function SortableSidebarItem({ itemKey, reorder, children }: {
  itemKey: string;
  reorder: AppNavReorder;
  children: ReactNode;
}) {
  const { setNodeRef, transform, transition, isDragging, listeners } = useSortable({ id: itemKey });
  const nodeRef = useRef<HTMLDivElement | null>(null);
  const setRefs = useCallback((node: HTMLDivElement | null) => {
    nodeRef.current = node;
    setNodeRef(node);
  }, [setNodeRef]);

  // Alt+Shift+Up/Down moves the focused row one place; the focus follows it.
  const onKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (!event.altKey || !event.shiftKey || event.metaKey || event.ctrlKey) return;
    if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
    event.preventDefault();
    event.stopPropagation();
    const index = reorder.keys.indexOf(itemKey);
    const neighbor = reorder.keys[event.key === "ArrowUp" ? index - 1 : index + 1];
    if (index < 0 || !neighbor) return;
    const focused = document.activeElement;
    reorder.onMove(itemKey, neighbor);
    requestAnimationFrame(() => {
      if (focused instanceof HTMLElement && nodeRef.current?.contains(focused) && document.activeElement !== focused) {
        focused.focus();
      }
    });
  };

  return (
    <div
      ref={setRefs}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn("relative", isDragging && "z-10")}
      {...listeners}
      onKeyDown={onKeyDown}
      // A link starts the browser's own drag, which takes the pointer away.
      onDragStart={(event) => event.preventDefault()}
    >
      {children}
    </div>
  );
}

function SidebarNav({
  sections,
  currentProject,
  projects,
  onMenuOpenChange,
  onBack,
  resetBack,
}: {
  sections: AppNavSection[];
  currentProject: Project | null;
  projects: Project[];
  onMenuOpenChange?: (open: boolean) => void;
  /** The project panel's home-back row: one level up, sidebar only. */
  onBack?: () => void;
  /** Any navigable row picked from this panel leaves the browse. */
  resetBack: (href?: string) => void;
}) {
  const t = useTranslations("Nav");
  return (
    <nav
      aria-label={t("mainNavigation")}
      // The edge fades follow this scroller (useSidebarScrollEdges).
      data-sidebar-scroller=""
      className={cn(
        "scrollbar-quiet flex-1 overflow-x-hidden overflow-y-auto pt-[calc((var(--app-content-header-height)-2.25rem)/2)] pb-2",
        GUTTER,
      )}
      // A plain click on a row that NAVIGATES ends the browse. A row of the
      // location on screen ends it here, since no navigation will; any other
      // row keeps this panel until its destination is displayed, which
      // rebases the levels without a detour through the route being left
      // (MIN-877). Modifier/middle clicks want a tab or a window — the
      // current page stays, the browse stays with it. (The home-back row is
      // a button, not a link: it steps UP a level instead of ending the
      // browse.)
      onClickCapture={(event) => {
        if (!isPlainNavigationClick(event)) return;
        const target = event.target;
        if (!(target instanceof Element)) return;
        const link = target.closest("a[href]");
        if (!link) return;
        resetBack(link.getAttribute("href") ?? undefined);
      }}
    >
      <SidebarRows sections={sections} renderItem={(item) => item.key === HOME_BACK_NAV_KEY && currentProject
        ? <ProjectContextRow homeItem={item} currentProject={currentProject} projects={projects} onMenuOpenChange={onMenuOpenChange} onBack={onBack} />
        : undefined} />
    </nav>
  );
}

/** The project switcher's trigger: the current project's orb and name. */
const PROJECT_TRIGGER_CLASS = cn(
  "flex h-9 items-center rounded-lg text-sm font-medium text-sidebar-foreground/70 outline-none transition-colors hover:bg-sidebar-accent/60 hover:text-sidebar-foreground focus-visible:bg-sidebar-accent focus-visible:text-sidebar-foreground",
  "min-w-0 flex-1 gap-2 px-2.5 text-left",
);

function ProjectTriggerContent({ project }: { project: Project }) {
  return <>
    <ProjectOrb
      seed={projectOrbSeed(project)}
      iconUrl={project.icon_url}
      className="size-[18px] rounded-[5px]"
    />
    <span className="min-w-0 flex-1 truncate">{project.name}</span>
    <HugeiconsIcon icon={ArrowDown01Icon} className="size-3.5 shrink-0 text-sidebar-foreground/45" aria-hidden />
  </>;
}

/** The project's own menu on a right click of the switcher (MIN-685). */
function useProjectTriggerMenu(project: Project) {
  const navigationActions = useNavigationContextActions(projectPath(project.id));
  const objectActions = useProjectRowActions(project);
  const actions = composeSidebarContextActions(objectActions, navigationActions);
  const [position, setPosition] = useState<{ x: number; y: number } | null>(null);
  const onContextMenu = actions.length ? (event: MouseEvent) => {
    event.preventDefault();
    setPosition({ x: event.clientX, y: event.clientY });
  } : undefined;
  const menu = <IssueContextMenu
    position={position}
    onClose={() => setPosition(null)}
    actions={actions}
    searchable={false}
  />;
  return { onContextMenu, menu };
}

/**
 * The desktop project switcher: picking a project keeps the page's project
 * tab (objectives stay objectives, feedback stays feedback). Shared by the
 * project panel's context row and the back row of a project's level-2 pages
 * (MIN-884).
 */
export function ProjectSwitcher({
  currentProject,
  projects,
  onMenuOpenChange,
  objectiveBoard = false,
}: {
  currentProject: Project;
  projects: Project[];
  onMenuOpenChange?: (open: boolean) => void;
  /** The board shows one objective: switching lands on the objectives. */
  objectiveBoard?: boolean;
}) {
  const pathname = useDisplayedPathname();
  const prefetchProject = usePrefetchProject();
  const queryClient = useQueryClient();
  const session = useOptionalAppTabSession();
  const router = useAppRouter();
  const projectMenu = useProjectTriggerMenu(currentProject);
  const tNav = useTranslations("Nav");
  const tCreation = useTranslations("Creation");
  const mod = useModKey();
  const triggerRef = useRef<HTMLButtonElement>(null);
  // With a single project there is nothing to switch to: the menu still
  // names it on a click, but the shortcut stays free (MIN-900).
  const switchable = projects.length > 1;
  const [menuOpen, setMenuOpen] = useState(false);
  const menuOpenRef = useRef(false);
  const onMenuOpenChangeRef = useRef(onMenuOpenChange);
  useEffect(() => {
    onMenuOpenChangeRef.current = onMenuOpenChange;
  }, [onMenuOpenChange]);
  // Outside any state updater: the parent's layer state is another component.
  const changeMenuOpen = useCallback((open: boolean) => {
    if (menuOpenRef.current === open) return;
    menuOpenRef.current = open;
    setMenuOpen(open);
    onMenuOpenChangeRef.current?.(open);
  }, []);

  // ⌘⇧P, the creation dialog's "Create in" shortcut (MIN-900). Listening on
  // the window, after every capturing handler, lets an open dialog keep it.
  useEffect(() => {
    if (!switchable) return;
    const onKey = (event: KeyboardEvent) => {
      if (!sidebarTakesProjectSwitch(event, triggerRef.current, menuOpenRef.current)) return;
      event.preventDefault();
      changeMenuOpen(!menuOpenRef.current);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [switchable, changeMenuOpen]);

  // Same destination rules as a sidebar link: a prepared or retained tab is
  // reused in place, anything else goes through the app router.
  const openProject = (projectId: string | null) => {
    const project = projects.find((p) => p.id === projectId);
    if (!project || project.id === currentProject.id) return;
    const href = projectTabHref(pathname, project, objectiveBoard);
    if (session && (isPreparedAppTabDestination(queryClient, href) ||
      session.isRetainedDestination(session.getSnapshot().activeId, href)) &&
      (session.reuseDestination(href) || session.navigateInCurrentTab(href))) return;
    router.push(href);
  };

  return (
    <>
    {/* The shortcut shows in the tooltip only: the row keeps its name. */}
    <SearchSelect
      open={menuOpen}
      onOpenChange={changeMenuOpen}
      value={currentProject.id}
      onChange={openProject}
      onHighlight={prefetchProject}
      options={projects.map((project) => ({
        value: project.id,
        label: project.name,
        keywords: [project.key],
        icon: <ProjectOrb seed={projectOrbSeed(project)} iconUrl={project.icon_url}
          className="size-[18px] rounded-[5px]" />,
      }))}
      // No tooltip over its own open menu (the shortcut can open it under the pointer).
      tooltip={menuOpen ? undefined : tNav("switchProject")}
      shortcutHint={switchable ? [mod, "⇧", "P"] : undefined}
      searchPlaceholder={tCreation("searchProject")}
      emptyText={tCreation("noProject")}
      align="start"
      trigger={
        <button
          ref={triggerRef}
          type="button"
          data-sidebar-project-switcher
          aria-label={currentProject.name}
          onContextMenu={projectMenu.onContextMenu}
          className={PROJECT_TRIGGER_CLASS}
        >
          <ProjectTriggerContent project={currentProject} />
        </button>
      }
    />
    {projectMenu.menu}
    </>
  );
}

export function ProjectContextRow({
  homeItem,
  currentProject,
  projects,
  onMenuOpenChange,
  onBack,
  onProjectSelect,
}: {
  homeItem: AppNavItem;
  currentProject: Project;
  projects: Project[];
  onMenuOpenChange?: (open: boolean) => void;
  onBack?: () => void;
  onProjectSelect?: (project: Project) => void;
}) {
  const tk = useTranslations("Keyboard");
  const tNav = useTranslations("Nav");
  const homeActions = useNavigationContextActions(homeItem.href);
  const [homeMenuPosition, setHomeMenuPosition] = useState<{ x: number; y: number } | null>(null);
  // The mobile sheet browses to the picked project's panel instead of
  // navigating, through a dialog rather than a side menu.
  const projectMenu = useProjectTriggerMenu(currentProject);
  const [pickerOpen, setPickerOpen] = useState(false);

  return (
    <>
      <div data-sidebar-project-context className="flex items-center gap-1">
        <Tooltip delayDuration={SIDEBAR_TOOLTIP_DELAY_MS} disableHoverableContent>
          <TooltipTrigger asChild>
            {/* The back gesture of the project panel: one level up IN THE
                SIDEBAR only — the page keeps its place until a row of the
                panel above is picked. A plain click never navigates; the
                context menu (open in a new tab, copy) still speaks the href. */}
            <motion.button
              type="button"
              aria-label={homeItem.label}
              onClick={onBack}
              onContextMenu={(event) => {
                event.preventDefault();
                setHomeMenuPosition({ x: event.clientX, y: event.clientY });
              }}
              className={cn(
                "relative flex h-9 min-w-12 shrink-0 items-center justify-center gap-0.5 rounded-lg outline-hidden text-sidebar-foreground/70 transition-colors hover:bg-sidebar-accent/60 hover:text-sidebar-foreground focus-visible:bg-sidebar-accent focus-visible:text-sidebar-foreground",
                // The global badge (MIN-695) rides inside the button, so the
                // whole back gesture stays one click target.
                homeItem.badge != null && "gap-1.5 px-2",
              )}
              whileTap={{ scale: 0.97 }}
              transition={transitions.snappy}
            >
              <HugeiconsIcon icon={ArrowLeft01Icon} className="size-3.5" aria-hidden />
              <HugeiconsIcon icon={Home01Icon} className="size-[18px]" aria-hidden />
              {homeItem.badge}
            </motion.button>
          </TooltipTrigger>
          {/* The label and its shortcut hold one line; the badge's scope
              wraps below them rather than squeezing both into a column. */}
          <TooltipContent side="right" className="flex max-w-[260px] flex-col gap-1 [overflow-wrap:normal]">
            <span className="flex items-center gap-2 whitespace-nowrap">
              <span>{homeItem.label}</span>
              {homeItem.shortcut ? (
                <KbdSequence
                  keys={[[CHORD_PREFIX.toUpperCase()], [homeItem.shortcut]]}
                  separator={tk("then")}
                  size="sm"
                />
              ) : null}
            </span>
            {/* Says the badge's scope: every project, not this one. */}
            {homeItem.tooltip ? (
              <span className="text-muted-foreground">{homeItem.tooltip}</span>
            ) : null}
          </TooltipContent>
        </Tooltip>
        {onProjectSelect ? (
          <button
            type="button"
            onClick={() => setPickerOpen(true)}
            aria-haspopup="dialog"
            aria-expanded={pickerOpen}
            aria-label={currentProject.name}
            onContextMenu={projectMenu.onContextMenu}
            className={PROJECT_TRIGGER_CLASS}
          >
            <ProjectTriggerContent project={currentProject} />
          </button>
        ) : (
          <ProjectSwitcher currentProject={currentProject} projects={projects} onMenuOpenChange={onMenuOpenChange} />
        )}
      </div>
      {onProjectSelect && <Dialog open={pickerOpen} onOpenChange={setPickerOpen}>
        <DialogContent aria-describedby={undefined}>
          <DialogTitle>{tNav("switchProject")}</DialogTitle>
          <MobileSheetScrollArea>
            {projects.map((project) => <button key={project.id} type="button"
              onClick={() => { setPickerOpen(false); onProjectSelect(project); }}
              data-mobile-sheet-row className="flex min-h-11 w-full items-center gap-2 rounded-lg px-3 text-left text-sm hover:bg-muted">
              <ProjectOrb seed={projectOrbSeed(project)} iconUrl={project.icon_url} className="size-[18px] rounded-[5px]" />
              <span className="min-w-0 flex-1 truncate">{project.name}</span>
              {project.id === currentProject.id && <HugeiconsIcon icon={CheckIcon} className="size-4 shrink-0" />}
            </button>)}
          </MobileSheetScrollArea>
        </DialogContent>
      </Dialog>}
      {onProjectSelect && projectMenu.menu}
      <IssueContextMenu
        position={homeMenuPosition}
        onClose={() => setHomeMenuPosition(null)}
        actions={homeActions}
        searchable={false}
      />
    </>
  );
}

/* ─── Footer ───────────────────────────────────────────────────────── */

function AccountButton({
  onMenuOpenChange,
  mobile = false,
  rail = false,
}: {
  onMenuOpenChange?: (open: boolean) => void;
  mobile?: boolean;
  /** The primary rail's foot: the avatar alone, its menus opening beside
      the rail (MIN-1207). */
  rail?: boolean;
}) {
  const t = useTranslations("Nav");
  const tCommon = useTranslations("Common");
  const tAccount = useTranslations("Account");
  const { user, signOut } = useAuth();
  const { capabilities } = useRuntimeConfig();
  const hasManagedService = capabilities.managedBilling?.configured || capabilities.managedAi?.configured;
  // The mobile apps sell nothing, so their menus do not lead to the billing
  // page (MIN-907). The plan's name under the account stays: the app
  // recognizes a subscription bought on the web.
  const purchasesHidden = usePurchasesHidden();
  const showBilling = Boolean(hasManagedService) && !purchasesHidden;
  const { status } = useBillingSummary();
  const mobileIdentity = useMobileAccountIdentity();
  const tBilling = useTranslations("Billing");
  const planLabels: Record<BillingPlanId, "planFree" | "planCloud"> = { free: "planFree", cloud: "planCloud" };
  const planName = hasManagedService && status && (status.managedBilling || status.managedAi)
    ? tBilling(planLabels[status.planId]) : null;
  // An administrator without a second factor sees the entry too: the
  // dashboard tells them how to enable one (MIN-857).
  const isAdmin = useAdminAccess() !== "none";
  const confirmationId = useId();
  const confirmationTitleId = `${confirmationId}-title`;
  const confirmationDescriptionId = `${confirmationId}-description`;
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmationPending, setConfirmationPending] = useState(false);
  const [confirmationOpen, setConfirmationOpen] = useState(false);
  const confirmationPendingRef = useRef(false);
  const meta = user?.user_metadata as AuthNameMeta | undefined;
  const name = mobile ? mobileIdentity.name : authDisplayName(meta, user?.email ?? null, t("accountFallback"));
  const seed = useMyAvatarSource();

  useEffect(() => {
    onMenuOpenChange?.(menuOpen || confirmationPending || confirmationOpen);
  }, [confirmationOpen, confirmationPending, menuOpen, onMenuOpenChange]);

  const openSignOutConfirmation = () => {
    confirmationPendingRef.current = true;
    setConfirmationPending(true);
    setMenuOpen(false);
  };

  const finishOpeningSignOutConfirmation = (event: Event) => {
    if (!confirmationPendingRef.current) return;
    event.preventDefault();
    confirmationPendingRef.current = false;
    setConfirmationOpen(true);
    setConfirmationPending(false);
  };

  const confirmSignOut = () => {
    setConfirmationOpen(false);
    void signOut();
  };

  if (mobile) {
    const destinations = [
      // The row names the place, as its neighbours do; the name is already
      // on the button that opened the sheet.
      { href: "/settings?tab=profile", label: tAccount("profileTab"), icon: null },
      ...(showBilling ? [{ href: "/billing", label: t("billing"), icon: CreditCardIcon }] : []),
      { href: "/settings", label: t("accountSettings"), icon: Settings01Icon },
      { href: "/library", label: t("library"), icon: FolderLibraryIcon },
      { href: "/trash", label: t("trash"), icon: Delete02Icon },
      ...(isAdmin ? [{ href: "/admin", label: t("adminDashboard"), icon: Shield01Icon }] : []),
    ];
    return <>
      <button type="button" data-mobile-sidebar-account aria-haspopup="dialog" aria-expanded={menuOpen}
        onClick={() => setMenuOpen(true)} className="flex h-11 w-full items-center gap-2.5 rounded-full pr-3 pl-1.5 text-left outline-none transition-colors hover:bg-sidebar-accent focus-visible:bg-sidebar-accent">
        {/* 32px avatar, 6px inset, 44px pill: the two curves share a center. */}
        <UserAvatar seed={seed} className="size-8 shrink-0" />
        <span className="min-w-0 flex-1 truncate text-sm font-medium">{name}</span>
      </button>
      <Dialog open={menuOpen} onOpenChange={setMenuOpen}>
        <DialogContent aria-describedby={undefined} onCloseAutoFocus={finishOpeningSignOutConfirmation}>
          <DialogTitle>{t("account")}</DialogTitle>
          <MobileSheetScrollArea>
            {destinations.map(({ href, label, icon }) => <Link key={href} href={href} onClick={() => setMenuOpen(false)} data-mobile-sheet-row className="flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm hover:bg-muted">
              {icon ? <AppIcon icon={icon} className="size-[18px] shrink-0" /> : <UserAvatar seed={seed} className="size-[22px] shrink-0" />}<span className="min-w-0 truncate">{label}</span>
            </Link>)}
            <button type="button" onClick={openSignOutConfirmation} data-mobile-sheet-row className="flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-sm text-destructive hover:bg-muted">
              <AppIcon icon={LogOutIcon} className="size-[18px]" />{t("signOut")}
            </button>
          </MobileSheetScrollArea>
        </DialogContent>
      </Dialog>
      <Dialog open={confirmationOpen} onOpenChange={setConfirmationOpen}>
        {/* A confirmation: its sheet keeps the sentence under the title. */}
        <DialogContent data-sheet-keeps-description>
          <DialogHeader icon={LogOutIcon} tone="destructive">
            <DialogTitle>{t("signOutConfirmTitle")}</DialogTitle>
            <DialogDescription>{t("signOutConfirmDescription")}</DialogDescription>
          </DialogHeader>
          <DialogFooter><Button variant="outline" onClick={() => setConfirmationOpen(false)}>{tCommon("cancel")}</Button><Button variant="destructive" onClick={confirmSignOut}>{t("signOut")}</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </>;
  }

  const trigger = rail ? (
    <DropdownMenuTrigger
      aria-label={name}
      className="flex size-9 shrink-0 items-center justify-center rounded-lg outline-none transition-colors hover:bg-sidebar-accent focus-visible:bg-sidebar-accent"
    >
      <UserAvatar seed={seed} className="size-[22px] max-w-none" />
    </DropdownMenuTrigger>
  ) : (
    <DropdownMenuTrigger
      className={cn(
        "flex h-10 items-center rounded-lg outline-none transition-colors hover:bg-sidebar-accent focus-visible:bg-sidebar-accent",
        // The avatar is 22 px: its own removal refocuses it on the same
        // vertical than the 18 px icons (see the icons column).
        AVATAR_PL,
        "w-full gap-3 pr-3 text-left",
      )}
    >
      <UserAvatar seed={seed} className="size-[22px] max-w-none" />
      <span className="min-w-0 flex-1 truncate text-sm font-medium">
        {name}
      </span>
    </DropdownMenuTrigger>
  );

  return (
    <Popover open={confirmationOpen} onOpenChange={setConfirmationOpen}>
      <PopoverAnchor asChild>
        <div>
          <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
            {rail ? <AppTooltip label={name} side="right">{trigger}</AppTooltip> : trigger}
            <DropdownMenuContent
              align={rail ? "end" : "start"}
              side={rail ? "right" : "top"}
              className="w-56"
              onCloseAutoFocus={finishOpeningSignOutConfirmation}
            >
              <DropdownMenuItem asChild>
                <Link href="/settings?tab=profile">
                  <UserAvatar seed={seed} className={planName ? "size-6" : "size-4"} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{name}</span>
                    {planName && <span className="block truncate text-xs text-muted-foreground">{planName}</span>}
                  </span>
                </Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              {showBilling && (
                <DropdownMenuItem asChild>
                  <Link href="/billing">
                    <HugeiconsIcon icon={CreditCardIcon} />
                    {t("billing")}
                  </Link>
                </DropdownMenuItem>
              )}
              <DropdownMenuItem asChild>
                <Link href="/settings">
                  <HugeiconsIcon icon={Settings01Icon} />
                  {t("accountSettings")}
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href="/library">
                  <HugeiconsIcon icon={FolderLibraryIcon} />
                  {t("library")}
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href="/trash">
                  <HugeiconsIcon icon={Delete02Icon} />
                  {t("trash")}
                </Link>
              </DropdownMenuItem>
              {isAdmin && (
                <DropdownMenuItem asChild>
                  <Link href="/admin">
                    <HugeiconsIcon icon={Shield01Icon} />
                    {t("adminDashboard")}
                  </Link>
                </DropdownMenuItem>
              )}
              <DropdownMenuSeparator />
              <DropdownMenuItem
                variant="destructive"
                onSelect={(event) => {
                  event.preventDefault();
                  openSignOutConfirmation();
                }}
              >
                <HugeiconsIcon icon={LogOutIcon} />
                {t("signOut")}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </PopoverAnchor>
      <PopoverContent
        id={confirmationId}
        role="dialog"
        aria-labelledby={confirmationTitleId}
        aria-describedby={confirmationDescriptionId}
        side={rail ? "right" : "top"}
        align={rail ? "end" : "start"}
        sideOffset={8}
        className="w-72 gap-3 rounded-xl p-3"
      >
        <PopoverHeader>
          <PopoverTitle id={confirmationTitleId}>
            {t("signOutConfirmTitle")}
          </PopoverTitle>
          <PopoverDescription id={confirmationDescriptionId}>
            {t("signOutConfirmDescription")}
          </PopoverDescription>
        </PopoverHeader>
        <div className="flex justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setConfirmationOpen(false)}
          >
            {tCommon("cancel")}
          </Button>
          <Button
            type="button"
            variant="destructive"
            size="sm"
            onClick={confirmSignOut}
          >
            {t("signOut")}
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}

function ChangelogButton({
  productFeedbackIntegrationEnabled,
  productFeedbackUrl,
  onMenuOpenChange,
  portalOwner,
  mobile = false,
  rail = false,
}: {
  mobile?: boolean;
  /** In the primary rail: the menu opens beside it (MIN-1207). */
  rail?: boolean;
  productFeedbackIntegrationEnabled: boolean;
  productFeedbackUrl: string | null;
  onMenuOpenChange?: (open: boolean) => void;
  portalOwner: string;
}) {
  const t = useTranslations("Nav");
  const tk = useTranslations("Keyboard");
  // The keyboard shortcuts panel, also opened by `?` and the palette.
  const { setOpen: openCheatsheet } = useCheatsheet();
  const documentationHref = useDocumentationHref();
  const [menuOpen, setMenuOpen] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogMounted, setDialogMounted] = useState(false);
  const [feedbackDialogOpen, setFeedbackDialogOpen] = useState(false);
  const [feedbackDialogMounted, setFeedbackDialogMounted] = useState(false);
  // The native app's own version, beside the web's: the desktop app's, or
  // the iPhone shell's (MIN-907). Both follow the web's version at release.
  const [appVersion, setAppVersion] = useState<string | null>(null);

  useEffect(() => {
    const bridge = getDesktopBridge();
    if (bridge) {
      setAppVersion(bridge.version);
      return;
    }
    const shell = getMobileBridge()?.shell;
    if (!shell) return;
    let live = true;
    void shell.state().then((state) => { if (live && state.version) setAppVersion(state.version); }, () => {});
    return () => { live = false; };
  }, []);

  const handleMenuOpenChange = (nextOpen: boolean) => {
    setMenuOpen(nextOpen);
    onMenuOpenChange?.(nextOpen);
  };

  const control = (
    <button
      type="button"
      aria-label={t("help")}
      className={rail ? RAIL_BUTTON_CLASS : SIDEBAR_COMPACT_CONTROL_CLASS}
    >
      <HugeiconsIcon icon={HelpCircleIcon} className="size-[18px]" />
    </button>
  );

  if (mobile) return <>
    <button type="button" aria-label={t("help")} aria-haspopup="dialog" aria-expanded={menuOpen} onClick={() => handleMenuOpenChange(true)} className={SIDEBAR_COMPACT_CONTROL_CLASS}><HugeiconsIcon icon={HelpCircleIcon} className="size-[18px]" /></button>
    <Dialog open={menuOpen} onOpenChange={handleMenuOpenChange}>
      <DialogContent aria-describedby={undefined}>
        <DialogTitle>{t("help")}</DialogTitle>
        <MobileSheetScrollArea>
          <a href={documentationHref} target="_blank" rel="noopener noreferrer" onClick={() => handleMenuOpenChange(false)}
            data-mobile-sheet-row className="flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm hover:bg-muted">
            <AppIcon icon={Book02Icon} className="size-[18px] shrink-0" />
            <span className="min-w-0 flex-1 truncate">{t("documentation")}</span>
            <AppIcon icon={ArrowUpRight01Icon} className="size-4 shrink-0 text-muted-foreground" />
          </a>
          <button
            type="button"
            data-mobile-sheet-row className="flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-left text-sm hover:bg-muted"
            onClick={() => {
              handleMenuOpenChange(false);
              setDialogMounted(true);
              setDialogOpen(true);
            }}
          >
            <AppIcon icon={NewspaperIcon} className="size-[18px] shrink-0" />
            <span className="min-w-0 truncate">{t("changelog")}</span>
          </button>
          {(productFeedbackIntegrationEnabled || productFeedbackUrl) && <button type="button" data-mobile-sheet-row className="flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-left text-sm hover:bg-muted" onClick={() => {
            handleMenuOpenChange(false);
            if (productFeedbackIntegrationEnabled) { setFeedbackDialogMounted(true); setFeedbackDialogOpen(true); }
            else if (productFeedbackUrl) window.open(productFeedbackUrl, "_blank", "noopener,noreferrer");
          }}><AppIcon icon={Comment01Icon} className="size-[18px] shrink-0" /><span className="min-w-0 truncate">{t("shareFeedback")}</span></button>}
          <AppVersions
            className="px-3 pt-3"
            web={t("webVersion")}
            app={appVersion ? t("appVersion") : null}
            appVersion={appVersion}
          />
        </MobileSheetScrollArea>
      </DialogContent>
    </Dialog>
    {dialogMounted && <WhatsNewDialog open={dialogOpen} onOpenChange={setDialogOpen} />}
    {feedbackDialogMounted && <ProductFeedbackDialog open={feedbackDialogOpen} onOpenChange={setFeedbackDialogOpen} Body={FeedbackRichBody} />}
  </>;

  return (
    <>
      <DropdownMenu open={menuOpen} onOpenChange={handleMenuOpenChange}>
        <AppTooltip label={t("help")} side={rail ? "right" : undefined}>
          <DropdownMenuTrigger asChild>{control}</DropdownMenuTrigger>
        </AppTooltip>
        <DropdownMenuContent
          align={rail ? "end" : "start"}
          side={rail ? "right" : "top"}
          className="w-80"
          data-sidebar-owner={portalOwner}
        >
          <DropdownMenuItem asChild>
            <a href={documentationHref} target="_blank" rel="noopener noreferrer">
              <HugeiconsIcon icon={Book02Icon} className="size-4 shrink-0 text-muted-foreground" />
              <span className="min-w-0 flex-1 truncate">{t("documentation")}</span>
              <HugeiconsIcon icon={ArrowUpRight01Icon} className="ml-auto size-4 shrink-0 text-muted-foreground" aria-hidden />
            </a>
          </DropdownMenuItem>
          <DropdownMenuItem
            onSelect={() => {
              handleMenuOpenChange(false);
              openCheatsheet(true);
            }}
            className="py-1.5 max-[1199px]:py-1.5"
          >
            <HugeiconsIcon icon={KeyboardIcon} className="size-4 shrink-0 text-muted-foreground" />
            <span className="min-w-0 flex-1 truncate">{tk("shortcutsTitle")}</span>
            <Kbd size="sm" className="ml-auto shrink-0">?</Kbd>
          </DropdownMenuItem>
          <DropdownMenuItem
            onSelect={() => {
              handleMenuOpenChange(false);
              setDialogMounted(true);
              setDialogOpen(true);
            }}
            className="py-1.5 max-[1199px]:py-1.5"
          >
            <HugeiconsIcon icon={NewspaperIcon} className="size-4 shrink-0 text-muted-foreground" />
            <span className="min-w-0 flex-1 truncate">
              {t("changelog")}
            </span>
          </DropdownMenuItem>
          {productFeedbackIntegrationEnabled || productFeedbackUrl ? (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onSelect={() => {
                  handleMenuOpenChange(false);
                  if (productFeedbackIntegrationEnabled) {
                    setFeedbackDialogMounted(true);
                    setFeedbackDialogOpen(true);
                  } else if (productFeedbackUrl) {
                    window.open(
                      productFeedbackUrl,
                      "_blank",
                      "noopener,noreferrer",
                    );
                  }
                }}
                className="py-1.5 max-[1199px]:py-1.5"
              >
                <HugeiconsIcon icon={Comment01Icon} className="size-4 shrink-0 text-muted-foreground" />
                <span className="min-w-0 flex-1 truncate">
                  {t("shareFeedback")}
                </span>
                {!productFeedbackIntegrationEnabled ? (
                  <HugeiconsIcon icon={ArrowUpRight01Icon} className="ml-auto size-4 shrink-0 text-muted-foreground" />
                ) : null}
              </DropdownMenuItem>
            </>
          ) : null}
          <DropdownMenuSeparator />
          <AppVersions
            className="px-2.5 py-1.5"
            web={t("webVersion")}
            app={appVersion ? t("appVersion") : null}
            appVersion={appVersion}
          />
        </DropdownMenuContent>
      </DropdownMenu>
      {dialogMounted ? (
        <WhatsNewDialog open={dialogOpen} onOpenChange={setDialogOpen} />
      ) : null}
      {feedbackDialogMounted ? (
        <ProductFeedbackDialog
          open={feedbackDialogOpen}
          onOpenChange={setFeedbackDialogOpen}
          Body={FeedbackRichBody}
        />
      ) : null}
    </>
  );
}

function SidebarFooter({
  onMenuOpenChange,
  portalOwner,
  mobile = false,
}: {
  onMenuOpenChange?: (open: boolean) => void;
  portalOwner: string;
  mobile?: boolean;
}) {
  const { productFeedbackIntegrationEnabled, productFeedbackUrl } = useRuntimeConfig();
  return (
    <div className="flex items-center gap-0.5">
      <div className="min-w-9 flex-1">
        <AccountButton mobile={mobile} onMenuOpenChange={onMenuOpenChange} />
      </div>
      <UsageIndicator
        variant="sidebar"
        onOpenChange={onMenuOpenChange}
      />
      <ChangelogButton
        mobile={mobile}
        portalOwner={portalOwner}
        productFeedbackIntegrationEnabled={productFeedbackIntegrationEnabled}
        productFeedbackUrl={productFeedbackUrl}
        onMenuOpenChange={onMenuOpenChange}
      />
    </div>
  );
}

/**
 * The foot of the primary rail (MIN-1207): help, the AI budget ring and the
 * account, one 36 px control each. On a phone the same three head the
 * navigation sheet (SidebarFrame).
 */
export function AppRailFooter({ portalOwner, onMenuOpenChange }: {
  portalOwner: string;
  onMenuOpenChange?: (open: boolean) => void;
}) {
  const { productFeedbackIntegrationEnabled, productFeedbackUrl } = useRuntimeConfig();
  return (
    <div className="flex flex-col items-center gap-1.5">
      <ChangelogButton
        rail
        portalOwner={portalOwner}
        productFeedbackIntegrationEnabled={productFeedbackIntegrationEnabled}
        productFeedbackUrl={productFeedbackUrl}
        onMenuOpenChange={onMenuOpenChange}
      />
      <UsageIndicator variant="rail" onOpenChange={onMenuOpenChange} />
      <AccountButton rail onMenuOpenChange={onMenuOpenChange} />
    </div>
  );
}

/**
 * The sidebar surface of both navigation layouts. On a phone the account,
 * usage and help head the sheet; on the desktop they live in the rail and the
 * frame fills the secondary sidebar's dock inside the content pane.
 */
export function SidebarFrame({ id, mobile = false, children, onLayerOpenChange, onNavigate, focusRef }: {
  id: string; mobile?: boolean; children: ReactNode;
  onLayerOpenChange?: (open: boolean) => void;
  /** A link of the sheet was followed; the sheet decides from it whether to close. */
  onNavigate?: (link: HTMLAnchorElement) => void; focusRef?: Ref<HTMLElement>;
}) {
  return <aside ref={focusRef} tabIndex={mobile ? -1 : undefined} id={id} data-sidebar-navigation data-mobile-sidebar={mobile || undefined}
    className="flex h-full min-h-0 w-full flex-col overflow-hidden bg-sidebar text-sidebar-foreground outline-none"
    onClickCapture={mobile ? (event) => {
      const link = isPlainNavigationClick(event) && event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[href]") : null;
      if (link) onNavigate?.(link);
    } : undefined}>
    {/* On a phone the account, the usage and what's new head the sheet, on
        the row of its close button (MIN-907); the sidebar's own header band
        follows under them. The row's pill keeps the sheet's top inset on its
        left too, so its curve follows the sheet's corner; the right inset
        clears the close button with a gap. */}
    {mobile && <div data-sidebar-footer className="shrink-0 pb-2 pl-2 pr-16">
      <SidebarFooter portalOwner={id} mobile onMenuOpenChange={onLayerOpenChange} />
    </div>}
    {children}
  </aside>;
}

/** The desktop command/filter band is shared without mobile-specific chrome. */
function SidebarTopBand({ secondary = false, headerRef }: {
  secondary?: boolean; headerRef?: Ref<HTMLDivElement>;
}) {
  return (
      <div
        data-secondary={secondary || undefined}
        className={cn(
          "sidebar-brand-row relative flex h-[var(--app-content-header-height)] shrink-0 items-center",
          // Level 2/3: the teleported filter strip carries its own gutter, so
          // the band's px-2.5 must not wrap it a second time. On the desktop
          // layout, New issue sits 9 px from the pane's top and left edges,
          // concentric with its corner (SIDEBAR_HEADER_ACTION_CLASS).
          // Its line is the filter strip's own (`--app-pane-cut` in
          // app/globals.css draws both on the docked panel).
          !secondary && cn(GUTTER, "border-b border-border app-desktop:px-[9px]"),
        )}
      >
        {/* Desktop: hung from the top rather than centered, so the 36 px
            button lines up with the rail's Home button beside it, top and
            middle alike. */}
        <div className={cn("flex h-full w-full min-w-0 items-center app-desktop:items-start app-desktop:pt-[9px]", secondary && "hidden")}>
          <div className="flex w-full min-w-0 shrink-0 gap-1">
            <NewMenu variant="sidebar" collapsed={false} />
          </div>
        </div>
        <div
          ref={headerRef}
          className={cn(
            "relative h-[var(--app-content-header-height)] w-full min-w-0",
            !secondary && "hidden",
          )}
        />
      </div>
  );
}

/**
 * The versions under the “What's new” menu: one small (14px) minddy mark, tinted
 * with the environment's color as on the public site, at the start of the
 * first line; the desktop version sits under the web one, aligned with its
 * text rather than under the mark.
 */
function AppVersions({
  web,
  app,
  appVersion,
  className,
}: {
  web: string;
  app: string | null;
  appVersion: string | null | undefined;
  className?: string;
}) {
  return (
    <div className={cn("grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-2 gap-y-1 text-xs text-muted-foreground", className)}>
      <MinddyLogo className={cn("h-3.5 w-3.5 shrink-0 text-foreground", ENV_LOGO_TINT[getAppEnv()])} />
      <span className="truncate">{web}</span>
      <span className="tabular-nums">{APP_VERSION}</span>
      {app && appVersion ? (
        <>
          <span className="col-start-2 truncate">{app}</span>
          <span className="tabular-nums">{appVersion}</span>
        </>
      ) : null}
    </div>
  );
}

export type SidebarBackBadge = { count: number; label: string; alert?: boolean };

/** The secondary-level browse row uses the same geometry in both layouts. */
export function SidebarBackRow({ label, onBack, ariaLabel, badge, trailing }: {
  label: string; onBack: () => void; ariaLabel?: string;
  /** The badge of the level this row returns to, worn by the chevron. */
  badge?: SidebarBackBadge;
  /** A control beside the back button (a project's switcher, MIN-884): the
      button then shrinks to its label and the control takes the rest. */
  trailing?: ReactNode;
}) {
  const shown = badge && (badge.count > 0 || badge.alert) ? badge : undefined;
  return <div className="shrink-0 pt-[calc((var(--app-content-header-height)-2.25rem)/2)] pb-2">
    <div className={cn(GUTTER, trailing != null && "flex items-center gap-1")}>
      <button type="button" data-sidebar-back onClick={onBack} aria-label={ariaLabel}
        className={cn("relative flex h-9 min-w-0 items-center rounded-lg text-sm font-medium transition-colors", ROW_PL, "pr-3 text-sidebar-foreground hover:bg-sidebar-accent/60 hover:text-sidebar-foreground focus-visible:bg-sidebar-accent focus-visible:text-sidebar-foreground",
          // The label stays whole; only a label wider than half the row
          // gives way, so the switcher always keeps room for its name.
          trailing != null ? "max-w-1/2 shrink-0" : "w-full")}>
        <span className="absolute left-[9px] top-1/2 flex size-[18px] -translate-y-1/2">
          <HugeiconsIcon icon={ArrowLeft01Icon} className="size-[18px] shrink-0" aria-hidden />
          {shown && (
            // The inbox's pill geometry, in a neutral tone: red stays the
            // inbox's own call for attention. It starts at the glyph's tip,
            // which only fills the left half of its 18 px box. Amber marks the assignment
            // alert, as the triangle does on Home's row.
            <span data-sidebar-back-badge aria-label={shown.label}
              className={cn("absolute left-3 -top-2.5 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[0.625rem] font-semibold leading-none tabular-nums ring-2 ring-sidebar",
                shown.alert ? BACK_BADGE_ALERT_CLASS : "bg-muted-foreground text-background",
                shown.count <= 0 && "left-3 -top-0.5 h-2.5 min-w-2.5 px-0")}>
              {shown.count > 0 ? countLabel(shown.count) : null}
            </span>
          )}
        </span>
        <span className={cn("min-w-0 truncate", trailing != null ? "pl-6" : "flex-1 text-center")}>{label}</span>
      </button>
      {trailing}
    </div>
  </div>;
}

/* ─── Levels (MIN-546) ─────────────────────────────────────────────── */

/**
 * What the back row of a level 2/3 sidebar is NAMED after, and which route
 * would carry the panel one level up — the href a context menu (open in a
 * new tab, copy) still speaks. The row itself only lifts the sidebar's
 * panel; it never navigates.
 *
 * Global pages name the home level; a project page names the project's
 * Tickets page. Pure static route mapping: the level switches from the
 * server's HTML, no mounted-count involved.
 */
function secondaryNavBackTarget(
  pathname: string,
  t: (key: MessageKey<"Nav">) => string,
  /** The project board shows one objective's issues (`?objective=`): it sits
      in the objectives list, whose bar the board mounts. */
  objectiveBoard = false,
): { label: string; href: string } | null {
  const board = objectiveBoard ? /^\/projects\/([^/]+)\/?$/.exec(pathname) : null;
  if (board) return { label: t("objectives"), href: projectPath(board[1]) };
  const project = /\/projects\/([^/]+)\/(triage|feedback|objectives|pages|routines|settings)(?:\/|$)/.exec(
    pathname,
  );
  if (project) {
    const labels: Record<string, MessageKey<"Nav">> = {
      triage: "triage",
      feedback: "feedback",
      objectives: "objectives",
      pages: "pages",
      routines: "routines",
      settings: "projectSettings",
    };
    return { label: t(labels[project[2]]), href: projectPath(project[1]) };
  }
  if (pathname.startsWith("/library")) return { label: t("library"), href: "/home" };
  if (pathname.startsWith("/trash")) return { label: t("trash"), href: "/home" };
  if (pathname.startsWith("/pull-requests")) return { label: t("pullRequests"), href: "/home" };
  if (/^\/agents(?:\/|$)/.test(pathname)) return { label: t("agentsPage"), href: "/home" };
  if (pathname.startsWith("/settings")) return { label: t("accountSettings"), href: "/home" };
  if (pathname.startsWith("/admin")) return { label: t("adminDashboard"), href: "/home" };
  return null;
}


/**
 * The desktop sidebar — the MODULAR primary (MIN-546).
 *
 * Hand-rolled (rather than a generic sidebar primitive) so the navigation can play
 * its level swaps: the top band (quick actions, then the page's filter strip)
 * and the footer stay put while only the panel between them fades/slides in
 * the swap's direction — going deeper, the incoming panel enters from the
 * right and the outgoing one leaves to the left; going back, the reverse. `modeKey` ("home" |
 * `project-<id>`) keys the project panel; the panel itself is chosen by the
 * route: `routeHasSecondaryNav` routes swap the nav for the page's teleported
 * secondary bar, under the back row. The aside NEVER resizes: a level change
 * is a content swap inside the same column, and nothing outside moves.
 *
 * The back rows BROWSE the levels without leaving the page (the `backLevel`
 * of the secondary sidebar context): pressing back lifts the panel one level
 * — a project page falls back to the project panel, then to the home panel —
 * while the main content keeps its place, and any picked row navigates for
 * real, rebasing the levels to the route. `homeSections` carries the home
 * panel for those lifts reached FROM a project page (the shell passes both
 * variants; the route only ever asks for one of them).
 *
 * The teleport points (`headerSlot`, `slot`) are installed by the level-2/3
 * panel and stay mounted across route changes within it — the pages' bars
 * portal INTO the sidebar. In mobile layout none of this renders (mobile shell).
 */
/** The alert tone of a back badge, shared with the rail's badges. */
export const BACK_BADGE_ALERT_CLASS = "bg-amber-500 text-white";

// Memoized: the shell re-renders for every query it reads; the sidebar
// follows its own props and hooks (MIN-875).
export const AppSidebar = memo(function AppSidebar({
  sections,
  homeSections,
  modeKey,
  currentProject,
  projects,
  backBadgeFor,
}: {
  sections: AppNavSection[];
  /** The home panel, for the back-row lifts reached from a project page. */
  homeSections: AppNavSection[];
  modeKey: string;
  currentProject: Project | null;
  projects: Project[];
  /** The badge of the level a back row returns to, by its href (MIN-695). */
  backBadgeFor?: (href: string) => SidebarBackBadge | undefined;
}) {
  const reduce = useReducedMotion();
  const t = useTranslations("Nav");
  const pathname = useDisplayedPathname();
  const { setHeaderSlot, setSlot, backLevel, goBack, resetBack } =
    useSecondarySidebar();

  // The active route names the base level; the back rows stack browse levels
  // on top of it without touching the URL.
  // The query comes from the same place as the pathname: mixing the pending
  // board's path with the objectives page's query dropped the objective for
  // the time of the navigation, and the sidebar played a level swap there
  // and back.
  const displayedObjective = useDisplayedSearchParam("objective");
  const objectiveBoard = objectiveIdFromBoardLocation(pathname, displayedObjective) !== null;
  const back = secondaryNavBackTarget(pathname, t, objectiveBoard);
  const panel = sidebarPanelForRoute(
    back !== null,
    currentProject !== null,
    backLevel,
  );
  const showSecondary = panel === "secondary";
  // Depth of the panel on screen, for the direction of its swaps: home,
  // then a project, then the teleported bar.
  const direction = usePanelDirection(
    panel === "home" ? 0 : panel === "project" ? 1 : 2,
    panel === "project" ? modeKey : panel,
  );

  // The edge fades follow the scroller of the panel on screen: the level 2/3
  // top fade only shows once the page's list has scrolled (at rest it would
  // dim the first option for nothing), and the bottom fade only while rows
  // remain below — at the end of the list, or when it does not overflow, the
  // last option is not dimmed either.
  const { ref: panelsRef, edges: scrollEdges } = useSidebarScrollEdges<HTMLDivElement>();
  const slotRef = useCallback((node: HTMLDivElement | null) => {
    setSlot(node);
  }, [setSlot]);

  const shellTransition = reduce ? { duration: 0 } : transitions.panel;

  // Moving between the pages of level 2/3 (pull requests → routines, a
  // project's triage → its feedback, another project on the same tab) is not
  // a level change: the panel and its teleport slot stay mounted. The new
  // page's list still arrives with the same slide and fade as a level swap,
  // forward like any lateral move. Opening another item of the same page
  // keeps the back target, so the list does not move under the pointer.
  const level2Ref = useRef<HTMLDivElement>(null);
  const level2Key = back ? `${back.href}|${back.label}` : null;
  const previousLevel2 = useRef({ key: level2Key, shown: showSecondary });
  useLayoutEffect(() => {
    const previous = previousLevel2.current;
    previousLevel2.current = { key: level2Key, shown: showSecondary };
    const element = level2Ref.current;
    if (reduce || !element || !showSecondary || !previous.shown || previous.key === level2Key) return;
    // At its first frame before the next paint: the new page's rows must
    // not flash at rest before the slide starts.
    element.style.opacity = "0";
    const controls = animate(
      element,
      { opacity: [0, 1], x: [PANEL_OFFSET, 0] },
      transitions.panel,
    );
    // Interrupted (another page, or the level leaves), it lands at rest
    // rather than staying half-faded.
    return () => controls.complete();
  }, [level2Key, showSecondary, reduce]);

  const level1 = (
    <SidebarNav
      sections={sections}
      currentProject={currentProject}
      projects={projects}
      onBack={goBack}
      resetBack={resetBack}
    />
  );

  // The home panel, for the back lifts reached from a project page: no
  // project context row (its rows are plain navigation), and no active row —
  // the page under it is not the panel's place until one is picked.
  const homeLevel = (
    <SidebarNav
      sections={homeSections}
      currentProject={null}
      projects={projects}
      onBack={goBack}
      resetBack={resetBack}
    />
  );

  /**
   * Level 2/3 panel: the back row — one level up, named after the current
   * page — and, under it, the empty frame the page's bar teleports into.
   * The panel stays mounted across sibling routes (pull requests →
   * routines), and so does the back row: only its label changes, because
   * moving between pages of the same level is not a level change and must
   * not remount the slot. The whole panel slides in place instead (see
   * `level2Key` above).
   */
  const level2 = (
    <div ref={level2Ref} className="flex min-h-0 flex-1 flex-col">
      <div className="relative h-[calc((var(--app-content-header-height)-2.25rem)/2+2.25rem+0.5rem)] shrink-0">
      <AnimatePresence mode="sync" initial={false}>
        {back && (
          <SidebarPanelTransition
            key="back"
            className="absolute inset-x-0 top-0"
            direction={1}
            transition={shellTransition}
          >
            <SidebarBackRow label={back.label} onBack={goBack} badge={backBadgeFor?.(back.href)}
              // A project's pages switch project in place (MIN-884): the
              // picked project opens on the same tab.
              trailing={currentProject && projectSegmentFromPath(pathname) ? (
                <ProjectSwitcher currentProject={currentProject} projects={projects}
                  objectiveBoard={objectiveBoard} />
              ) : undefined} />
          </SidebarPanelTransition>
        )}
      </AnimatePresence>
      </div>
      {/* Same horizontal gutter as the level-1 rows: whatever the level or
          the page, the options start and end at the same width. */}
      <div ref={slotRef} className={cn("flex min-h-0 flex-1 flex-col", GUTTER)} />
    </div>
  );

  const railId = useId();

  return (
    <SidebarFrame id={railId}>
      {/* The top band COMMANDS the column: level 2/3 keeps the page's filter
          strip teleported here, the other levels the creation controls.
          Pinned strip — what drives the list should be here. */}
      <SidebarTopBand secondary={showSecondary} headerRef={setHeaderSlot} />

      {/* All levels live in the same flex-1 area, stacked absolutely so a
          swap animates over a stable layout instead of resizing anything. */}
      <div ref={panelsRef} className="relative flex min-h-0 flex-1 flex-col">
        {/* Keep the portal destination mounted: changing navigation levels
            must not reparent or remount a page's list during the animation. */}
        <motion.div
          data-sidebar-panel="secondary"
          className="absolute inset-0 flex min-h-0 flex-col pr-0"
          inert={!showSecondary}
          aria-hidden={!showSecondary}
          initial={false}
          // The deepest level: hidden, it always waits on the right — it
          // enters from there going down and leaves there going back.
          animate={{ opacity: showSecondary ? 1 : 0, x: showSecondary ? 0 : PANEL_OFFSET }}
          transition={shellTransition}
          style={{ pointerEvents: showSecondary ? "auto" : "none" }}
        >
          {level2}
        </motion.div>
        <AnimatePresence mode="sync" initial={false} custom={direction}>
          {showSecondary ? null : panel === "home" ? (
            <SidebarPanelTransition
              key="home"
              className="absolute inset-0 flex min-h-0 flex-col"
              direction={direction}
              transition={shellTransition}
            >
              {homeLevel}
            </SidebarPanelTransition>
          ) : (
            <SidebarPanelTransition
              key={modeKey}
              className="absolute inset-0 flex min-h-0 flex-col"
              direction={direction}
              transition={shellTransition}
            >
              {level1}
            </SidebarPanelTransition>
          )}
        </AnimatePresence>
        {/* Fades: scrolling options dissolve into the panel instead of being
            clipped hard against the band and the footer. The top fade lives
            on level 2/3 ONLY: it milestones the back row, which the other
            levels do not have (their first row is a plain option, e.g. pull
            requests, and a fade there just dims it). Starts BELOW the first
            row — geometry: row top padding + h-9 (2.25rem) + pb-2. Kept short
            (h-5): the panel's own scroll gap is wide, and a taller fade
            would sit on the first option row. Shown only once the list has
            scrolled under it. */}
        {showSecondary ? (
          <div
            aria-hidden
            className={cn(
              "pointer-events-none absolute inset-x-0 top-[calc((var(--app-content-header-height)-2.25rem)/2+2.25rem+0.5rem)] h-4 bg-gradient-to-b from-sidebar to-transparent transition-opacity duration-150",
              scrollEdges.start ? "opacity-100" : "opacity-0",
            )}
          />
        ) : null}
        {/* Bottom fade, on every level: options dissolve just above the
            account line while more of them remain below, and the fade
            leaves once the list reaches its end. */}
        <div
          aria-hidden
          className={cn(
            "pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-sidebar to-transparent transition-opacity duration-150",
            scrollEdges.end ? "opacity-100" : "opacity-0",
          )}
        />
      </div>

    </SidebarFrame>
  );
});
