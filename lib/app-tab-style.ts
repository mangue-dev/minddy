/**
 * The look of a tab of the application's top bar, shared with the tabs of a
 * collaboration board and their order in the Sharing settings, so the three
 * cannot drift apart. The colors come from `--app-tab-background` and
 * `--app-tab-active-background` (app/globals.css).
 */
export const APP_TAB_SHAPE = "flex h-[34px] shrink-0 items-center rounded-md text-sm";

/** Spacing between a tab's icon and its label. */
export const APP_TAB_CONTENT_GAP = "gap-2";

export function appTabTone(active: boolean): string {
  return active
    ? "bg-[var(--app-tab-active-background)] text-sidebar-foreground"
    : "bg-[var(--app-tab-background)] text-muted-foreground hover:brightness-95 dark:hover:brightness-110";
}
