import { isVisibleOverlay } from "./visible-overlays";

/**
 * A double-click counts as one click where the click opens or folds something
 * (MIN-1297). Its second press lands on what the first one has just put on
 * screen, usually the overlay's scrim, or on the same button again, and undid
 * the gesture before anyone saw its effect.
 *
 * The press before is what tells: a second one, soon and in the same place.
 * Nothing is blocked globally, because a double-click has a meaning of its own
 * elsewhere (renaming a column, opening a resource, zooming, selecting a
 * word): each surface asks through `ignoreRepeatedPress` or `oncePerPress`.
 */
const REPEATED_PRESS_MS = 500;
/** How far a second press may land. A finger is less precise than a pointer. */
const REPEATED_PRESS_PX = { fine: 8, touch: 24 };

/** The press a double-click is measured from, and whether the latest repeats it. */
let firstPress: { x: number; y: number; at: number } | null = null;
let latestPressRepeats = false;

function recordPress(event: PointerEvent) {
  latestPressRepeats = false;
  if (event.button !== 0) return;
  const press = { x: event.clientX, y: event.clientY, at: performance.now() };
  const reach = event.pointerType === "touch" ? REPEATED_PRESS_PX.touch : REPEATED_PRESS_PX.fine;
  if (firstPress && press.at - firstPress.at <= REPEATED_PRESS_MS &&
      Math.hypot(press.x - firstPress.x, press.y - firstPress.y) <= reach) {
    // Measured from the first press, not this one: clicking on and on at a
    // steady pace still acts every half second.
    latestPressRepeats = true;
    return;
  }
  firstPress = press;
}

// Registered as the module loads, so it runs before any listener that asks.
if (typeof window !== "undefined") window.addEventListener("pointerdown", recordPress, true);

/**
 * Whether the event belongs to the second press of a double-click. A click
 * from the keyboard, a screen reader or `click()` has no press (`detail` 0)
 * and always counts.
 */
export function isRepeatedPress(event: Event): boolean {
  if (event.type === "click" && (event as MouseEvent).detail === 0) return false;
  return latestPressRepeats;
}

/** A click handler that acts once for a double-click: what toggles, folds or opens. */
export function oncePerPress<E extends { nativeEvent: Event }>(handler: (event: E) => void): (event: E) => void {
  return (event) => {
    if (!isRepeatedPress(event.nativeEvent)) handler(event);
  };
}

/** The `onClick` of a Radix trigger that toggles: prevented, Radix leaves the state alone. */
export function toggleOncePerPress<E extends { nativeEvent: Event; preventDefault: () => void }>(
  handler: ((event: E) => void) | undefined,
): (event: E) => void {
  return (event) => {
    handler?.(event);
    if (isRepeatedPress(event.nativeEvent)) event.preventDefault();
  };
}

/**
 * The `onPointerDownOutside` of an overlay: the second press of the
 * double-click that opened it does not close it.
 */
export function ignoreRepeatedPress<E extends { detail: { originalEvent: Event }; preventDefault: () => void }>(
  handler: ((event: E) => void) | undefined,
): (event: E) => void {
  return (event) => {
    handler?.(event);
    if (isRepeatedPress(event.detail.originalEvent)) event.preventDefault();
  };
}

// Radix portals popper content (dropdown / select / popover) OUTSIDE a Dialog or
// SidePanel's DOM. So the pointer-down that opens or dismisses a nested popper
// can read as "outside" to the overlay and close it too — closing the dropdown
// AND the whole modal/panel at once. The primitives only guard this in their drawer
// (mobile) branch; on desktop the Radix layer stacking still lets it slip
// through, so we guard `onInteractOutside` at the call sites.

const POPPER_CONTENT =
  '[data-radix-popper-content-wrapper],[data-slot="dropdown-menu-content"],[data-slot="select-content"],[data-slot="popover-content"],[role="menu"],[role="listbox"],[data-selection-toolbar],[data-mobile-editor-toolbar]';

const OPEN_POPPER =
  '[data-slot="dropdown-menu-content"][data-state="open"],[data-slot="select-content"][data-state="open"],[data-slot="popover-content"][data-state="open"],[role="menu"][data-state="open"],[role="listbox"][data-state="open"]';

// The modal overlays of components/ui. Each locks pointer events outside itself
// while open, so whatever was open before it can no longer be clicked.
const OPEN_MODAL_OVERLAY = [
  '[data-slot="dialog-content"][data-state="open"]',
  '[data-slot="side-panel-content"][data-state="open"]',
  '[data-slot="sheet-content"][data-state="open"]',
  '[data-slot="alert-dialog-content"][data-state="open"]',
].join(",");

function visibleMatches(selector: string): Element[] {
  return Array.from(document.querySelectorAll(selector)).filter(isVisibleOverlay);
}

/**
 * Radix portals each layer at the end of `body` when it opens, so a popper that
 * comes after an overlay in the document (or inside it) was opened from it and
 * stacks above it. One that comes before was already open underneath (MIN-770).
 */
function isAbove(popper: Element, overlay: Element): boolean {
  return !!(overlay.compareDocumentPosition(popper) & Node.DOCUMENT_POSITION_FOLLOWING);
}

/**
 * Presses (their `pointerdown`) that started outside an open popover which the
 * topmost overlay owns: `listenOutsideClick` closes that popover on the
 * following `click`. Radix passes the same `pointerdown` to the overlay's
 * `onInteractOutside`, but it may do so after the popover has already closed:
 * it defers the dismissal of an untrusted click to a microtask. The overlay
 * then checks the press, not what is still open when Radix calls it.
 */
const pressesDismissingPopper = new WeakSet<Event>();

/** Open poppers the topmost open overlay owns. Outside any overlay: all of them. */
function hasOpenPopperAboveTopOverlay(): boolean {
  const poppers = visibleMatches(OPEN_POPPER);
  const overlay = visibleMatches(OPEN_MODAL_OVERLAY).at(-1);
  return overlay ? poppers.some((popper) => isAbove(popper, overlay)) : poppers.length > 0;
}

/**
 * Guard for a Dialog/SidePanel `onInteractOutside`: keep the overlay open when
 * the outside interaction is really meant for a popper (dropdown / select /
 * popover) that lives inside it — either the interaction landed on the popper,
 * or one of its poppers is currently open (so this click is dismissing IT, not
 * the overlay). A later click, with no popper open, closes the overlay as usual.
 *
 * A popper left open UNDER the overlay doesn't count: it sits behind the
 * overlay's pointer lock and cannot be dismissed by this click, so honoring it
 * would keep both open for good.
 */
export function keepOverlayOpenForPopper(event: {
  detail: { originalEvent: Event };
  preventDefault: () => void;
}) {
  const target = event.detail.originalEvent.target;
  const onPopper = target instanceof Element && !!target.closest(POPPER_CONTENT);
  if (onPopper || hasOpenPopperAboveTopOverlay() || pressesDismissingPopper.has(event.detail.originalEvent)) {
    event.preventDefault();
  }
}

/**
 * Last step of a modal overlay's open-autofocus. Dialogs, side panels and
 * sheets may keep focus where it was (they suppress Radix's autofocus so a
 * tooltip doesn't pop on their first button). When a shortcut or a popper's
 * own item opens one while a popper is open on the page, focus stays in that
 * popper: Radix never sees the focus leave it, so it stays open under the
 * overlay, beyond the reach of clicks (MIN-770). Moving focus to the overlay
 * itself lets the popper dismiss itself, as a pointer would have.
 */
export function releasePoppersBelow(event: Event) {
  if (!event.defaultPrevented) return; // Radix focuses the overlay itself.
  const overlay = event.currentTarget;
  if (!(overlay instanceof HTMLElement) || overlay.contains(document.activeElement)) return;
  if (!visibleMatches(OPEN_POPPER).some((popper) => !isAbove(popper, overlay))) return;
  overlay.focus({ preventScroll: true });
}

// Where a click on another layer does not close a popover: a layer opened
// above it (a nested picker, a dialog it opened) or a toast.
const LAYER = [
  POPPER_CONTENT,
  '[data-slot="dialog-content"]',
  '[data-slot="side-panel-content"]',
  '[data-slot="sheet-content"]',
  '[data-slot="alert-dialog-content"]',
  "[data-sonner-toaster]",
].join(",");

/** Is the element, or one of its ancestors, the trigger of the given id? */
function controls(element: Element, id: string): boolean {
  for (let node = element.closest("[aria-controls]"); node; node = node.parentElement?.closest("[aria-controls]") ?? null) {
    if (node.getAttribute("aria-controls") === id) return true;
  }
  return false;
}

/**
 * A popover closes on a click outside it, always (MIN-770).
 *
 * Radix defers a popover's outside-pointer dismissal to the `click` that
 * follows the `pointerdown`, and ignores focus moving out meanwhile. When that
 * click opens something on its way — a board card opening its side panel on
 * mouseup — the deferred dismissal is lost, and the popover stayed open over
 * the panel. A pointerdown stopped inside the popover (pickers stop it so a
 * card under them does not start a drag) also left Radix believing the next
 * outside press came from inside. This listener sees every press first, in
 * the capture phase, and asks `onOutside` to close the popover unless the
 * press starts or ends in it, on its own trigger, or in a layer stacked above
 * it, or dismisses a list the popover opened and that is still open.
 *
 * Where the press starts matters on its own: a click is dispatched on the
 * nearest common ancestor of its pointerdown and pointerup targets. A select
 * opened inside the popover covers its trigger before the button is released,
 * so that click lands on `body` and read as outside, although the whole press
 * stayed in the popover and the list it opened.
 */
export function listenOutsideClick(content: HTMLElement, onOutside: (event: MouseEvent) => void): () => void {
  const within = (target: EventTarget | null): boolean => {
    if (!(target instanceof Element) || !target.isConnected || content.contains(target)) return true;
    if (content.id && controls(target, content.id)) return true;
    const layer = target.closest(LAYER);
    // A dialog holding the popover precedes it: a click elsewhere in it closes it.
    return !!layer && isAbove(layer, content);
  };
  // Only a press that STARTED outside while the popover was open: the click
  // ending the press that opened it (a surface opening on pointerdown) is not
  // one, nor a press begun in the popover or in a layer above it.
  let pressedOutside = false;
  /**
   * A select, menu or picker opened from the popover and still open: a press
   * outside dismisses that list first, as it would in a dialog, and leaves the
   * popover for the next one (MIN-990). Without this, choosing nothing in a
   * sort or filter select closed the whole settings popover with it.
   */
  const hasOpenLayerAbove = (): boolean =>
    visibleMatches(OPEN_POPPER).some((popper) =>
      popper !== content && !popper.contains(content) && isAbove(popper, content));
  const onPointerDown = (event: Event) => {
    pressedOutside = !isRepeatedPress(event) && !within(event.target) && !hasOpenLayerAbove();
    const overlay = visibleMatches(OPEN_MODAL_OVERLAY).at(-1);
    if (pressedOutside && overlay && isAbove(content, overlay)) pressesDismissingPopper.add(event);
  };
  const onClick = (event: MouseEvent) => {
    if (!pressedOutside) return;
    pressedOutside = false;
    if (within(event.target)) return;
    onOutside(event);
  };
  window.addEventListener("pointerdown", onPointerDown, true);
  window.addEventListener("click", onClick, true);
  return () => {
    window.removeEventListener("pointerdown", onPointerDown, true);
    window.removeEventListener("click", onClick, true);
  };
}
