"use client";

import { useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Add01Icon,
  ArrowDown01Icon,
  ArrowLeft01Icon,
  ArrowRight01Icon,
  ArrowUpRight01Icon,
  AttachmentIcon,
  Cancel01Icon,
  CheckIcon,
  FilterIcon,
  GitPullRequestIcon,
  HelpCircleIcon,
  Home01Icon,
  InboxIcon,
  Link02Icon,
  ListChevronsDownUpIcon,
  Message01Icon,
  Mic01Icon,
  MoreHorizontalIcon,
  PanelLeftCloseIcon,
  PanelLeftOpenIcon,
  Search01Icon,
  Upload06Icon,
} from "@hugeicons/core-free-icons";
import { cn } from "@/lib/utils";
import { AppIcon } from "@/components/icon";
import { BOARD_ICON } from "@/components/feature-icons";
import { IssueCardFace, IssueCardPullRequestContent, pullRequestChip } from "@/components/issue-card-face";
import { EffortIndicator, PriorityIndicator, StatusIndicator } from "@/components/issue-indicators";
import { NumoFace } from "@/components/numo-face";
import { ObjectivePill } from "@/components/objective-label";
import { ProgressRing } from "@/components/progress-ring";
import { ProjectOrb } from "@/components/project-orb";
import { PROJECT_NAV_TABS } from "@/components/project-nav-model";
import { MentionChip } from "@/components/mention-chip";
import { PROSE } from "@/components/editor/prose";
import { PAGE_TITLE } from "@/components/page-heading";
import { Button } from "@/components/ui/button";
import { Dot } from "@/components/ui/color-dot";
import { UserAvatar } from "@/components/user-avatar";
import { displayName } from "@/lib/display-name";
import { issueIdentifier, type IssueStatus } from "@/lib/issue-constants";
import type { IssuePr } from "@/lib/issue-pr";
import type { IssueCardIssue, IssueCardObjective } from "@/lib/types";
import {
  FIGURE_CATEGORIES,
  FIGURE_MEMBERS,
  FIGURE_PROJECT_KEY,
  FIGURE_PROJECT_ORB,
  figureIssue,
  useFigureMaps,
} from "./figure-world";
import { DatabaseTable } from "./card-figures";

/**
 * The landing hero's picture of minddy: the desktop app open on the Aurora
 * project, rebuilt with the app's own markup, icons and components rather than
 * captured, so it speaks the reader's language, follows their theme and keeps
 * up with the interface. Its three tabs show the board, the wiki (a database
 * and a page, picked in the sidebar's tree) and Home with Numo's word of the
 * day. On the board a card opens the issue's side panel, as it does in the
 * app. Every other control is drawn, not wired, but answers the pointer.
 *
 * The window keeps the app's measurements: a 44 px top bar of tabs, a 320 px
 * sidebar, the content pane inset 12 px on the right and 36 px at the bottom.
 * It answers its own width as the app answers the viewport's (container
 * queries): the columns share the board below 1200 px and take 22 rem above.
 * Under 1024 px, where the app switches to its mobile layout, the window keeps
 * its desktop layout at 1024 px and fades out past the right edge. On a phone
 * it drops the sidebar, keeps full-size columns and is drawn at 3/4 size.
 */

type Labels = {
  /** The project navigation's labels, by `PROJECT_NAV_TABS` key (`Nav`). */
  nav: Record<string, string>;
  newIssue: string;
  pages: string;
  home: string;
  allIssues: string;
  codeReview: string;
  newProject: string;
  /** Home's greeting, split where the member's name goes. */
  greeting: [string, string];
  /** The issue panel's tabs (`Plan`). */
  descriptionTab: string;
  planTab: string;
  resources: string;
  comment: string;
};

const PROJECT_NAME = "Aurora";

type LandingKey =
  | "heroFlow_issueTitle"
  | "heroFlow_issueDescription"
  | "heroFlow_still_onboarding"
  | "heroFlow_still_search"
  | "heroFlow_still_export"
  | "heroFlow_still_emails"
  | "aiFigure_issue1"
  | "aiFigure_issue3"
  | "heroApp_issueCoupons"
  | "heroApp_issueDarkMode"
  | "heroApp_issueReceipts"
  | "heroApp_issueRetry"
  | "heroApp_issueApplePay";

interface Seed {
  number: number;
  title: LandingKey;
  description?: LandingKey;
  priority: IssueCardIssue["priority"];
  effort: NonNullable<IssueCardIssue["effort"]>;
  category: keyof typeof FIGURE_CATEGORIES;
  assignee?: keyof typeof FIGURE_MEMBERS;
  objective?: "checkout" | "launch";
  pr?: IssuePr;
}

/**
 * Four columns, three cards each; the headers count the whole column, as the
 * board does. The board starts at To do so the issues under review, the ones
 * carrying pull requests, stay in view; Done runs past the right edge.
 */
const COLUMNS: { status: IssueStatus; count: number; seeds: Seed[] }[] = [
  {
    status: "todo",
    count: 9,
    seeds: [
      { number: 39, title: "aiFigure_issue3", priority: "high", effort: "s", category: "feature", assignee: "camille", objective: "checkout" },
      { number: 41, title: "heroFlow_still_onboarding", priority: "medium", effort: "l", category: "design", assignee: "alice", objective: "launch" },
      { number: 37, title: "heroApp_issueReceipts", priority: "medium", effort: "m", category: "improvement" },
    ],
  },
  {
    status: "in_progress",
    count: 6,
    seeds: [
      { number: 43, title: "aiFigure_issue1", priority: "high", effort: "l", category: "design", assignee: "camille", objective: "checkout" },
      { number: 38, title: "heroFlow_still_emails", priority: "urgent", effort: "xs", category: "bug", assignee: "tom" },
      { number: 35, title: "heroApp_issueRetry", priority: "medium", effort: "m", category: "technical", assignee: "tom" },
    ],
  },
  {
    status: "in_review",
    count: 4,
    seeds: [
      {
        number: 42,
        title: "heroFlow_issueTitle",
        description: "heroFlow_issueDescription",
        priority: "high",
        effort: "s",
        category: "bug",
        assignee: "tom",
        objective: "checkout",
        pr: { prId: "hero-pr-128", prNumber: 128, state: "open" },
      },
      {
        number: 30,
        title: "heroApp_issueApplePay",
        priority: "high",
        effort: "m",
        category: "feature",
        assignee: "camille",
        objective: "checkout",
        pr: { prId: "hero-pr-124", prNumber: 124, state: "open" },
      },
      {
        number: 33,
        title: "heroFlow_still_search",
        priority: "medium",
        effort: "m",
        category: "feature",
        assignee: "alice",
        pr: { prId: "hero-pr-126", prNumber: 126, state: "draft" },
      },
    ],
  },
  {
    status: "done",
    count: 23,
    seeds: [
      {
        number: 47,
        title: "heroFlow_still_export",
        priority: "medium",
        effort: "s",
        category: "feature",
        assignee: "alice",
        pr: { prId: "hero-pr-121", prNumber: 121, state: "merged" },
      },
      {
        number: 44,
        title: "heroApp_issueDarkMode",
        priority: "low",
        effort: "m",
        category: "design",
        assignee: "camille",
        pr: { prId: "hero-pr-117", prNumber: 117, state: "merged" },
      },
      { number: 51, title: "heroApp_issueCoupons", priority: "low", effort: "m", category: "feature", assignee: "tom" },
    ],
  },
];

interface HeroIssue {
  issue: IssueCardIssue;
  description: string | null;
  pr: IssuePr | null;
}

const PANEL_ID = "hero-app-issue";

/** The view pills of the board's header (board-toolbar.tsx `PILL_CLASS`). */
const PILL = "flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-sm";

/** An icon-only ghost button of the chrome, drawn without its behavior. */
const ICON_SLOT =
  "flex size-8 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-control-hover";

export function HeroApp({ labels }: { labels: Labels }) {
  const t = useTranslations("Landing");
  const tStatus = useTranslations("Status");
  const { memberMap, categoryMap } = useFigureMaps();
  const objectiveMap = useMemo(
    () =>
      new Map<string, IssueCardObjective>([
        ["checkout", { id: "checkout", name: t("pagesFigure_title"), color: "#8b5cf6" }],
        ["launch", { id: "launch", name: t("cardMentions_objective"), color: "#3b82f6" }],
      ]),
    [t],
  );
  const columns = useMemo(
    () =>
      COLUMNS.map((column) => ({
        ...column,
        issues: column.seeds.map(
          (seed): HeroIssue => ({
            issue: figureIssue({
              number: seed.number,
              title: t(seed.title),
              status: column.status,
              priority: seed.priority,
              effort: seed.effort,
              category_ids: [FIGURE_CATEGORIES[seed.category].id],
              assignee_id: seed.assignee ? FIGURE_MEMBERS[seed.assignee].user_id : null,
              objective_id: seed.objective ?? null,
            }),
            description: seed.description ? t(seed.description) : null,
            pr: seed.pr ?? null,
          }),
        ),
      })),
    [t],
  );

  // The issue the panel shows. It stays set while the panel slides out, so
  // the panel keeps its content until it is gone.
  const [shown, setShown] = useState<HeroIssue | null>(null);
  const [open, setOpen] = useState(false);
  const cards = useRef(new Map<number, HTMLButtonElement>());

  const close = () => {
    setOpen(false);
    if (shown) cards.current.get(shown.issue.number)?.focus({ preventScroll: true });
  };

  // Escape closes the panel, as on the board, and hands focus back to its card.
  useEffect(() => {
    if (!open || !shown) return;
    const number = shown.issue.number;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      cards.current.get(number)?.focus({ preventScroll: true });
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, shown]);

  // The tab in front, and the page the pages tab shows.
  const [view, setView] = useState<HeroView>("board");
  const [page, setPage] = useState<HeroPage>("database");
  const show = (next: HeroView) => {
    setOpen(false);
    setView(next);
  };

  return (
    <div role="group" aria-label={t("heroApp_alt")} className="@container/hero">
      {/* The frame shows the window's upper part only: the window keeps the
          height of a desktop screen (900 px), so its bottom band, the
          sidebar's footer and the pane's lower edge stay out of view. The cut
          fades into the page; the right edge fades too while the window is
          wider than the room it has (under 1024 px).
          Narrower than the window without its sidebar (704 px), it drops it, as
          the app does when it is hidden, and the frame is drawn at 3/4 size so
          more of the window fits the screen's height; it still runs past the
          right edge. The frame's own width is the room divided by the scale,
          so once scaled it fills the room exactly and clips the rest; the
          negative margin gives back the height the scale took off. */}
      <div className="h-[34rem] overflow-clip mask-b-from-70% @max-[1024px]:mask-r-from-65% @max-[704px]:mask-r-from-80% @min-[704px]:h-[42rem] @max-[704px]:[--s:0.75] @max-[704px]:w-[calc(100cqw/var(--s))] @max-[704px]:origin-top-left @max-[704px]:scale-(--s) @max-[704px]:mb-[calc(34rem*(var(--s)-1))]">
        <div className="@container relative flex h-[900px] w-full min-w-[1024px] flex-col @max-[704px]/hero:min-w-[704px] overflow-clip rounded-t-xl border border-b-0 border-border bg-sidebar text-sidebar-foreground">
          <TopBar labels={labels} view={view} page={page} onShow={show} />
          <div className="flex min-h-0 flex-1">
            <Sidebar labels={labels} view={view} page={page} onPage={setPage} onShow={show} />
            <div
              id={PANE_ID}
              role="tabpanel"
              aria-labelledby={`${PANE_ID}-${view}`}
              className="mr-3 mb-9 @max-[704px]/hero:ml-3 flex min-w-0 flex-1 flex-col overflow-clip rounded-[25px] border border-border bg-background text-foreground"
            >
              {view === "board" ? (
                <>
                  <ContentHeader />
                  {/* `overflow-clip`, not `hidden`: a clipped box is no scroll
                      container, so focusing a card past the edge cannot slide the
                      board. The column cut by the pane's edge fades out rather than
                      stopping dead. */}
                  <div className="min-h-0 flex-1 overflow-clip pt-3 mask-r-from-[calc(100%-3.5rem)]">
                    <div className="flex gap-3 px-6">
                      {columns.map((column) => (
                        <div
                          key={column.status}
                          role="group"
                          aria-label={tStatus(column.status)}
                          className="flex w-[calc((100%-1.5rem)/3)] shrink-0 flex-col @min-[1200px]:w-[22rem] @max-[704px]/hero:w-[22rem]"
                        >
                          <div aria-hidden className="mb-2 flex items-center gap-2 px-1 select-none">
                            <StatusIndicator status={column.status} className="size-4" />
                            <span className="text-sm font-semibold">{tStatus(column.status)}</span>
                            <span className="relative top-px text-xs text-muted-foreground">{column.count}</span>
                          </div>
                          <div className="flex flex-col gap-2 p-2">
                            {column.issues.map((item) => {
                              const id = issueIdentifier(FIGURE_PROJECT_KEY, item.issue.number);
                              const current = open && shown?.issue.number === item.issue.number;
                              return (
                                <button
                                  key={item.issue.number}
                                  ref={(node) => {
                                    if (node) cards.current.set(item.issue.number, node);
                                    else cards.current.delete(item.issue.number);
                                  }}
                                  type="button"
                                  aria-label={`${id} ${item.issue.title}`}
                                  aria-expanded={current}
                                  aria-controls={PANEL_ID}
                                  onClick={() => {
                                    setShown(item);
                                    setOpen(true);
                                  }}
                                  className="block w-full cursor-pointer rounded-2xl text-left outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                                >
                                  <span className="pointer-events-none block" aria-hidden>
                                    <IssueCardFace
                                      issue={item.issue}
                                      projectKey={FIGURE_PROJECT_KEY}
                                      memberMap={memberMap}
                                      categoryMap={categoryMap}
                                      objectiveMap={objectiveMap}
                                      pr={item.pr}
                                      menuOpen={current}
                                    />
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              ) : view === "pages" ? (
                <PagePane page={page} />
              ) : (
                <HomePane labels={labels} />
              )}
            </div>
          </div>
          {/* Numo's opener, badged into the bottom chrome band (assistant-fab.tsx). */}
          <span
            aria-hidden
            className="absolute right-3 bottom-1 flex h-7 items-center gap-2 rounded-full px-2.5 text-sidebar-foreground/70 transition-colors select-none hover:bg-sidebar-accent/70 hover:text-sidebar-foreground"
          >
            <span className="relative inline-flex size-4 shrink-0">
              <NumoFace className="size-full" />
            </span>
            <span className="text-[0.8125rem] leading-none font-medium">Numo</span>
          </span>
          {/* The panel's scrim, as the app dims everything behind a side panel;
              a click on it closes the panel (Escape does from the keyboard). */}
          <div
            aria-hidden
            data-open={open}
            onClick={close}
            className="absolute inset-0 bg-scrim transition-opacity duration-300 data-[open=false]:pointer-events-none data-[open=false]:opacity-0 motion-reduce:transition-none"
          />
          <div
            id={PANEL_ID}
            role="region"
            aria-label={shown ? issueIdentifier(FIGURE_PROJECT_KEY, shown.issue.number) : undefined}
            inert={!open}
            data-open={open}
            className="absolute top-11 right-3 bottom-9 flex w-[460px] flex-col overflow-hidden rounded-2xl border border-border bg-card text-sm text-foreground shadow-2xl transition-[translate,opacity] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] data-[open=false]:pointer-events-none data-[open=false]:translate-x-6 data-[open=false]:opacity-0 motion-reduce:transition-none"
          >
            {shown ? <IssuePanel item={shown} labels={labels} objectiveMap={objectiveMap} onClose={close} /> : null}
          </div>
        </div>
      </div>
    </div>
  );
}

/** The chrome's quiet buttons on the sidebar surface: drawn, not wired, but they answer the pointer as the app's do. */
const CHROME_HOVER = "transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground";

/** How many items wait in the figure's queues, as the sidebar and the tabs count them. */
const FIGURE_COUNTS = { inbox: 3, home: 16, triage: 4, feedback: 12, codeReview: 3 } as const;

/** The views the tabs switch between, in the order of the tabs. */
const HERO_VIEWS = ["board", "pages", "home"] as const;
type HeroView = (typeof HERO_VIEWS)[number];

/** The two documents of Aurora's wiki: a database and a page. */
const HERO_PAGES = {
  database: { emoji: "👥", title: "heroApp_dbTitle" },
  page: { emoji: "🛒", title: "pagesFigure_title" },
} as const;
type HeroPage = keyof typeof HERO_PAGES;

const PANE_ID = "hero-app-pane";

/** The inbox's red pill (notification-badge.tsx): its count is the only one that asks for attention. */
function NotificationPill({ count }: { count: number }) {
  return (
    <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[0.625rem] leading-none font-semibold tabular-nums text-white">
      {count}
    </span>
  );
}

/**
 * The top bar: the sidebar's toggle, search and inbox, then the app's tabs
 * (app-top-bar.tsx). The tabs are the figure's one control besides the cards:
 * each shows its view, as the app's tabs do.
 */
function TopBar({
  labels,
  view,
  page,
  onShow,
}: {
  labels: Labels;
  view: HeroView;
  page: HeroPage;
  onShow: (view: HeroView) => void;
}) {
  const t = useTranslations("Landing");
  const orb = <ProjectOrb seed={FIGURE_PROJECT_ORB} className="size-4 rounded-[4px]" />;
  const tabs: Record<HeroView, { icon: ReactNode; label: string }> = {
    board: {
      icon: (
        <span className="flex shrink-0 items-center gap-1">
          {orb}
          <AppIcon icon={BOARD_ICON} className="size-3.5 shrink-0" />
        </span>
      ),
      label: `${labels.nav.tickets} - ${PROJECT_NAME}`,
    },
    pages: {
      icon: (
        <span className="flex shrink-0 items-center gap-1">
          {orb}
          <span className="text-[0.8125rem] leading-none">{HERO_PAGES[page].emoji}</span>
        </span>
      ),
      label: t(HERO_PAGES[page].title),
    },
    home: { icon: <HugeiconsIcon icon={Home01Icon} className="size-3.5 shrink-0" />, label: labels.home },
  };
  // Arrows move between the tabs, as in any tab list.
  const onKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault();
    const step = event.key === "ArrowRight" ? 1 : HERO_VIEWS.length - 1;
    const next = HERO_VIEWS[(HERO_VIEWS.indexOf(view) + step) % HERO_VIEWS.length];
    onShow(next);
    document.getElementById(`${PANE_ID}-${next}`)?.focus();
  };
  return (
    <div className="flex h-11 shrink-0 items-center select-none">
      <div aria-hidden className="flex h-11 w-[320px] shrink-0 items-center gap-1 px-[10px] @max-[704px]/hero:w-auto">
        {/* The toggle's icon follows the sidebar, as sidebar-visibility-button.tsx does. */}
        <span className={cn("flex h-9 w-9 items-center rounded-lg pl-[9px] text-sidebar-foreground/65", CHROME_HOVER)}>
          <AppIcon icon={PanelLeftOpenIcon} className="size-4 shrink-0 @max-[704px]/hero:hidden" />
          <AppIcon icon={PanelLeftCloseIcon} className="hidden size-4 shrink-0 @max-[704px]/hero:block" />
        </span>
        {/* On a phone the search gives its room to the tabs, so all three stay in the frame. */}
        <span className={cn("ml-auto flex size-9 items-center justify-center rounded-lg text-sidebar-foreground/65 @max-[704px]/hero:hidden", CHROME_HOVER)}>
          <HugeiconsIcon icon={Search01Icon} className="size-4" />
        </span>
        <span className={cn("flex size-9 items-center justify-center rounded-lg text-sidebar-foreground/65", CHROME_HOVER)}>
          <span className="relative flex size-4 shrink-0">
            <HugeiconsIcon icon={InboxIcon} className="size-4" />
            <span className="absolute -top-1.5 -right-2 flex items-center justify-center rounded-full bg-sidebar">
              <NotificationPill count={FIGURE_COUNTS.inbox} />
            </span>
          </span>
        </span>
      </div>
      <div className="flex min-w-0 flex-1 items-center gap-1 overflow-hidden pr-2">
        <div role="tablist" onKeyDown={onKeyDown} className="flex min-w-0 items-center gap-1 overflow-hidden py-1">
          {HERO_VIEWS.map((key) => (
            <button
              key={key}
              id={`${PANE_ID}-${key}`}
              type="button"
              role="tab"
              aria-selected={view === key}
              aria-controls={PANE_ID}
              tabIndex={view === key ? 0 : -1}
              onClick={() => onShow(key)}
              className={cn(
                // lib/app-tab-style.ts, app-tab-item.tsx
                "flex h-[34px] w-[200px] shrink-0 cursor-pointer items-center gap-2 rounded-md pr-7 pl-2.5 text-left text-sm outline-none @max-[704px]/hero:w-[104px] @max-[704px]/hero:pr-2 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
                view === key
                  ? "bg-[var(--app-tab-active-background)] text-sidebar-foreground"
                  : "bg-[var(--app-tab-background)] text-muted-foreground hover:brightness-95 dark:hover:brightness-110",
              )}
            >
              {tabs[key].icon}
              <span className="truncate">{tabs[key].label}</span>
            </button>
          ))}
        </div>
        <span
          aria-hidden
          className={cn("flex size-7 shrink-0 items-center justify-center rounded-md text-sidebar-foreground/65", CHROME_HOVER)}
        >
          <HugeiconsIcon icon={Add01Icon} className="size-4" />
        </span>
      </div>
    </div>
  );
}

/** A sidebar counter (nav-badge.tsx): plain and muted, unlike the inbox's pill. */
function NavCount({ count }: { count: number }) {
  return <span className="text-xs tabular-nums text-muted-foreground">{count}</span>;
}

/** The queues of the figure's project that carry a counter in the sidebar. */
const NAV_COUNTS: Partial<Record<string, number>> = {
  triage: FIGURE_COUNTS.triage,
  feedback: FIGURE_COUNTS.feedback,
};

/** A navigation row of the sidebar (app-sidebar.tsx `SidebarRow`). */
const NAV_ROW = "flex h-9 items-center gap-3 rounded-lg pr-3 pl-[9px] text-sm font-medium transition-colors";
const NAV_ROW_IDLE = "text-sidebar-foreground/70 hover:bg-sidebar-accent/60 hover:text-sidebar-foreground";
const NAV_ROW_ACTIVE = "bg-sidebar-accent text-sidebar-accent-foreground";
/** A sidebar row that leads to another tab: a real button, with the keyboard's focus ring. */
const NAV_LINK =
  "cursor-pointer text-left outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring";

/** The other projects of the figure's account, under Aurora in Home's sidebar. */
const OTHER_PROJECTS = [
  { name: "Lumen", orb: "lumen-figure" },
  { name: "Beacon", orb: "beacon-figure" },
] as const;

/**
 * The sidebar of the view in front, as the desktop app shows it
 * (app-sidebar.tsx): the project's navigation on the board, the wiki's tree on
 * the pages, the account's places and projects at home. The rows that lead to
 * another of the figure's views take there, as the tabs do: Pages and the way
 * back home from the project, the way back to the project from the wiki, and
 * Aurora from Home.
 */
function Sidebar({
  labels,
  view,
  page,
  onPage,
  onShow,
}: {
  labels: Labels;
  view: HeroView;
  page: HeroPage;
  onPage: (page: HeroPage) => void;
  onShow: (view: HeroView) => void;
}) {
  const t = useTranslations("Landing");
  const tPages = useTranslations("Pages");
  const me = FIGURE_MEMBERS.camille;
  const projectSwitch = (
    <span
      aria-hidden
      className={cn(
        "flex h-9 min-w-0 flex-1 items-center gap-2 rounded-lg px-2.5 text-sm font-medium text-sidebar-foreground/70",
        CHROME_HOVER,
      )}
    >
      <ProjectOrb seed={FIGURE_PROJECT_ORB} className="size-[18px] rounded-[5px]" />
      <span className="min-w-0 flex-1 truncate">{PROJECT_NAME}</span>
      <HugeiconsIcon icon={ArrowDown01Icon} className="size-3.5 text-sidebar-foreground/45" />
    </span>
  );
  const newIssue = (
    <span className={cn(NAV_ROW, "flex-1", NAV_ROW_IDLE)}>
      <HugeiconsIcon icon={Add01Icon} className="size-[18px]" />
      {labels.newIssue}
    </span>
  );
  return (
    <div className="flex w-[320px] shrink-0 flex-col select-none @max-[704px]/hero:hidden">
      <div aria-hidden className="flex h-[50px] shrink-0 items-center gap-1 border-b border-border px-2.5">
        {view === "pages" ? (
          // The wiki's filter (pages-shell.tsx), its count spelled by the catalog.
          <>
            <span className="flex h-9 min-w-0 flex-1 items-center gap-2 pl-[9px] text-sm text-muted-foreground">
              <HugeiconsIcon icon={Search01Icon} className="size-4 shrink-0" />
              <span className="truncate">{tPages("filterPlaceholder", { count: 2 })}</span>
            </span>
            <span className={cn("flex size-8 items-center justify-center rounded-full text-muted-foreground", CHROME_HOVER)}>
              <HugeiconsIcon icon={ListChevronsDownUpIcon} className="size-4" />
            </span>
            <span className={cn("flex size-8 items-center justify-center rounded-full text-muted-foreground", CHROME_HOVER)}>
              <HugeiconsIcon icon={Add01Icon} className="size-4" />
            </span>
          </>
        ) : (
          newIssue
        )}
      </div>
      <div className="flex min-h-0 flex-1 flex-col px-2.5 pt-[7px]">
        {view === "board" ? (
          <div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label={labels.home}
                onClick={() => onShow("home")}
                className={cn(
                  "flex h-9 min-w-12 items-center justify-center gap-0.5 rounded-lg px-2 text-sidebar-foreground/70",
                  CHROME_HOVER,
                  NAV_LINK,
                )}
              >
                <HugeiconsIcon icon={ArrowLeft01Icon} className="size-3.5" />
                <HugeiconsIcon icon={Home01Icon} className="size-[18px]" />
                <span aria-hidden className="ml-1">
                  <NavCount count={FIGURE_COUNTS.home} />
                </span>
              </button>
              {projectSwitch}
            </div>
            <ul className="mt-4 flex flex-col gap-1">
              {PROJECT_NAV_TABS.map((tab, index) => {
                const count = NAV_COUNTS[tab.key];
                const inner = (
                  <>
                    <AppIcon icon={tab.icon} className="size-[18px] shrink-0" />
                    <span className="truncate">{labels.nav[tab.key]}</span>
                    {index > 0 ? (
                      <span className="ml-auto flex items-center gap-2">
                        {count ? <NavCount count={count} /> : null}
                        <HugeiconsIcon icon={ArrowRight01Icon} className="size-3.5 text-sidebar-foreground/40" />
                      </span>
                    ) : null}
                  </>
                );
                return tab.key === "pages" ? (
                  <li key={tab.key}>
                    <button type="button" onClick={() => onShow("pages")} className={cn(NAV_ROW, NAV_ROW_IDLE, NAV_LINK, "w-full")}>
                      {inner}
                    </button>
                  </li>
                ) : (
                  <li key={tab.key} aria-hidden className={cn(NAV_ROW, index === 0 ? NAV_ROW_ACTIVE : NAV_ROW_IDLE)}>
                    {inner}
                  </li>
                );
              })}
            </ul>
          </div>
        ) : view === "pages" ? (
          <>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => onShow("board")}
                className={cn("flex h-9 shrink-0 items-center gap-2 rounded-lg pr-3 pl-[9px] text-sm font-medium", CHROME_HOVER, NAV_LINK)}
              >
                <HugeiconsIcon icon={ArrowLeft01Icon} className="size-[18px]" />
                {labels.pages}
              </button>
              {projectSwitch}
            </div>
            {/* The wiki's tree (page-tree.tsx): a click opens the page, as the
                tree does, and the pages tab follows it. */}
            <ul className="mt-2 flex flex-col gap-0.5">
              {(Object.keys(HERO_PAGES) as HeroPage[]).map((key) => (
                <li key={key}>
                  <button
                    type="button"
                    aria-pressed={page === key}
                    onClick={() => onPage(key)}
                    className={cn(
                      "flex w-full cursor-pointer items-center gap-1.5 rounded-md py-1.5 pr-1 pl-5 text-left text-sm transition-colors outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
                      page === key ? "bg-sidebar-accent font-medium" : "hover:bg-sidebar-accent/60",
                    )}
                  >
                    <span aria-hidden className="flex size-4 shrink-0 items-center justify-center leading-none">
                      {HERO_PAGES[key].emoji}
                    </span>
                    <span className="truncate">{t(HERO_PAGES[key].title)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <div className="flex flex-col gap-1">
            <span aria-hidden className={cn(NAV_ROW, NAV_ROW_IDLE)}>
              <HugeiconsIcon icon={GitPullRequestIcon} className="size-[18px] shrink-0" />
              <span className="truncate">{labels.codeReview}</span>
              <span className="ml-auto flex items-center gap-2">
                <NavCount count={FIGURE_COUNTS.codeReview} />
                <HugeiconsIcon icon={ArrowRight01Icon} className="size-3.5 text-sidebar-foreground/40" />
              </span>
            </span>
            <span aria-hidden className={cn(NAV_ROW, NAV_ROW_IDLE)}>
              <AppIcon icon={BOARD_ICON} className="size-[18px] shrink-0" />
              <span className="truncate">{labels.allIssues}</span>
            </span>
            <span aria-hidden className={cn(NAV_ROW, NAV_ROW_ACTIVE)}>
              <HugeiconsIcon icon={Home01Icon} className="size-[18px] shrink-0" />
              <span className="truncate">{labels.home}</span>
            </span>
            <span aria-hidden className="h-3" />
            {OTHER_PROJECTS.map((project) => (
              <span key={project.name} aria-hidden className={cn(NAV_ROW, NAV_ROW_IDLE)}>
                <ProjectOrb seed={project.orb} className="size-[18px] shrink-0 rounded-[5px]" />
                <span className="truncate">{project.name}</span>
                <HugeiconsIcon icon={ArrowRight01Icon} className="ml-auto size-3.5 text-sidebar-foreground/40" />
              </span>
            ))}
            <button type="button" onClick={() => onShow("board")} className={cn(NAV_ROW, NAV_ROW_IDLE, NAV_LINK, "w-full")}>
              <ProjectOrb seed={FIGURE_PROJECT_ORB} className="size-[18px] shrink-0 rounded-[5px]" />
              <span className="truncate">{PROJECT_NAME}</span>
              <span className="ml-auto flex items-center gap-2">
                <NavCount count={FIGURE_COUNTS.home} />
                <HugeiconsIcon icon={ArrowRight01Icon} className="size-3.5 text-sidebar-foreground/40" />
              </span>
            </button>
            <span aria-hidden className={cn(NAV_ROW, NAV_ROW_IDLE)}>
              <HugeiconsIcon icon={Add01Icon} className="size-[18px] shrink-0" />
              <span className="truncate">{labels.newProject}</span>
            </span>
          </div>
        )}
      </div>
      <div aria-hidden className="flex shrink-0 items-center gap-0.5 px-2.5 pt-2 pb-2.5">
        <span className={cn("flex h-10 min-w-9 flex-1 items-center gap-3 rounded-lg pr-3 pl-[7px]", CHROME_HOVER)}>
          <UserAvatar seed={me.avatar_seed} className="size-[22px]" alt="" />
          <span className="truncate text-sm font-medium">{displayName(me)}</span>
        </span>
        <span
          className={cn(
            "flex h-10 items-center rounded-lg px-2.5 text-[0.8rem] font-medium tabular-nums text-muted-foreground",
            CHROME_HOVER,
          )}
        >
          100%
        </span>
        <span
          className={cn(
            "flex h-10 min-w-10 items-center justify-center rounded-lg px-[11px] text-muted-foreground",
            CHROME_HOVER,
          )}
        >
          <HugeiconsIcon icon={HelpCircleIcon} className="size-[18px]" />
        </span>
      </div>
    </div>
  );
}

/** The content column of a page and of Home: centered, as wide as the app sets it.
    On a phone it keeps to the part of the window the frame shows. */
const COLUMN =
  "mx-auto w-full max-w-[900px] px-10 @max-[704px]/hero:mx-0 @max-[704px]/hero:max-w-[23rem] @max-[704px]/hero:px-5";

/**
 * A wiki page in the pane (page-view.tsx): its saved state, comments, sharing
 * and actions above, then its icon, title and body. The database is a page
 * whose body is its table (DatabaseTable, shared with the landing's figure).
 */
function PagePane({ page }: { page: HeroPage }) {
  const t = useTranslations("Landing");
  const doc = HERO_PAGES[page];
  return (
    <>
      <div aria-hidden className="flex h-[50px] shrink-0 items-center justify-end gap-1.5 pr-[9px] select-none">
        <span className={cn(ICON_SLOT, "text-muted-foreground")}>
          <HugeiconsIcon icon={CheckIcon} className="size-3.5" />
        </span>
        <span className={ICON_SLOT}>
          <HugeiconsIcon icon={Message01Icon} className="size-3.5" />
        </span>
        <span className={ICON_SLOT}>
          <HugeiconsIcon icon={Upload06Icon} className="size-4" />
        </span>
        <span className={ICON_SLOT}>
          <HugeiconsIcon icon={MoreHorizontalIcon} className="size-4" />
        </span>
      </div>
      <div className="min-h-0 flex-1 overflow-clip pt-10">
        <div className={COLUMN}>
          <div aria-hidden className="mb-3 text-[2.5rem] leading-none">
            {doc.emoji}
          </div>
          <h3 className="font-display text-4xl leading-tight font-semibold tracking-tight">{t(doc.title)}</h3>
          {page === "database" ? (
            <div className="mt-8 text-[0.84375rem] mask-r-from-[calc(100%-3.5rem)]">
              <DatabaseTable />
            </div>
          ) : (
            <div className={cn(PROSE.page, "mt-6")}>
              <h2>{t("pagesFigure_goal")}</h2>
              <ul>
                <li>{t("pagesFigure_line1")}</li>
                <li>{t("pagesFigure_line2")}</li>
                <li>{t("pagesFigure_line3")}</li>
              </ul>
              <h2>{t("pagesFigure_tasks")}</h2>
              <p>
                <MentionChip type="issue" id="hero-42" label={`AUR-42 ${t("heroFlow_issueTitle")}`} status="in_review" />{" "}
                <MentionChip type="issue" id="hero-43" label={`AUR-43 ${t("aiFigure_issue1")}`} status="in_progress" />
              </p>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

/**
 * Home (app/(app)/home/page.tsx): the greeting, then Numo's word of the day,
 * the summary it writes of what changed and what waits for the member, with
 * its mentions as pills. The suggestions and the composer at the foot of the
 * window are left out.
 */
function HomePane({ labels }: { labels: Labels }) {
  const t = useTranslations("Landing");
  const tom = FIGURE_MEMBERS.tom;
  return (
    <>
      <div aria-hidden className="h-[50px] shrink-0" />
      <div className="min-h-0 flex-1 overflow-clip pt-9">
        <div className={cn(COLUMN, "flex flex-col gap-4")}>
          <h3 className={PAGE_TITLE}>
            {labels.greeting[0]}
            {displayName(FIGURE_MEMBERS.camille)}
            {labels.greeting[1]}
          </h3>
          <p className="text-[0.9375rem] leading-7">
            {t.rich("heroApp_brief", {
              member: () => (
                <MentionChip type="member" id={tom.user_id} label={displayName(tom)} avatarSeed={tom.avatar_seed} />
              ),
              pr: () => <MentionChip type="pull_request" id="hero-pr-128" label="#128" prState="open" />,
              issue: () => (
                <MentionChip type="issue" id="hero-42" label={`AUR-42 ${t("heroFlow_issueTitle")}`} status="in_review" />
              ),
              objective: () => (
                <MentionChip type="objective" id="checkout" label={t("pagesFigure_title")} color="#8b5cf6" />
              ),
            })}
          </p>
        </div>
      </div>
    </>
  );
}

/** The board's header: its views, the cycle, then filters, sharing and more (board-toolbar.tsx). */
function ContentHeader() {
  const tBoard = useTranslations("Board");
  return (
    <div aria-hidden className="flex h-[50px] shrink-0 items-center gap-2 pr-[9px] pl-[11px] select-none">
      <div className="flex min-w-0 flex-1 items-center gap-1">
        <span className={cn(PILL, "bg-foreground text-background")}>{tBoard("defaultViewName")}</span>
        <span className={cn(PILL, "text-muted-foreground transition-colors hover:bg-muted")}>
          <UserAvatar seed={FIGURE_MEMBERS.camille.avatar_seed} className="size-3 rounded-full" alt="" />
          {tBoard("myView")}
        </span>
        <span className={cn(PILL, "text-muted-foreground transition-colors hover:bg-muted")}>
          <ProgressRing percent={40} colorClass="text-emerald-500" className="size-3" />
          {tBoard("cycleTab")}
          <HugeiconsIcon icon={ArrowUpRight01Icon} className="size-3 shrink-0" />
        </span>
        <span className={ICON_SLOT}>
          <HugeiconsIcon icon={Add01Icon} className="size-4" />
        </span>
      </div>
      <div className="ml-auto flex shrink-0 items-center gap-1.5">
        <span className={ICON_SLOT}>
          <HugeiconsIcon icon={FilterIcon} className="size-4" />
        </span>
        <span className={ICON_SLOT}>
          <HugeiconsIcon icon={Upload06Icon} className="size-4" />
        </span>
        <span className={ICON_SLOT}>
          <HugeiconsIcon icon={MoreHorizontalIcon} className="size-4" />
        </span>
      </div>
    </div>
  );
}

/** One property of the panel (issue-property-fields.tsx `PropertyRow`), its value drawn as the row picker shows it. */
function PropertyRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-h-9 items-center justify-between gap-3">
      <span className="shrink-0 text-sm text-foreground">{label}</span>
      <span className="flex min-w-0 flex-1 items-center justify-end">
        <span className="-mr-1.5 flex max-w-full items-center gap-1.5 rounded-md px-1.5 py-1 text-sm whitespace-nowrap transition-colors hover:bg-muted">
          {children}
        </span>
      </span>
    </div>
  );
}

/** The issue's side panel (issue-side-panel.tsx): its header, title, tabs, properties and comment box. */
function IssuePanel({
  item,
  labels,
  objectiveMap,
  onClose,
}: {
  item: HeroIssue;
  labels: Labels;
  objectiveMap: Map<string, IssueCardObjective>;
  onClose: () => void;
}) {
  const tField = useTranslations("Field");
  const tIssue = useTranslations("IssueUI");
  const tAgent = useTranslations("Agent");
  const tRelations = useTranslations("Relations");
  const tCommon = useTranslations("Common");
  const { memberMap, categoryMap } = useFigureMaps();
  const { issue, description, pr } = item;
  const assignee = issue.assignee_id ? memberMap.get(issue.assignee_id) : undefined;
  const category = categoryMap.get((issue.category_ids[0] ?? "") as keyof typeof FIGURE_CATEGORIES);
  const objective = issue.objective_id ? objectiveMap.get(issue.objective_id) : undefined;
  const muted = (text: string) => <span className="text-muted-foreground">{text}</span>;

  return (
    <>
      <div className="flex shrink-0 items-center justify-between gap-4 px-6 pt-5 pb-3">
        <div className="flex min-w-0 items-center gap-1">
          <span className="flex shrink-0 items-center gap-1.5 text-lg font-semibold tracking-tight whitespace-nowrap">
            {issueIdentifier(FIGURE_PROJECT_KEY, issue.number)}
          </span>
          {pr ? (
            <span
              className={cn(
                "flex items-center gap-1 rounded-md px-1 py-0.5 text-[0.6875rem] font-medium",
                pullRequestChip(pr.state, tAgent).tone,
              )}
            >
              <IssueCardPullRequestContent state={pr.state} number={pr.prNumber} />
            </span>
          ) : null}
          <span aria-hidden className={cn(ICON_SLOT, "text-muted-foreground hover:text-foreground")}>
            <HugeiconsIcon icon={Mic01Icon} className="size-4" />
          </span>
        </div>
        <div className="-mr-1.5 flex items-center gap-0.5">
          <span aria-hidden className={ICON_SLOT}>
            <HugeiconsIcon icon={MoreHorizontalIcon} className="size-4" />
          </span>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={tCommon("close")}
            onClick={onClose}
            className="rounded-full bg-transparent text-muted-foreground hover:text-foreground"
          >
            <HugeiconsIcon icon={Cancel01Icon} />
          </Button>
        </div>
      </div>
      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-hidden px-6 pb-5">
        <h3 className="text-2xl leading-tight font-semibold">{issue.title}</h3>
        <div className="flex flex-col gap-3">
          <div aria-hidden className="flex h-9 -translate-x-3 items-center gap-1 select-none">
            <span className="relative inline-flex h-full items-center px-3 text-sm font-medium text-foreground after:absolute after:inset-x-2 after:bottom-0 after:h-0.5 after:rounded-full after:bg-foreground">
              {labels.descriptionTab}
            </span>
            <span className="inline-flex h-full items-center px-3 text-sm font-medium text-foreground/60 transition-colors hover:text-foreground">
              {labels.planTab}
            </span>
          </div>
          <div className="mt-4 flex flex-col gap-6">
            <p className={cn("leading-relaxed", !description && "text-muted-foreground")}>
              {description ?? tIssue("descriptionPlaceholder")}
            </p>
            <div className="flex flex-col">
              <PropertyRow label={tField("status")}>
                <StatusIndicator status={issue.status} />
              </PropertyRow>
              <PropertyRow label={tField("priority")}>
                <PriorityIndicator priority={issue.priority} />
              </PropertyRow>
              <PropertyRow label={tField("effort")}>
                {issue.effort ? <EffortIndicator effort={issue.effort} className="text-foreground" /> : muted(tField("effortNone"))}
              </PropertyRow>
              <PropertyRow label={tField("assignee")}>
                {assignee ? (
                  <>
                    <UserAvatar seed={assignee.avatar_seed} className="size-5" alt="" />
                    <span className="truncate">{displayName(assignee)}</span>
                  </>
                ) : (
                  muted(tField("unassigned"))
                )}
              </PropertyRow>
              <PropertyRow label={tField("categories")}>
                {category ? (
                  <>
                    <Dot color={category.color} />
                    <span className="truncate">{category.name}</span>
                  </>
                ) : (
                  muted(tIssue("noneFem"))
                )}
              </PropertyRow>
              <PropertyRow label={tField("objectiveLinked")}>
                {objective ? <ObjectivePill objective={objective} /> : muted(tCommon("none"))}
              </PropertyRow>
              <PropertyRow label={tField("dueDate")}>{muted(tIssue("noneFem"))}</PropertyRow>
              <PropertyRow label={tRelations("relations")}>
                <HugeiconsIcon icon={Link02Icon} className="size-4 text-muted-foreground" />
              </PropertyRow>
              <PropertyRow label={labels.resources}>
                <HugeiconsIcon icon={Add01Icon} className="size-4" />
              </PropertyRow>
            </div>
          </div>
        </div>
      </div>
      <div aria-hidden className="shrink-0 px-6 pt-3 pb-5 select-none">
        <div className="flex items-center rounded-full bg-control">
          <span className="flex-1 pt-[9px] pb-[7px] pl-4 text-sm text-muted-foreground">{labels.comment}</span>
          <span className="flex items-center gap-1.5 py-2.5 pr-2.5 pl-1 text-muted-foreground [&>span:hover]:text-foreground">
            <span className={ICON_SLOT}>
              <HugeiconsIcon icon={AttachmentIcon} className="size-4" />
            </span>
            <span className={ICON_SLOT}>
              <HugeiconsIcon icon={Mic01Icon} className="size-4" />
            </span>
          </span>
        </div>
      </div>
    </>
  );
}
