/** Shared geometry and hover treatment for compact primary-sidebar controls. */
export const SIDEBAR_COMPACT_CONTROL_CLASS =
  "relative flex h-10 min-w-10 shrink-0 items-center justify-center rounded-lg px-[11px] text-muted-foreground transition-colors hover:!bg-sidebar-accent hover:text-foreground";

/**
 * Actions of the sidebar's command band (filter, create), with a 16 px icon.
 * On the desktop layout they are 32 px circles 9 px from the band's top and
 * right, like the content header's pills: concentric with the pane's 25 px
 * corner (16 + 9), so the gap between the two curves stays even.
 */
export const SIDEBAR_HEADER_ACTION_CLASS =
  "relative flex size-9 min-w-9 shrink-0 items-center justify-center rounded-lg px-0 text-sidebar-foreground/65 transition-colors hover:!bg-sidebar-accent hover:text-sidebar-foreground app-desktop:size-8 app-desktop:min-w-8";

/** Shared height and hover treatment for primary-sidebar navigation actions. */
export const SIDEBAR_ROW_ACTION_CLASS =
  "h-9 rounded-lg hover:!bg-sidebar-accent hover:text-sidebar-foreground";

/** Hover delay shared by primary-sidebar tooltips. */
export const SIDEBAR_TOOLTIP_DELAY_MS = 600;

/**
 * A selected row, at every level of the sidebar (navigation, project menu,
 * collections, page tree): one color, so the selection reads the same
 * wherever it sits. `sidebar-row-active` lets the desktop window material
 * restyle every level at once (app/globals.css).
 */
export const SIDEBAR_ROW_SELECTED_CLASS =
  "sidebar-row-active bg-sidebar-accent text-sidebar-accent-foreground";

/** The matching hover and keyboard focus of an unselected row. */
export const SIDEBAR_ROW_HOVER_CLASS =
  "hover:bg-sidebar-accent/60 focus-visible:bg-sidebar-accent/60";

/**
 * The hover of a row that holds several controls (a page with its chevron
 * and actions): the whole line hovers while the pointer or the focus is
 * anywhere in it. Such a row carries `data-sidebar-row`, which the desktop
 * window material styles as one surface (app/globals.css).
 */
export const SIDEBAR_COMPOSITE_ROW_HOVER_CLASS =
  "hover:bg-sidebar-accent/60 focus-within:bg-sidebar-accent/60";

/**
 * A control of the primary rail (MIN-1207): a 36 px square holding an 18 px
 * glyph, centered between the rail's 10 px gutters. The selected one adds
 * `SIDEBAR_ROW_SELECTED_CLASS`.
 */
export const RAIL_BUTTON_CLASS =
  "relative flex size-9 shrink-0 items-center justify-center rounded-lg text-sidebar-foreground/65 outline-none transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground focus-visible:bg-sidebar-accent focus-visible:text-sidebar-foreground focus-visible:ring-2 focus-visible:ring-ring";

/** Where a row's icon, and the text of a row without one, starts. */
export const SIDEBAR_ROW_INDENT_CLASS = "pl-[9px]";

/**
 * The quiet label above a group of rows, the same in every sidebar: the
 * projects, the review queues, the agents' conversations. The caller aligns it
 * with its rows (SIDEBAR_ROW_INDENT_CLASS in the navigation).
 */
export const SIDEBAR_SECTION_LABEL_CLASS =
  "truncate pr-3 pb-1 text-xs font-medium text-muted-foreground";
