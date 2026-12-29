/**
 * The gesture that opens and closes the phone's sidebar
 * (components/mobile-sidebar-reveal.tsx): the page follows the finger to the
 * right and uncovers the sidebar on the left.
 */

/** Movement before a touch is read as a drag rather than a tap. */
const DRAG_SLOP = 8;
/** How much the sideways travel must exceed the vertical one. */
const DOMINANCE = 1.25;
/** Sideways speed, in px/ms, that decides whatever the distance. */
const FLICK_VELOCITY = 0.4;
/** A swipe that starts this close to the page's left edge always opens. */
export const SIDEBAR_EDGE_ZONE = 24;

export type SidebarGestureIntent = "pending" | "horizontal" | "vertical";

export function sidebarGestureIntent(dx: number, dy: number): SidebarGestureIntent {
  if (Math.max(Math.abs(dx), Math.abs(dy)) < DRAG_SLOP) return "pending";
  return Math.abs(dx) > Math.abs(dy) * DOMINANCE ? "horizontal" : "vertical";
}

/** Share of the way a slow drag has to cover, either way, to finish by itself. */
const SETTLE_RATIO = 0.35;

/** Whether the released page settles aside: by its speed when flicked, else by how far it went from where it was. */
export function sidebarSettlesOpen({ offset, width, velocity, from }: { offset: number; width: number; velocity: number; from: "open" | "closed" }): boolean {
  if (Math.abs(velocity) > FLICK_VELOCITY) return velocity > 0;
  return offset >= width * (from === "closed" ? SETTLE_RATIO : 1 - SETTLE_RATIO);
}

const EDITABLE = 'textarea, select, input:not([type="checkbox"], [type="radio"], [type="button"], [type="submit"]), [contenteditable]:not([contenteditable="false"])';
/** Controls whose own gesture is sideways, or that take every gesture. */
const OWN_GESTURE = 'input[type="range"], [role="slider"], [aria-roledescription="carousel"], [data-swipe-ignore]';

function scrollsTowards(element: Element, direction: "left" | "right"): boolean {
  if (element.scrollWidth <= element.clientWidth + 1) return false;
  const { overflowX } = getComputedStyle(element);
  if (overflowX !== "auto" && overflowX !== "scroll") return false;
  return direction === "right"
    ? element.scrollLeft > 1
    : element.scrollLeft < element.scrollWidth - element.clientWidth - 1;
}

/**
 * Whether a sideways drag that starts on `target` belongs to something inside
 * `area` rather than to the sidebar. A horizontal scroller (the board, a wide
 * table) keeps it only while it can still scroll that way: at its start, the
 * same swipe to the right opens the sidebar.
 */
export function sidebarGestureIsReserved(target: Element, area: Element, direction: "left" | "right"): boolean {
  if (target.closest(OWN_GESTURE)) return true;
  // A field being typed in moves its caret and selects; at rest it is only
  // text on the page, and a page of the wiki is one large field.
  const field = target.closest(EDITABLE);
  if (field && field.contains(document.activeElement)) return true;
  const selection = document.getSelection();
  if (selection && !selection.isCollapsed) return true;
  for (let node: Element | null = target; node && node !== area; node = node.parentElement) {
    if (scrollsTowards(node, direction)) return true;
    // Drag handles and charts say so in CSS: they handle the finger themselves.
    const { touchAction } = getComputedStyle(node);
    if (touchAction === "none" || touchAction === "pan-y") return true;
  }
  return false;
}
