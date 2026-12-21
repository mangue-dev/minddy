/**
 * The look of the application's tabs.
 *
 * The top bar's tabs sit on the content pane, as a browser's tabs sit on its
 * page (MIN-1226): the active one wears the pane's surface and outline and
 * opens into it, the others never take a fill. The tabs are
 * `APP_TOP_BAR_TAB_SHAPE` with `appTopBarTabTone`; the active tab's shape is
 * one outline drawn behind them (components/app-tab-active-shape.tsx).
 *
 * The tabs of a collaboration board and their order in the Sharing settings
 * float in a header, with no pane under them: they keep the pill
 * (`APP_TAB_SHAPE` with `appTabTone`), whose colors come from
 * `--app-tab-background` and `--app-tab-active-background` (app/globals.css).
 */
export const APP_TAB_SHAPE = "flex h-[34px] shrink-0 items-center rounded-md text-sm";

/** Spacing between a tab's icon and its label. */
export const APP_TAB_CONTENT_GAP = "gap-2";

export function appTabTone(active: boolean): string {
  return active
    ? "bg-[var(--app-tab-active-background)] text-sidebar-foreground"
    : "bg-[var(--app-tab-background)] text-muted-foreground hover:brightness-95 dark:hover:brightness-110";
}

/**
 * A top-bar tab: no fill and no edge of its own. The active tab's shape on
 * the pane is drawn behind the tabs (components/app-tab-active-shape.tsx).
 * It stands on the bar's bottom edge, where it opens into the pane, and its
 * icon and label sit on the bar's midline, in line with the sidebar toggle
 * and the buttons after the tabs: 4px above the tab, the 36px of content,
 * then 4px that run into the pane.
 */
export const APP_TOP_BAR_TAB_SHAPE = "flex h-10 shrink-0 items-center pb-1 text-sm";

export function appTopBarTabTone(active: boolean): string {
  return active
    ? "text-sidebar-foreground"
    : "text-muted-foreground transition-colors hover:text-sidebar-foreground";
}
