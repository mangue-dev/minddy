/**
 * A horizontal swipe across an area, to move between views laid side by side
 * (the two tabs of the mobile navigation sheet).
 *
 * The gesture is read on release, never followed: the views switch the way
 * their segmented control switches them. A swipe counts when it is clearly
 * sideways (the horizontal travel dominates the vertical one, so a list
 * scrolled with a slanted thumb stays a scroll) and either long enough or
 * flicked. A touch that starts in something with its own sideways gesture (a
 * row that scrolls horizontally, an editor, a slider, a text selection) is
 * left to it.
 */

/** Travel past which a slow sideways drag counts as a swipe. */
export const SWIPE_DISTANCE = 56;
/** Sideways speed, in px/ms, that counts whatever the distance. */
export const SWIPE_VELOCITY = 0.35;
/** A flick still has to travel this far, so a tremor does not count. */
export const SWIPE_MIN_FLICK = 24;
/** How much the horizontal travel must exceed the vertical one. */
export const SWIPE_DOMINANCE = 1.5;

export type SwipeDirection = "left" | "right";

/**
 * Which way a gesture swiped, or `null` when it was not a swipe. `dx` and
 * `dy` are the finger's travel, `duration` the time it took in ms. `left`
 * means the finger moved toward the left edge.
 */
export function swipeDirection({ dx, dy, duration }: { dx: number; dy: number; duration: number }): SwipeDirection | null {
  const distance = Math.abs(dx);
  if (distance < SWIPE_MIN_FLICK || distance < Math.abs(dy) * SWIPE_DOMINANCE) return null;
  const velocity = distance / Math.max(duration, 1);
  if (distance < SWIPE_DISTANCE && velocity < SWIPE_VELOCITY) return null;
  return dx < 0 ? "left" : "right";
}

/** Elements that keep their own sideways gestures. */
const OWN_GESTURE_SELECTOR = [
  "[contenteditable]:not([contenteditable='false'])",
  "input",
  "textarea",
  "[role='slider']",
  "[data-swipe-ignore]",
].join(",");

function scrollsSideways(element: Element) {
  if (element.scrollWidth <= element.clientWidth + 1) return false;
  const { overflowX } = getComputedStyle(element);
  return overflowX === "auto" || overflowX === "scroll";
}

/** Whether a touch on `target` belongs to something inside `area` with its own gesture. */
function ownedGesture(target: EventTarget | null, area: HTMLElement) {
  if (!(target instanceof Element)) return false;
  if (target.closest(OWN_GESTURE_SELECTOR)) return true;
  for (let node: Element | null = target; node && node !== area; node = node.parentElement) {
    if (scrollsSideways(node)) return true;
  }
  return false;
}

/** Calls `onSwipe` when a horizontal swipe crosses `area`. Returns the unbinding. */
export function bindHorizontalSwipe(area: HTMLElement, onSwipe: (direction: SwipeDirection) => void) {
  let start: { x: number; y: number; time: number } | null = null;
  const onStart = (event: TouchEvent) => {
    start = event.touches.length === 1 && !ownedGesture(event.target, area)
      ? { x: event.touches[0].clientX, y: event.touches[0].clientY, time: event.timeStamp }
      : null;
  };
  const onEnd = (event: TouchEvent) => {
    const from = start;
    start = null;
    const touch = event.changedTouches[0];
    if (!from || !touch) return;
    // A finger that selected text was not swiping.
    if (!(area.ownerDocument.getSelection()?.isCollapsed ?? true)) return;
    const direction = swipeDirection({ dx: touch.clientX - from.x, dy: touch.clientY - from.y, duration: event.timeStamp - from.time });
    if (direction) onSwipe(direction);
  };
  const onCancel = () => { start = null; };
  area.addEventListener("touchstart", onStart, { passive: true });
  area.addEventListener("touchend", onEnd, { passive: true });
  area.addEventListener("touchcancel", onCancel, { passive: true });
  return () => {
    area.removeEventListener("touchstart", onStart);
    area.removeEventListener("touchend", onEnd);
    area.removeEventListener("touchcancel", onCancel);
  };
}
