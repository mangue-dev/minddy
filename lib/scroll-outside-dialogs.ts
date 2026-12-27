/**
 * Ref callback that lets an element rendered on the body scroll while a modal
 * dialog is open. A Radix dialog locks scrolling outside its content
 * (react-remove-scroll, listening on the document): every wheel turn and swipe
 * on such an element was cancelled. Stopping the event on the element keeps it
 * from that lock.
 */
export function scrollableOutsideDialogs(node: HTMLElement | null) {
  if (!node) return;
  const keep = (event: Event) => event.stopPropagation();
  node.addEventListener("wheel", keep, { passive: true });
  node.addEventListener("touchmove", keep, { passive: true });
  return () => {
    node.removeEventListener("wheel", keep);
    node.removeEventListener("touchmove", keep);
  };
}
