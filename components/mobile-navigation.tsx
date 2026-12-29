"use client";

import { memo, useRef, useState, useLayoutEffect, useCallback, useEffect, useId, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { Add01Icon, Home01Icon, InboxIcon, Search01Icon, Settings01Icon, UnfoldMoreIcon } from "@hugeicons/core-free-icons";
import { AppIcon } from "@/components/icon";
import { createPortal } from "react-dom";
import { SecondarySidebarHeader } from "@/components/secondary-sidebar";
import { matchesFilter } from "@/components/sidebar-filter-field";
import { MobileCreateButton, MobileNumoButton } from "./mobile-nav-actions";
import { useNumoAvailable } from "@/lib/use-ai-availability";
import { openInbox } from "@/lib/inbox-launcher";
import { setMobileSidebarOpen, useMobileSidebarOpen } from "@/lib/mobile-sidebar";
import { MobileSidebarReveal } from "./mobile-sidebar-reveal";
import { MobileSheetScrollArea } from "./ui/mobile-sheet";
import { SidebarFrame, SidebarRows, type SidebarBackBadge } from "./app-sidebar";
import Link from "@/components/app-link";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { cn } from "@/lib/utils";
import { SearchSelect } from "@/components/search-select";
import { ProjectOrb } from "@/components/project-orb";
import { projectOrbSeed } from "@/lib/project-orb-colors";
import { defaultCreateProjectId, lastCreateProjectId } from "@/lib/last-create-project";
import type { NavSection, NavItem } from "@/components/nav-types";
import type { Project } from "@/lib/types";
import type { ContextMenuAction } from "@/components/issue-context-menu";
import { useMobileSecondarySidebar } from "@/lib/secondary-sidebar-context";
import { getMobileBridge } from "@/lib/mobile/bridge";
import { syncNativeNavigationBar } from "@/lib/mobile/native-navigation";
import { holdLaunchCover } from "@/lib/mobile/launch-cover";
import { watchSideChrome } from "@/lib/mobile/side-chrome";

export type MobileMenuPanel = {
  key: string;
  title: string;
  project?: Project;
  sidebarRoute?: string;
  sections?: MobileMenuSection[];
  render?: (navigation: MobileMenuNavigation) => ReactNode;
  /** The badge of the level this panel's back row returns to (MIN-695). */
  backBadge?: SidebarBackBadge;
};
export type MobileMenuSection = Omit<NavSection, "items"> & {
  items: (NavItem & { panel?: MobileMenuPanel; contextActions?: ContextMenuAction[] })[];
};
export type MobileMenuNavigation = { onBrowse: (panel: MobileMenuPanel) => void; onNavigate: () => void; headerHost?: HTMLElement | null };

/**
 * A slot of the bottom bar. No focus style of its own: closing the palette or
 * the inbox hands the focus back here by script, and after a swipe the
 * browser counts that as visible focus, which painted the button gray. The
 * global keyboard ring (app/globals.css) still shows while Tab drives focus.
 */
const NAV_SLOT = "flex h-full min-w-0 items-center justify-center rounded-full outline-none";

type SidebarTab = "goTo" | "page";

/** The sidebar returns to its first view once it has slid out of sight. */
const SIDEBAR_RESET_MS = 320;

/**
 * The phone's navigation: the bottom bar, and the sidebar under the page
 * (MIN-1412), opened by the menu button of every header or by a swipe to the
 * right (components/mobile-sidebar-reveal.tsx).
 *
 * The sidebar is FLAT (MIN-959): one level, which always opens the same way.
 * The desktop sidebar's drill-down (home → project → collection, with back
 * rows) lost people on a phone, so here every row is a destination: a
 * project picker over that project's sections as tiles, then the app's own
 * destinations. The picker starts on the page's project, else the last one
 * an issue was created in; changing it changes the tiles, not the page. When
 * the current page has its own list (objectives, triage, settings…), a
 * second tab holds it, and the sidebar opens on that tab.
 * Going from Go to to a destination with such a list keeps the sidebar open
 * and turns it to that tab once the page is there (MIN-1022): the next tap
 * picks what the page shows.
 *
 * Memoized like the desktop sidebar: it is mounted (and hidden) on desktop too.
 */
export const MobileNavigation = memo(function MobileNavigation({ sections, initialPanel, initialPanels, homeAlertLabel, inboxCount = 0, inboxBadgeLabel, onSearch }: {
  sections: MobileMenuSection[];
  /** Where the page sits: its project's panel, then the page's own list. */
  initialPanel?: MobileMenuPanel;
  initialPanels?: MobileMenuPanel[];
  /** What Home asks to complete, said by a dot on its slot. */
  homeAlertLabel?: string;
  /** What waits in the inbox: unread notifications and pending invitations. */
  inboxCount?: number;
  inboxBadgeLabel?: string;
  onSearch: () => void;
}) {
  const t = useTranslations("Nav");
  const numoAvailable = useNumoAvailable();
  const pathname = usePathname();
  const sidebarId = useId();
  const focusTarget = useRef<HTMLElement>(null);
  const [headerHost, setHeaderHost] = useState<HTMLDivElement | null>(null);
  const menuOpen = useMobileSidebarOpen();
  // Null until a tab is picked: the page's own list when it has one, since it
  // is what the page navigates.
  const [tab, setTab] = useState<SidebarTab | null>(null);
  const [pickedProjectId, setPickedProjectId] = useState<string | null>(null);
  const secondary = useMobileSecondarySidebar();
  const routePanels = initialPanels ?? (initialPanel ? [initialPanel] : []);
  const projectPanel = routePanels.find((panel) => panel.project);
  // The page's own list: the route's panel that is not its project. When the
  // page mounts that list itself, the sidebar hosts it; otherwise the panel
  // renders its own copy.
  const pagePanel = routePanels.find((panel) => !panel.project);
  const hostsRouteList = !!pagePanel && pagePanel.sidebarRoute === pathname && !!secondary?.present;
  const hasPageTab = !!pagePanel && (hostsRouteList || !!pagePanel.render || !!pagePanel.sections);
  // Every project's panel, in the sidebar's order; the section that listed
  // them gives way to the picker, which takes its "New project" too. The
  // drafts stay in the + menu.
  const projectPanels = sections.flatMap((section) => section.items).flatMap((item) => item.panel?.project ? [item.panel] : []);
  const newProject = sections.flatMap((section) => section.items).find((item) => item.key === "new-project" && item.onClick && !item.disabled);
  const destinations = sections.filter((section) => !section.items.some((item) => item.panel?.project || item.key === "new-project"));
  const shownProjectPanel = projectPanels.find((panel) => panel.project!.id === pickedProjectId)
    ?? projectPanel ?? projectPanels.find((panel) => panel.project!.id === defaultCreateProjectId(projectPanels.map((panel) => panel.project!), lastCreateProjectId()));
  const onNavigate = useCallback(() => setMobileSidebarOpen(false), []);
  // The Go to destinations whose page has its own list: following one keeps
  // the sidebar open, to show that list.
  const listRoutes = new Set([...destinations.flatMap((section) => section.items), ...(shownProjectPanel?.sections?.flatMap((section) => section.items) ?? [])]
    .flatMap((item) => opensPageList(item) ? [destinationOf(item)!] : []));
  // Set while the sidebar waits for the destination it is turning to.
  const awaitingPageList = useRef(false);
  const onGoTo = (href: string | undefined) => {
    if (!href || !listRoutes.has(href)) { setMobileSidebarOpen(false); return; }
    if (href === pathname) { setTab("page"); return; }
    awaitingPageList.current = true;
  };
  // Every link the sidebar follows passes here; only Go to's may keep it open.
  const onFrameNavigate = (link: HTMLAnchorElement) => {
    if (link.closest('[data-mobile-sidebar-panel="goTo"]')) onGoTo(link.getAttribute("href") ?? undefined);
    else setMobileSidebarOpen(false);
  };
  useEffect(() => {
    if (!awaitingPageList.current) { setMobileSidebarOpen(false); return; }
    awaitingPageList.current = false;
    setTab("page");
  }, [pathname]);
  useEffect(() => () => setMobileSidebarOpen(false), []);
  // Each opening starts afresh: what was browsed last time is not kept. Reset
  // on closing, since a swipe shows the sidebar before it counts as open.
  useEffect(() => {
    if (menuOpen) return;
    awaitingPageList.current = false;
    const timer = setTimeout(() => { setTab(null); setPickedProjectId(null); }, SIDEBAR_RESET_MS);
    return () => clearTimeout(timer);
  }, [menuOpen]);
  // A list that registers late (or never) leaves Go to showing meanwhile.
  const shownTab: SidebarTab = hasPageTab ? tab ?? "page" : "goTo";
  const typing = useTypingInField();
  // In the mobile app the shell draws this bar natively, over this one
  // (lib/mobile/native-navigation.ts).
  const navRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const shell = getMobileBridge()?.shell;
    if (!shell || !navRef.current) return;
    // At launch the app appears with its bar: the launch screen waits for
    // the shell to have drawn it (lib/mobile/launch-cover.ts).
    const barDrawn = holdLaunchCover();
    const stop = syncNativeNavigationBar(navRef.current, shell, undefined, barDrawn);
    if (!stop) barDrawn();
    return () => { barDrawn(); stop?.(); };
  }, []);
  // Where the system's controls stand on a side (iPhone Duo), the bar stands
  // there too, vertical (lib/mobile/side-chrome.ts, app/globals.css).
  useEffect(() => watchSideChrome(document), []);
  const homeLabel = homeAlertLabel ? `${t("home")} — ${homeAlertLabel}` : t("home");
  const inboxLabel = inboxCount > 0 && inboxBadgeLabel ? `${t("inbox")} — ${inboxBadgeLabel}` : t("inbox");
  const pageNavigation: MobileMenuNavigation = { onBrowse: () => {}, onNavigate, headerHost: shownTab === "page" ? headerHost : null };
  return <>
    <nav ref={navRef} aria-label={t("mainNavigation")} data-mobile-navigation data-typing={typing ? "" : undefined} className="fixed inset-x-0 bottom-0 z-40 flex justify-center pb-[max(1rem,env(safe-area-inset-bottom))] app-desktop:hidden">
      {/* Without AI the Numo slot leaves (MIN-851): four slots, as wide each. */}
      <div className={cn(
        "grid h-12 grid-rows-1 items-center rounded-full border border-border bg-background shadow-lg",
        numoAvailable ? "w-[min(100%-2rem,320px)] grid-cols-5" : "w-[min(100%-2rem,256px)] grid-cols-4",
      )}>
        <Link href="/home" data-nav-slot="home" data-nav-badge={homeAlertLabel ? "" : undefined} aria-label={homeLabel} aria-current={pathname === "/home" ? "page" : undefined} className={`${NAV_SLOT} relative`}>
          <AppIcon icon={Home01Icon} className="size-[22px]" />
          {homeAlertLabel && <span aria-hidden className="absolute top-2.5 right-[calc(50%-14px)] size-2 rounded-full bg-amber-500 ring-2 ring-background" />}
        </Link>
        <button type="button" data-nav-slot="search" aria-label={t("searchPlaceholder")} onClick={onSearch} className={NAV_SLOT}><AppIcon icon={Search01Icon} className="size-[22px]" /></button>
        <button type="button" data-nav-slot="inbox" data-nav-badge={inboxCount > 0 ? "" : undefined} aria-label={inboxLabel} onClick={openInbox} className={`${NAV_SLOT} relative`}>
          <AppIcon icon={InboxIcon} className="size-[22px]" />
          {inboxCount > 0 && <span aria-hidden className="absolute top-2.5 right-[calc(50%-14px)] size-2 rounded-full bg-primary ring-2 ring-background" />}
        </button>
        {numoAvailable ? <MobileNumoButton /> : null}
        <MobileCreateButton />
      </div>
      {/* The progressive blur behind the pill, over what scrolls under it.
          After the pill: the native bar reads the pill as the first child
          (lib/mobile/native-navigation.ts). */}
      <div data-mobile-nav-blur aria-hidden />
    </nav>
    <MobileSidebarReveal open={menuOpen} onOpenChange={setMobileSidebarOpen} anchor={navRef} focusTarget={focusTarget} label={t("mainNavigation")}>
      <SidebarFrame id={sidebarId} mobile onNavigate={onFrameNavigate} focusRef={focusTarget}>
        {hasPageTab && <div data-mobile-nav-tabs className="shrink-0 px-2.5 pt-2 pb-1">
          <SegmentedControl<SidebarTab>
            options={[{ value: "goTo", label: t("goTo") }, { value: "page", label: pagePanel!.title }]}
            value={shownTab} onChange={setTab} ariaLabel={t("goTo")} className="w-full" />
        </div>}
        <div className="relative flex min-h-0 flex-1 flex-col">
          {/* The page's list stays mounted while the other tab shows: the
              page owns its selection and filters, and keeps them. */}
          {hasPageTab && <div data-mobile-sidebar-panel="page" hidden={shownTab !== "page"} inert={shownTab !== "page"} className="flex min-h-0 flex-1 flex-col [&[hidden]]:hidden">
            <div ref={setHeaderHost} className="shrink-0 empty:hidden" />
            {hostsRouteList
              ? <MobileCollectionMenu route={pathname} active={shownTab === "page"} onNavigate={onNavigate} headerHost={headerHost} />
              : <MobileSheetScrollArea className="space-y-4 px-2.5 pb-2">
                {pagePanel!.render ? pagePanel!.render(pageNavigation) : <MobileStaticMenu sections={pagePanel!.sections ?? []} {...pageNavigation} />}
              </MobileSheetScrollArea>}
          </div>}
          <div data-mobile-sidebar-panel="goTo" hidden={shownTab !== "goTo"} inert={shownTab !== "goTo"} className="flex min-h-0 flex-1 flex-col [&[hidden]]:hidden">
            <MobileSheetScrollArea className="space-y-4 px-2.5 pt-1 pb-2">
              {shownProjectPanel?.project && <ProjectTiles project={shownProjectPanel.project}
                projects={projectPanels.map((panel) => panel.project!)} onPickProject={setPickedProjectId}
                newProject={newProject && { label: newProject.label, onSelect: () => { setMobileSidebarOpen(false); newProject.onClick!(); } }}
                items={shownProjectPanel.sections?.flatMap((section) => section.items) ?? []} onNavigate={onGoTo} />}
              <MobileMenuRows sections={destinations} onNavigate={onGoTo} />
            </MobileSheetScrollArea>
          </div>
        </div>
      </SidebarFrame>
    </MobileSidebarReveal>
  </>;
});

/** Where a row leads: its own link, or the page of the panel it used to open. */
function destinationOf(item: MobileMenuSection["items"][number]): string | undefined {
  return item.panel?.sidebarRoute ?? item.href;
}

/** Whether a row's page has its own list, which the sidebar shows in a tab. */
function opensPageList(item: MobileMenuSection["items"][number]): boolean {
  return !!item.panel && !item.panel.project && !!(item.panel.render || item.panel.sections) && !!destinationOf(item);
}

/** Every row is a destination: nothing in this sidebar opens a level below. */
export function MobileMenuRows({ sections, onNavigate }: { sections: MobileMenuSection[]; onNavigate: (href: string | undefined) => void }) {
  return <SidebarRows sections={sections.map((section) => ({ ...section, items: section.items.map((item) => ({
    ...item, href: destinationOf(item), descends: false,
    onClick: () => { onNavigate(destinationOf(item)); item.onClick?.(); },
  })) }))} />;
}

/** The fill of a project tile, and of the picker's row above the tiles. */
const PROJECT_TILE = "rounded-2xl bg-sidebar-accent/40 outline-none transition-colors active:bg-sidebar-accent";

/**
 * A project's sections as tiles, under a picker of the projects: the place
 * people move most within, in reach of a thumb, with what waits in triage and
 * feedback. The picker heads them as one wide tile, since it says whose
 * sections these are; the project's settings sit beside its name rather than
 * among the sections, where they were alone on a last row.
 */
function ProjectTiles({ project, projects, onPickProject, newProject, items, onNavigate }: {
  project: Project;
  projects: Project[];
  onPickProject: (projectId: string) => void;
  /** Absent when the plan allows no further project. */
  newProject?: { label: string; onSelect: () => void };
  items: MobileMenuSection["items"];
  onNavigate: (href: string) => void;
}) {
  const t = useTranslations("Nav");
  const tCreation = useTranslations("Creation");
  const orb = (item: Project, className: string) => <ProjectOrb seed={projectOrbSeed(item)} iconUrl={item.icon_url} className={className} />;
  const settings = items.find((item) => item.key === "settings");
  const settingsHref = settings && destinationOf(settings);
  return <section data-mobile-project-tiles aria-label={project.name}>
    <div className="flex gap-2 pb-2">
      <SearchSelect
        value={project.id}
        onChange={(id) => { if (id) onPickProject(id); }}
        options={projects.map((item) => ({ value: item.id, label: item.name, keywords: [item.key], icon: orb(item, "size-7 rounded-[8px]") }))}
        menuActions={newProject && [{ id: "new-project", ...newProject, icon: <AppIcon icon={Add01Icon} className="size-4" />, inSearchRow: true }]}
        searchPlaceholder={tCreation("searchProject")}
        emptyText={tCreation("noProject")}
        trigger={<button type="button" data-mobile-project-picker aria-label={`${project.name} — ${t("switchProject")}`}
          className={cn(PROJECT_TILE, "flex h-14 min-w-0 flex-1 items-center gap-3 px-3 text-left text-base font-semibold text-sidebar-foreground")}>
          {orb(project, "size-8 rounded-[9px]")}
          <span className="min-w-0 flex-1 truncate">{project.name}</span>
          <AppIcon icon={UnfoldMoreIcon} className="size-[18px] shrink-0 text-sidebar-foreground/60" />
        </button>}
      />
      {settingsHref && <Link href={settingsHref} onClick={() => onNavigate(settingsHref)} data-sidebar-navigation-item
        aria-label={settings.label} aria-current={settings.active ? "page" : undefined}
        className={cn(PROJECT_TILE, "flex size-14 shrink-0 items-center justify-center",
          settings.active ? "bg-sidebar-accent text-sidebar-foreground" : "text-sidebar-foreground/75")}>
        <AppIcon icon={Settings01Icon} className="size-5" />
      </Link>}
    </div>
    <ul className="grid grid-cols-3 gap-2">
      {items.filter((item) => item !== settings).map((item) => {
        const href = destinationOf(item);
        const Icon = item.icon;
        if (!href) return null;
        return <li key={item.key}>
          <Link href={href} onClick={() => onNavigate(href)} aria-current={item.active ? "page" : undefined} data-sidebar-navigation-item
            className={cn(PROJECT_TILE, "relative flex h-[4.5rem] flex-col items-center justify-center gap-1.5 px-1 text-xs font-medium",
              item.active ? "bg-sidebar-accent text-sidebar-foreground" : "text-sidebar-foreground/75")}>
            {Icon && <Icon className="size-5 shrink-0" />}
            <span className="max-w-full truncate">{item.label}</span>
            {item.badge && <span className="absolute top-1.5 right-2">{item.badge}</span>}
          </Link>
        </li>;
      })}
    </ul>
  </section>;
}

/** Keep portal destinations mounted like desktop so the page keeps its own state. */
function MobileCollectionMenu({ route, active, onNavigate, headerHost }: {
  route: string; active: boolean; onNavigate: () => void; headerHost: HTMLElement | null;
}) {
  const secondary = useMobileSecondarySidebar();
  const [body, setBody] = useState<HTMLDivElement | null>(null);
  const [header, setHeader] = useState<HTMLDivElement | null>(null);
  const setHost = secondary?.setMobileHost;
  useLayoutEffect(() => {
    if (!setHost || !header || !body) return;
    setHost({ route, header, body, onNavigate });
    return () => setHost(null);
  }, [setHost, route, header, body, onNavigate]);
  return <>
    {headerHost && createPortal(<div ref={setHeader} hidden={!active} inert={!active} />, headerHost)}
    <MobileSheetScrollArea className="space-y-4 px-2.5 pb-2">
      <div ref={setBody} />
    </MobileSheetScrollArea>
  </>;
}

function MobileStaticMenu({ sections, headerHost, onNavigate }: { sections: MobileMenuSection[] } & MobileMenuNavigation) {
  const t = useTranslations("Settings");
  const tc = useTranslations("Common");
  const [query, setQuery] = useState("");
  const count = sections.reduce((total, section) => total + section.items.length, 0);
  return <>
    {headerHost && createPortal(<SecondarySidebarHeader filter={{ value: query, onChange: setQuery, placeholder: t("filterPlaceholder", { count }), clearLabel: tc("clearFilter") }} />, headerHost)}
    <MobileMenuRows sections={sections.map((section) => ({ ...section, items: section.items.filter((item) => matchesFilter(query, [item.label])) }))} onNavigate={onNavigate} />
  </>;
}

/** A text field has the focus — a page title, a comment, a search field — so
    the keyboard is up and the bottom navigation would only cover the text. */
function isTextField(element: Element | null): boolean {
  if (!(element instanceof HTMLElement)) return false;
  if (element.isContentEditable || element instanceof HTMLTextAreaElement) return true;
  return element instanceof HTMLInputElement &&
    !["checkbox", "radio", "button", "submit", "reset", "range", "color", "file", "image"].includes(element.type);
}

function useTypingInField(): boolean {
  const [typing, setTyping] = useState(false);
  useEffect(() => {
    // `focusout` fires before the next field takes the focus: read the active
    // element once the move is over.
    const update = () => queueMicrotask(() => setTyping(isTextField(document.activeElement)));
    update();
    document.addEventListener("focusin", update);
    document.addEventListener("focusout", update);
    // A focused field removed with its sheet (the palette swiped away) sends
    // no focusout in WebKit: the bar stayed hidden until the next tap
    // (MIN-907). Layers mount and leave as children of the body.
    const layers = new MutationObserver(update);
    layers.observe(document.body, { childList: true });
    return () => {
      document.removeEventListener("focusin", update);
      document.removeEventListener("focusout", update);
      layers.disconnect();
    };
  }, []);
  return typing;
}
