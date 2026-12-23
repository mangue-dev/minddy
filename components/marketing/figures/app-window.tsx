import type { CSSProperties, ReactNode } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Add01Icon,
  ArrowDown01Icon,
  ArrowLeft01Icon,
  GitPullRequestIcon,
  Home01Icon,
  InboxIcon,
  PanelLeftCloseIcon,
  PanelLeftOpenIcon,
  Search01Icon,
} from "@hugeicons/core-free-icons";
import { AgentsIcon } from "@/components/agents-icon";
import { BOARD_ICON } from "@/components/feature-icons";
import { ProjectOrb } from "@/components/project-orb";
import { UserAvatar } from "@/components/user-avatar";
import { appTabDividerFade, appTabPaneCorners, appTabShapePaths } from "@/lib/app-tab-shape";
import { cn } from "@/lib/utils";
import { PEOPLE, PROJECT_ORB, type Person } from "./figure-data";

/**
 * minddy's desktop window, for the public illustrations: the icon rail, the
 * tabs, the pane with its sidebar and the panel docked on it. Server-rendered
 * markup that repeats the app's own classes and measures (`app-rail.tsx`,
 * `app-tab-strip.tsx`, `secondary-sidebar.tsx`), so it costs the page no
 * JavaScript. Compare a figure with the running app before changing it. Every
 * figure built with it is decoration: the caller hides it from assistive tech
 * and describes it.
 */

export function Orb({ className }: { className?: string }) {
  return <ProjectOrb seed={PROJECT_ORB} className={cn("size-4 shrink-0 rounded-[4px]", className)} />;
}

export function Portrait({ who, className }: { who: Person; className?: string }) {
  return <UserAvatar seed={PEOPLE[who].seed} alt="" className={cn("size-6", className)} />;
}

export type RailEntry = "home" | "inbox" | "pullRequests" | "agents" | "search";

const RAIL: { key: RailEntry; icon: ReactNode }[] = [
  { key: "home", icon: <HugeiconsIcon icon={Home01Icon} className="size-[18px]" /> },
  { key: "inbox", icon: <HugeiconsIcon icon={InboxIcon} className="size-[18px]" /> },
  { key: "pullRequests", icon: <HugeiconsIcon icon={GitPullRequestIcon} className="size-[18px]" /> },
  { key: "agents", icon: <AgentsIcon className="size-[18px]" /> },
  { key: "search", icon: <HugeiconsIcon icon={Search01Icon} className="size-[18px]" /> },
];

export type WindowTab = { label: string; icon: ReactNode; active?: boolean };

/** A project's board, as its tab shows it: the orb, then the board's glyph. */
export function BoardTabIcon() {
  return (
    <span className="flex shrink-0 items-center gap-1">
      <Orb />
      <HugeiconsIcon icon={BOARD_ICON} className="size-3.5" />
    </span>
  );
}

const TAB_WIDTH = 200;
const TAB_PITCH = TAB_WIDTH + 4;
const TAB_TOP = 4;
/** Where the pane starts, under the tabs. */
const PANE_TOP = 44;
const PANE_RADIUS = 25;
export const SIDEBAR_WIDTH = 320;

/** The outline the app draws for its active tab, for a tab that never moves. */
function activeTab(index: number) {
  const left = index * TAB_PITCH;
  const box = { left, right: left + TAB_WIDTH };
  const corners = appTabPaneCorners({ gapLeft: left, gapRight: PANE_RADIUS * 4, flare: 12, paneRadius: PANE_RADIUS });
  const flares = { flareLeft: corners.flareLeft, flareRight: corners.flareRight };
  return {
    paths: appTabShapePaths({ ...box, ...flares, top: TAB_TOP, paneTop: PANE_TOP, radius: 14 }),
    paneTopLeft: corners.paneTopLeft,
    dividerFade: appTabDividerFade(SIDEBAR_WIDTH + 0.5, { ...box, ...flares }),
    width: box.right + 12,
  };
}

export function AppWindow({
  tabs,
  rail,
  sidebarHidden,
  footer,
  panel,
  children,
  className,
}: {
  tabs: WindowTab[];
  rail: RailEntry;
  /** The pane fills the window: the toggle then offers to bring its sidebar back. */
  sidebarHidden?: boolean;
  /** The strip under the pane, where the app keeps Numo. */
  footer?: ReactNode;
  /** What the app docks on the pane: a `DockedPanel`. */
  panel?: ReactNode;
  children: ReactNode;
  /** The window's size and position. */
  className?: string;
}) {
  const active = activeTab(Math.max(0, tabs.findIndex((tab) => tab.active)));
  return (
    <div className={cn("relative flex overflow-hidden rounded-[20px] border border-foreground/10 bg-sidebar text-sm text-foreground", className)}>
      <div className="flex w-14 shrink-0 flex-col items-center text-sidebar-foreground/65">
        <span className="flex h-11 shrink-0 items-center">
          {/* Named the other way round, as in `sidebar-visibility-button.tsx`. */}
          <HugeiconsIcon icon={sidebarHidden ? PanelLeftCloseIcon : PanelLeftOpenIcon} className="size-[18px]" />
        </span>
        <span className="flex flex-col items-center gap-1.5 pt-2.5">
          {RAIL.map(({ key, icon }) => (
            <span
              key={key}
              className={cn("flex size-9 items-center justify-center rounded-lg", key === rail && "bg-background text-sidebar-foreground")}
            >
              {icon}
            </span>
          ))}
        </span>
      </div>
      <div className="relative flex min-w-0 flex-1 flex-col pr-3">
        <div className="relative z-20 flex h-11 shrink-0 items-start gap-1 pt-1">
          {tabs.map((tab) => (
            <span
              key={tab.label}
              className={cn("flex h-10 w-[200px] shrink-0 items-center gap-2 pr-7 pb-1 pl-2.5", tab.active ? "text-sidebar-foreground" : "text-muted-foreground")}
            >
              {tab.icon}
              <span className="truncate">{tab.label}</span>
            </span>
          ))}
          <span className="flex size-9 shrink-0 items-center justify-center text-muted-foreground">
            <HugeiconsIcon icon={Add01Icon} className="size-4" />
          </span>
        </div>
        <svg width={active.width} height={PANE_TOP + 1} className="absolute top-0 left-0 z-10" aria-hidden>
          <path d={active.paths.fill} className="fill-background" />
        </svg>
        <svg width={active.width} height={PANE_TOP} className="absolute top-0 left-0 z-10" aria-hidden>
          <path d={active.paths.stroke} className="fill-none stroke-border-chrome" />
        </svg>
        <div className="relative flex min-h-0 flex-1 flex-col">
          <div
            style={{ borderTopLeftRadius: active.paneTopLeft, "--divider-fade": active.dividerFade } as CSSProperties}
            className="relative flex min-h-0 flex-1 overflow-hidden rounded-[25px] border border-border-chrome bg-background"
          >
            {children}
          </div>
          {panel}
        </div>
        {footer ? (
          <div className="flex h-9 shrink-0 items-center justify-end px-2.5 text-[13px] font-medium text-sidebar-foreground/70">{footer}</div>
        ) : null}
      </div>
    </div>
  );
}

/** The assistant or an issue, over the pane and flush with its edges (`panel-geometry.ts`). */
export function DockedPanel({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("absolute inset-y-0 right-0 flex w-[450px] flex-col overflow-hidden rounded-[25px] border border-border bg-card shadow-lg", className)}>
      {children}
    </div>
  );
}

/** The pane's sidebar. The line on its right fades out under the active tab. */
export function PaneSidebar({ children }: { children: ReactNode }) {
  return (
    <div className="relative flex w-80 shrink-0 flex-col border-r border-border-chrome">
      <span className="absolute top-0 -right-px z-10 h-6 w-px bg-linear-to-b from-background to-transparent opacity-(--divider-fade)" />
      {children}
    </div>
  );
}

/** What narrows a list, and what acts on it. */
export function SidebarFilter({ label, children }: { label: string; children?: ReactNode }) {
  return (
    <div className="flex h-[50px] shrink-0 items-center gap-2 border-b border-border-chrome pr-[9px] pl-[19px] text-muted-foreground">
      <HugeiconsIcon icon={Search01Icon} className="size-4 shrink-0" />
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {children}
    </div>
  );
}

/** An icon button of the bars: 32 px, the glyph in its middle. */
export function BarButton({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cn("flex size-8 shrink-0 items-center justify-center text-sidebar-foreground/65", className)}>{children}</span>;
}

/** The level the sidebar shows, with the way back up and the project it belongs to. */
export function SidebarTitle({ project, children }: { project?: string; children: ReactNode }) {
  return (
    <div className={cn("relative mx-2.5 mt-[7px] mb-2 flex h-9 shrink-0 items-center font-medium", project ? "gap-1 pl-[33px]" : "justify-center")}>
      <HugeiconsIcon icon={ArrowLeft01Icon} className="absolute left-[9px] size-[18px]" />
      {children}
      {project && (
        <span className="ml-[21px] flex min-w-0 flex-1 items-center gap-2 pr-[9px] text-sidebar-foreground/70">
          <Orb className="size-[18px]" />
          <span className="flex-1 truncate">{project}</span>
          <HugeiconsIcon icon={ArrowDown01Icon} className="size-4" />
        </span>
      )}
    </div>
  );
}

/**
 * A laptop running minddy full screen: the menu bar is a black band, as macOS
 * draws it around the notch, then the hinge and the deck seen from the front. The window
 * is laid out at its real size, 1114 by 672 pixels, and scaled to the screen.
 */
export function Laptop({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("w-[868px]", className)}>
      <div className="mx-auto w-[804px] rounded-t-[24px] bg-[#8d8d92] p-[2px] pb-0 dark:bg-[#5b5b60]">
        <div className="rounded-t-[22px] bg-black px-[10px] pt-[32px] pb-[14px]">
          <div className="h-[470px] overflow-hidden rounded-b-[3px] bg-sidebar text-foreground">
            <div className="h-[672px] w-[1114px] origin-top-left scale-[0.7]">{children}</div>
          </div>
        </div>
      </div>
      <div className="relative h-[17px] rounded-t-[3px] rounded-b-[14px] bg-[#c4c4c9] dark:bg-[#77777c]">
        <span className="absolute top-0 left-1/2 h-[7px] w-[124px] -translate-x-1/2 rounded-b-[7px] bg-[#9b9ba1] dark:bg-[#55555a]" />
        <span className="absolute inset-x-0 bottom-0 h-[6px] rounded-b-[14px] bg-[#9b9ba1] dark:bg-[#55555a]" />
      </div>
    </div>
  );
}

/**
 * A phone running minddy, its lower end usually cut by the container: a metal
 * edge, a black border and the camera's cutout, then the app on its own page.
 */
export function Phone({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("relative w-[348px] rounded-[58px] bg-[#8d8d92] p-[2px] dark:bg-[#5b5b60]", className)}>
      <span className="absolute top-[118px] -left-[2.5px] h-7 w-[3px] rounded-l-[2px] bg-[#77777c]" />
      <span className="absolute top-[172px] -left-[2.5px] h-13 w-[3px] rounded-l-[2px] bg-[#77777c]" />
      <span className="absolute top-[236px] -left-[2.5px] h-13 w-[3px] rounded-l-[2px] bg-[#77777c]" />
      <span className="absolute top-[196px] -right-[2.5px] h-20 w-[3px] rounded-r-[2px] bg-[#77777c]" />
      <div className="h-full rounded-[56px] bg-black p-[9px]">
        <div className="relative flex h-full flex-col overflow-hidden rounded-[47px] bg-background text-foreground">
          <span className="absolute top-[11px] left-1/2 z-10 h-[29px] w-[98px] -translate-x-1/2 rounded-full bg-black" />
          <div className="flex h-[52px] shrink-0 items-center justify-between pr-[26px] pl-[34px] text-[15px] font-semibold tabular-nums">
            9:41
            <span className="flex items-center gap-[5px]">
              <svg viewBox="0 0 18 12" className="h-[11px] fill-current" aria-hidden>
                <rect y="8" width="3" height="4" rx="1" /><rect x="5" y="5.5" width="3" height="6.5" rx="1" /><rect x="10" y="3" width="3" height="9" rx="1" /><rect x="15" width="3" height="12" rx="1" />
              </svg>
              <svg viewBox="0 0 16 12" className="h-[11px] fill-none stroke-current" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
                <path d="M1.2 4.4a9.6 9.6 0 0 1 13.6 0M3.7 7a6 6 0 0 1 8.6 0" /><circle cx="8" cy="10" r="0.8" className="fill-current" />
              </svg>
              <svg viewBox="0 0 27 13" className="h-[12px] fill-current" aria-hidden>
                <rect x=".5" y=".5" width="23" height="12" rx="3.6" className="fill-none stroke-current" strokeOpacity=".4" /><rect x="2" y="2" width="20" height="9" rx="2.3" /><path d="M25 4.4v4.2c.8-.35 1.4-1.2 1.4-2.1S25.8 4.75 25 4.4Z" fillOpacity=".45" />
              </svg>
            </span>
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
