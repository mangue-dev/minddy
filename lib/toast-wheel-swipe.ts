/** How far down the fingers move before the toast leaves, as in Sonner's own drag. */
const SWIPE_THRESHOLD = 45;
/** A trackpad sends no end of gesture: it is over after this long without a move. */
const GESTURE_END_MS = 140;

/** How far down the fingers moved: a wheel event reports the content's move, reversed by natural scrolling. */
function downwardMove(event: WheelEvent): number {
  // Only Safari says so; elsewhere, natural scrolling is the trackpad's default.
  const natural = (event as WheelEvent & { webkitDirectionInvertedFromDevice?: boolean }).webkitDirectionInvertedFromDevice;
  return natural === false ? event.deltaY : -event.deltaY;
}

/**
 * Lets two fingers push a toast down off the screen on a trackpad, as a drag
 * does with the pointer: Sonner only hears pointer events. The toast follows
 * the gesture, leaves past the threshold through its own close button, and
 * comes back otherwise. It leaves the pointer on its way down, so the gesture
 * stays with the toast it began on, wherever its next moves land. Returns what
 * stops listening.
 */
export function listenForToastWheelSwipe(pane: HTMLElement): () => void {
  let swiped: { toast: HTMLElement; x: string; amount: number; closed: boolean } | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const end = () => {
    if (swiped && !swiped.closed) {
      const { toast, x, amount } = swiped;
      toast.style.translate = "";
      if (amount > 0 && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        toast.animate?.([{ translate: `${x} ${amount}px` }, { translate: `${x} 0` }], { duration: 150, easing: "ease-out" });
      }
    }
    swiped = null;
    pane.ownerDocument.removeEventListener("wheel", onMove);
  };

  const onStart = (event: WheelEvent) => {
    // Pinching to zoom arrives as a wheel with Control; a mouse wheel moves by lines.
    if (swiped || event.ctrlKey || event.deltaMode !== 0) return;
    const toast = (event.target as Element | null)?.closest?.<HTMLElement>("[data-sonner-toast]");
    if (!toast) return;
    if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
    // The style sheet centres the toast with the same property: its part stays.
    const x = /^-?[\d.]+(?:%|px)/.exec(getComputedStyle(toast).translate)?.[0] ?? "0";
    swiped = { toast, x, amount: 0, closed: false };
    // This event reaches the document next, then every one until the end.
    pane.ownerDocument.addEventListener("wheel", onMove, { passive: false });
  };

  const onMove = (event: WheelEvent) => {
    if (!swiped) return;
    // The page behind does not scroll with the toast.
    event.preventDefault();
    clearTimeout(timer);
    timer = setTimeout(end, GESTURE_END_MS);
    // The inertia of a gesture that already closed a toast spares the next.
    if (swiped.closed) return;
    const { toast, x } = swiped;
    swiped.amount = Math.max(0, swiped.amount + downwardMove(event));
    toast.style.translate = `${x} ${swiped.amount}px`;
    if (swiped.amount < SWIPE_THRESHOLD) return;
    const close = toast.querySelector<HTMLButtonElement>("[data-close-button]");
    if (!close || toast.dataset.dismissible === "false") return;
    swiped.closed = true;
    close.click();
  };

  pane.addEventListener("wheel", onStart, { passive: false });
  return () => {
    clearTimeout(timer);
    end();
    pane.removeEventListener("wheel", onStart);
  };
}
