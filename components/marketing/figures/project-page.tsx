import type { CSSProperties, ReactNode } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import {
  Add01Icon,
  ArrowDown01Icon,
  ArrowUpDownIcon,
  Comment01Icon,
  File02Icon,
  FilterIcon,
  ListChevronsDownUpIcon,
  MoreHorizontalIcon,
  Search01Icon,
  Settings02Icon,
  Share03Icon,
  Tick02Icon,
} from "@hugeicons/core-free-icons";
import { PROPERTY_ICONS } from "@/components/pages/database-property-icons";
import { cn } from "@/lib/utils";
import { AppWindow, BarButton, BoardTabIcon, Orb, PaneSidebar, Portrait, SidebarFilter, SidebarTitle } from "./app-window";
import { PEOPLE, PROJECT_NAME, type Person } from "./figure-data";
import { IssueRef } from "./issue-ref";

/** The bar above a page: what holds it, then its actions. */
function PageBar({ children }: { children?: ReactNode }) {
  return (
    <p className="flex h-[50px] shrink-0 items-center gap-1.5 pr-[9px] pl-3.5 text-xs text-foreground/80">
      {children}
      <span className="ml-auto flex gap-1.5 max-lg:hidden">
        {[Tick02Icon, Comment01Icon, Share03Icon, MoreHorizontalIcon].map((icon, index) => (
          <BarButton key={index}><HugeiconsIcon icon={icon} className="size-4" /></BarButton>
        ))}
      </span>
    </p>
  );
}

function PageTitle({ emoji, children }: { emoji: string; children: ReactNode }) {
  return (
    <>
      <p className="text-[32px] leading-none lg:text-[40px]">{emoji}</p>
      <p className="mt-3.5 text-[28px] leading-tight font-semibold tracking-[-0.02em] lg:text-4xl">{children}</p>
    </>
  );
}

/** A task of a page or of an issue's plan (`task-checkbox.tsx`). */
export function Todo({ done, working, children }: { done?: boolean; working?: boolean; children: ReactNode }) {
  return (
    <li className="flex items-center gap-2.5">
      <span
        className={cn(
          "ml-1 flex size-4 shrink-0 items-center justify-center rounded-[4px] border",
          done ? "border-primary bg-primary text-primary-foreground" : working ? "border-primary" : "border-input bg-control",
        )}
      >
        {done && <HugeiconsIcon icon={Tick02Icon} className="size-3" />}
        {working && <span className="size-2 rounded-[2px] bg-primary" />}
      </span>
      <span className={cn(done && "text-muted-foreground line-through")}>{children}</span>
    </li>
  );
}

/** One page of the tree (`components/pages/`), its subpages one step in. */
function TreePage({ emoji, open, level = 0, selected, children }: { emoji: string; open?: boolean; level?: number; selected?: boolean; children: ReactNode }) {
  return (
    <p style={{ paddingLeft: level * 16 }} className={cn("flex h-8 items-center rounded-lg pr-3 font-medium", selected && "bg-sidebar-accent")}>
      <span className="flex size-5 shrink-0 items-center justify-center text-muted-foreground">
        {open && <HugeiconsIcon icon={ArrowDown01Icon} className="size-3" />}
      </span>
      <span className="w-5 shrink-0 text-base leading-none">{emoji}</span>
      <span className="ml-1 truncate">{children}</span>
    </p>
  );
}

const HEADING = "text-xl font-semibold tracking-[-0.01em] lg:text-2xl";

/** The payment page while a teammate writes in it. */
function PaymentPage({ className }: { className?: string }) {
  const t = useTranslations("LandingPage");
  const tWiki = useTranslations("Landing");
  return (
    <div className={cn("flex min-w-0 flex-col bg-background text-foreground", className)}>
      <PageBar>📘 {tWiki("cardWiki_handbook")}</PageBar>
      <div className="flex flex-col px-5 pt-4 text-base leading-normal lg:pr-14 lg:pl-20 lg:pt-10">
        <PageTitle emoji="💳">{t("fig_objective")}</PageTitle>
        <p className="mt-5 lg:mt-7">{t("fig_pageIntro")}</p>
        <p className={cn(HEADING, "mt-5 lg:mt-7")}>{t("fig_pageBefore")}</p>
        <ul className="mt-2 flex flex-col gap-1">
          <Todo done>{t("fig_pageTodo1")}</Todo>
          <Todo done>{t("fig_pageTodo2")}</Todo>
          <Todo>{t("fig_pageTodo3")}</Todo>
        </ul>
        <p className="mt-3">{t.rich("fig_pageLeft", { issue: () => <IssueRef number={43} status="in_progress" /> })}</p>
        <p className={cn(HEADING, "mt-6 lg:mt-7")}>{t("fig_pageAfter")}</p>
        <ul className="mt-2.5 flex list-disc flex-col gap-2 pl-5">
          <li>
            {t("fig_pageAfter1")}
            <span className="page-collab-caret" style={{ "--collab-color": "#0e9f6e" } as CSSProperties}>
              <span className="page-collab-caret-label">{PEOPLE.alice.name}</span>
            </span>
          </li>
          <li>{t("fig_pageAfter2")}</li>
          <li>{t("fig_pageAfter3")}</li>
        </ul>
      </div>
    </div>
  );
}

/** The project's wiki: its tree of pages, and one of them being written. */
export function WikiFigure({ className }: { className?: string }) {
  const t = useTranslations("LandingPage");
  const tWiki = useTranslations("Landing");
  const tPages = useTranslations("Pages");
  const tNav = useTranslations("Nav");
  return (
    <>
      <AppWindow
        rail="home"
        tabs={[
          { label: `${tNav("tickets")} - ${PROJECT_NAME}`, icon: <BoardTabIcon /> },
          { label: t("fig_objective"), icon: <span className="flex items-center gap-1"><Orb />💳</span>, active: true },
        ]}
        className={cn("mt-16 h-[760px] w-[1010px] max-lg:hidden", className)}
      >
        <PaneSidebar>
          <SidebarFilter label={tPages("filterPlaceholder", { count: 7 })}>
            <span className="flex shrink-0 gap-1">
              <BarButton><HugeiconsIcon icon={ListChevronsDownUpIcon} className="size-4" /></BarButton>
              <BarButton><HugeiconsIcon icon={Add01Icon} className="size-4" /></BarButton>
            </span>
          </SidebarFilter>
          <SidebarTitle project={PROJECT_NAME}>{tPages("title")}</SidebarTitle>
          <div className="flex flex-col gap-0.5 px-2.5 pt-2">
            <TreePage emoji="📘" open>{tWiki("cardWiki_handbook")}</TreePage>
            <TreePage emoji="💳" level={1} selected>{t("fig_objective")}</TreePage>
            <TreePage emoji="🎙️" level={1}>{t("fig_dbTitle")}</TreePage>
            <TreePage emoji="🎨" level={1}>{tWiki("cardWiki_design")}</TreePage>
            <TreePage emoji="🛟" level={1}>{tWiki("cardWiki_support")}</TreePage>
            <TreePage emoji="🗒️">{tWiki("cardWiki_meetings")}</TreePage>
            <TreePage emoji="📊">{tWiki("cardWiki_metrics")}</TreePage>
          </div>
        </PaneSidebar>
        <PaymentPage className="flex-1" />
      </AppWindow>
      <PaymentPage className="mt-8 ml-5 h-full rounded-tl-[20px] lg:hidden" />
    </>
  );
}

const OPTIONS = {
  toAnalyze: { label: "fig_dbToAnalyze", color: "#f59e0b" },
  analyzed: { label: "fig_dbAnalyzed", color: "#16a34a" },
  planned: { label: "fig_dbPlanned", color: "#3b82f6" },
  checkout: { label: "fig_dbCheckout", color: "#8b5cf6" },
  mobile: { label: "fig_dbMobile", color: "#06b6d4" },
  pricing: { label: "fig_dbPricing", color: "#ec4899" },
  team: { label: "fig_dbTeam", color: "#64748b" },
} as const;

type Option = keyof typeof OPTIONS;

const ROWS: { name: string; status: Option; themes: Option[]; day: string; owner: Person; page?: "fig_objective" | "fig_dbPricingGrid" | "fig_dbMobileApp" }[] = [
  { name: "Studio Marée", status: "toAnalyze", themes: ["checkout", "mobile"], day: "2026-12-18", owner: "camille", page: "fig_objective" },
  { name: "Atelier Nord", status: "analyzed", themes: ["pricing"], day: "2026-12-16", owner: "noah", page: "fig_dbPricingGrid" },
  { name: "Coop des Halles", status: "planned", themes: ["team"], day: "2027-01-07", owner: "alice" },
  { name: "Librairie Solstice", status: "analyzed", themes: ["checkout", "pricing"], day: "2026-12-11", owner: "camille", page: "fig_objective" },
  { name: "Maison Verdier", status: "toAnalyze", themes: ["mobile"], day: "2026-12-09", owner: "tom", page: "fig_dbMobileApp" },
  { name: "Garage Lemoine", status: "analyzed", themes: ["team"], day: "2026-12-04", owner: "noah" },
];

/** A value of a list column, in the badge of `components/pages/database-select-cell.tsx`. */
function Badge({ option, single }: { option: Option; single?: boolean }) {
  const t = useTranslations("LandingPage");
  const { label, color } = OPTIONS[option];
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center px-2 py-0.5 text-xs font-medium text-[color:color-mix(in_oklab,var(--option-color)_75%,black)] dark:text-[color:color-mix(in_oklab,var(--option-color)_80%,white)]",
        single ? "rounded-full" : "rounded",
      )}
      style={{ "--option-color": color, backgroundColor: `color-mix(in srgb, ${color} 18%, transparent)` } as CSSProperties}
    >
      {t(label)}
    </span>
  );
}

const CELL = "flex h-[41px] min-w-0 items-center gap-1.5 border-b border-border px-2";
const LATER = "border-l";
/** Phones show the first two columns; the rest needs a wide window. */
const COLUMNS = "grid grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] lg:grid-cols-[minmax(0,310fr)_minmax(118px,130fr)_minmax(0,190fr)_minmax(0,130fr)_minmax(0,150fr)_minmax(0,198fr)]";

/** Customer interviews kept as a database page (`components/pages/page-database-view.tsx`). */
export function DatabasePage({ className }: { className?: string }) {
  const t = useTranslations("LandingPage");
  const tWiki = useTranslations("Landing");
  const tDatabase = useTranslations("PageDatabase");
  const tField = useTranslations("Field");
  const view = "flex items-center rounded-full px-3 py-1";
  const header = (label: string, icon?: IconSvgElement, wide?: boolean) => (
    <span className={cn(CELL, "text-muted-foreground", wide && "max-lg:hidden")}>
      {icon && <HugeiconsIcon icon={icon} className="size-3.5 shrink-0" />}
      <span className="truncate">{label}</span>
    </span>
  );
  return (
    <div className={cn("flex flex-col bg-background text-foreground", className)}>
      <PageBar>📘 {tWiki("cardWiki_handbook")}</PageBar>
      <div className="flex flex-col px-5 pt-2 text-sm lg:px-14 lg:pt-5">
        <PageTitle emoji="🎙️">{t("fig_dbTitle")}</PageTitle>
        <div className="mt-5 mb-2 flex h-8 items-center gap-0.5 whitespace-nowrap text-muted-foreground">
          <span className={cn(view, "bg-foreground text-background")}>{tDatabase("defaultView")}</span>
          <span className={view}>{t("fig_dbToAnalyze")}</span>
          <span className={view}>{t("fig_dbThisMonth")}</span>
          <BarButton className="max-lg:hidden"><HugeiconsIcon icon={Add01Icon} className="size-4" /></BarButton>
          <span className="ml-auto flex items-center max-lg:hidden">
            {[FilterIcon, ArrowUpDownIcon, Search01Icon, Settings02Icon].map((icon, index) => (
              <BarButton key={index}><HugeiconsIcon icon={icon} className="size-4" /></BarButton>
            ))}
            <span className="ml-2 flex h-8 items-center rounded-full bg-primary px-2.5 text-[0.8rem] font-medium text-primary-foreground">{tDatabase("new")}</span>
          </span>
        </div>
        <div className={COLUMNS}>
          {header(tDatabase("name"))}
          {header(tField("status"), PROPERTY_ICONS.select)}
          {header(t("fig_dbThemes"), PROPERTY_ICONS.multi_select, true)}
          {header(tDatabase("date"), PROPERTY_ICONS.date, true)}
          {header(t("fig_dbOwner"), PROPERTY_ICONS.people, true)}
          {header(tDatabase("pages"), PROPERTY_ICONS.pages, true)}
        </div>
        {ROWS.map((row) => <DatabaseRow key={row.name} {...row} />)}
        <p className="flex h-10 items-center gap-2 px-2 text-muted-foreground">
          <HugeiconsIcon icon={Add01Icon} className="size-4" />
          {tDatabase("newEntry")}
        </p>
      </div>
    </div>
  );
}

function DatabaseRow({ name, status, themes, day, owner, page }: (typeof ROWS)[number]) {
  const t = useTranslations("LandingPage");
  const format = useFormatter();
  const cell = cn(CELL, LATER);
  const wide = cn(cell, "max-lg:hidden");
  return (
    <div className={COLUMNS}>
      <span className={cn(CELL, "gap-2")}>
        <HugeiconsIcon icon={File02Icon} className="size-4 shrink-0 text-muted-foreground" />
        <span className="truncate">{name}</span>
      </span>
      <span className={cell}><Badge option={status} single /></span>
      <span className={cn(wide, "gap-1 overflow-hidden")}>{themes.map((theme) => <Badge key={theme} option={theme} />)}</span>
      <span className={wide}>{format.dateTime(new Date(`${day}T12:00:00Z`), { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })}</span>
      <span className={wide}><Portrait who={owner} className="size-5" />{PEOPLE[owner].name}</span>
      <span className={wide}>
        {page && (
          <>
            <HugeiconsIcon icon={File02Icon} className="size-3.5 shrink-0 text-muted-foreground" />
            <span className="truncate">{t(page)}</span>
          </>
        )}
      </span>
    </div>
  );
}
