"use client";

import { useEffect, useLayoutEffect, useState, type RefObject } from "react";

const MAX_ZOOM = 8;
/** What a double click zooms to; another one shows the whole image again. */
const DOUBLE_CLICK_ZOOM = 2.5;
const SMOOTH = "transform 200ms cubic-bezier(0.22, 1, 0.36, 1)";

/** Safari's own trackpad pinch, which it does not report as a wheel. */
type SafariGestureEvent = UIEvent & { scale: number; clientX: number; clientY: number };

/**
 * Zoom and pan of the image in the full-screen reader (MIN-1263), through
 * d3-zoom like the issue graph: the wheel and a pinch zoom on the pointer, a
 * drag moves the enlarged image. `frame` takes the gestures and keeps the size
 * of the whole image; only the `<img>` inside it moves, past the frame's
 * edges. d3 loads when a reader opens: this module ships with every Markdown
 * text.
 *
 * `returning` is the flight back to the thumbnail, which carries the frame:
 * the image goes back to its size on the way.
 */
export function useImageZoom(frame: RefObject<HTMLElement | null>, src: string, returning: boolean): boolean {
  const [zoomed, setZoomed] = useState(false);

  useEffect(() => {
    const element = frame.current;
    const image = element?.querySelector("img");
    if (!element || !image) return;
    let cleanup: (() => void) | undefined;
    let cancelled = false;
    void Promise.all([import("d3-selection"), import("d3-zoom")]).then(([{ select }, { zoom, zoomIdentity, zoomTransform }]) => {
      if (cancelled) return;
      let smooth = false;
      const behavior = zoom<HTMLElement, unknown>()
        .scaleExtent([1, MAX_ZOOM])
        .on("zoom", (event: { transform: { k: number; x: number; y: number } }) => {
          const { k, x, y } = event.transform;
          image.style.transition = smooth ? SMOOTH : "";
          image.style.transformOrigin = "0 0";
          image.style.transform = k === 1 ? "" : `translate(${x}px, ${y}px) scale(${k})`;
          setZoomed(k > 1);
        });
      // The image always covers its frame, whatever size it has by then.
      const constrain = behavior.constrain();
      behavior.constrain((transform, extent) => constrain(transform, extent, extent));
      const selection = select<HTMLElement, unknown>(element);
      selection.call(behavior);
      // Another image of the list starts whole.
      behavior.transform(selection, zoomIdentity);

      const at = (event: { clientX: number; clientY: number }): [number, number] => {
        const box = element.getBoundingClientRect();
        return [event.clientX - box.left, event.clientY - box.top];
      };
      selection.on("dblclick.zoom", (event: MouseEvent) => {
        event.preventDefault();
        smooth = true;
        if (zoomTransform(element).k > 1) behavior.transform(selection, zoomIdentity);
        else behavior.scaleTo(selection, DOUBLE_CLICK_ZOOM, at(event));
        smooth = false;
      });

      // d3 lets a pinch through once the image is whole: the browser would
      // then zoom the page.
      const keepPageZoom = (event: Event) => event.preventDefault();
      element.addEventListener("wheel", keepPageZoom, { passive: false });
      let gestureStart = 1;
      const onGestureStart = (event: Event) => {
        event.preventDefault();
        gestureStart = zoomTransform(element).k;
      };
      const onGestureChange = (event: Event) => {
        event.preventDefault();
        const gesture = event as SafariGestureEvent;
        behavior.scaleTo(selection, gestureStart * gesture.scale, at(gesture));
      };
      // On iOS the same events double the touches d3 already reads.
      const trackpadGestures = "GestureEvent" in window && navigator.maxTouchPoints === 0;
      if (trackpadGestures) {
        element.addEventListener("gesturestart", onGestureStart);
        element.addEventListener("gesturechange", onGestureChange);
      }
      cleanup = () => {
        selection.on(".zoom", null);
        element.removeEventListener("wheel", keepPageZoom);
        element.removeEventListener("gesturestart", onGestureStart);
        element.removeEventListener("gesturechange", onGestureChange);
      };
    }).catch(() => undefined); // The image still shows whole.
    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, [frame, src]);

  useLayoutEffect(() => {
    const image = returning ? frame.current?.querySelector("img") : null;
    if (!image) return;
    image.style.transition = SMOOTH;
    image.style.transform = "";
  }, [frame, returning]);

  return zoomed;
}
