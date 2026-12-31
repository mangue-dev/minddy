import { cn } from "@/lib/utils";

/**
 * Shared geometry of Numo's floating panel on desktop: a compact column on the
 * right of the content pane, or the whole pane once expanded. Both modes take
 * the pane's full height, so toggling only changes the width: the
 * `.assistant-panel-morph` transition in globals.css interpolates it.
 * Reused by Numo chat (AssistantPanel) AND the conversational modal of
 * the code agent (AgentChatModal, MIN-46) to guarantee an identical shell.
 */

export type PanelDisplayMode = "compact" | "expanded";

// Compact: a column on the right of the app content pane, the height of the
// pane (MIN-1199), as the floating side panels are (an issue, a page peek):
// below the 44px tab strip, 12px from the right edge and 36px from the bottom
// (see the `.app-shell` pane rules in globals.css). Every corner takes the
// pane's own `--app-pane-radius`, so the right-hand curves coincide with the
// pane's and the radius stays the same when the panel expands. The width is a
// token (app/globals.css): the side chats' panel, over the same conversations,
// takes it too.
const COMPACT_DESKTOP =
  "app-desktop:!inset-auto app-desktop:!top-auto app-desktop:!left-auto app-desktop:!right-3 app-desktop:!bottom-9 " +
  "app-desktop:!w-(--assistant-panel-width) app-desktop:!max-w-none " +
  "app-desktop:!h-[calc(100dvh-80px)] " +
  "app-desktop:rounded-(--app-pane-radius) app-desktop:border app-desktop:border-l";

// Expanded: the whole content pane — a pane-mirror modal (`dialog-pane-mirror`,
// see globals.css): the exact box, radius and border of the app content pane.
// It keeps the compact panel's right/bottom anchors and height, so the morph
// only widens it toward the rail.
const EXPANDED_DESKTOP =
  "dialog-pane-mirror assistant-panel-expanded";

/** Classes of the panel's SheetContent, depending on the display mode. */
export function panelSheetClassName(displayMode: PanelDisplayMode): string {
  return cn(
    "p-0 gap-0",
    // No focus halo on the shell: the Radix FocusScope rests on the
    // focus on the content of the Sheet as soon as it escapes (e.g. the input emptied after
    // sending), which triggered the browser's default white outline
    // around the entire panel. Same bias as DialogContent (components/ui/dialog.tsx).
    "outline-none",
    // Compact ⇄ extended fluid morph — see globals.css `.assistant-panel-morph`.
    "assistant-panel-morph",
    displayMode === "expanded" ? EXPANDED_DESKTOP : COMPACT_DESKTOP,
    // Opening and closing are the Sheet's own right-side slide and fade, the
    // timing of the issue panel (components/ui/side-panel.tsx): no zoom.
    "app-desktop:shadow-[0_20px_50px_-15px_rgba(0,0,0,0.35),0_4px_12px_-4px_rgba(0,0,0,0.12)]",
    // Mobile has one fixed bottom-sheet size, independent of desktop display mode.
    "mobile-assistant-sheet",

  );
}

/**
 * Overlay classes: transparent in compact (widget), a light tint in extended.
 * The Numo shell stays out of the modal scrim the dialogs share (MIN-931): it
 * sits beside the work rather than in front of it, so it keeps its own faint
 * tint instead of `bg-scrim`.
 */
export function panelOverlayClassName(displayMode: PanelDisplayMode): string {
  return cn(
    "transition-[background-color,backdrop-filter] !duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]",
    displayMode === "compact"
      ? "!bg-transparent supports-backdrop-filter:!backdrop-blur-none"
      : "!bg-black/10",
  );
}
