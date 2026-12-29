"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import { useTranslations } from "next-intl";
import { useMobileLayout } from "@/lib/use-mobile-layout";
import { SIDEBAR_EDGE_ZONE, sidebarGestureIntent, sidebarGestureIsReserved, sidebarSettlesOpen } from "@/lib/mobile-sidebar-reveal";

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex="0"]';

type Drag = {
  id: number;
  x: number;
  y: number;
  lastX: number;
  lastTime: number;
  velocity: number;
  target: Element;
  /** The page's offset when the drag began. */
  from: number;
  horizontal: boolean;
};

/**
 * The phone's sidebar, under the page (MIN-1412): the page slides to the
 * right and uncovers it, by its menu button or by a swipe anywhere on the
 * page that nothing under the finger wants (lib/mobile-sidebar-reveal.ts).
 *
 * The page follows the finger through inline styles written straight on the
 * element: a React render per move would drop frames. At rest, app/globals.css
 * places it from `data-mobile-sidebar-open`, transition included.
 */
export function MobileSidebarReveal({ open, onOpenChange, anchor, focusTarget, label, children }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Any element of the shell: the page that slides is the shell around it. */
  anchor: RefObject<HTMLElement | null>;
  /** What takes the focus once open. */
  focusTarget: RefObject<HTMLElement | null>;
  label: string;
  children: ReactNode;
}) {
  const mobile = useMobileLayout() === true;
  const tc = useTranslations("Common");
  const [page, setPage] = useState<HTMLElement | null>(null);
  const [dragging, setDragging] = useState(false);
  // The content mounts once the page is quiet, or under the first finger: it
  // reads lists of its own, which the page being opened should not wait for.
  const [warm, setWarm] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const wasOpen = useRef(false);

  useLayoutEffect(() => {
    setPage(mobile ? anchor.current?.closest<HTMLElement>(".app-shell") ?? null : null);
  }, [mobile, anchor]);

  useEffect(() => { if (!mobile && open) onOpenChange(false); }, [mobile, open, onOpenChange]);

  // The page's resting place. Out of reach while the sidebar is up: neither
  // taps, nor Tab, nor a screen reader enter it.
  useLayoutEffect(() => {
    if (!page) return;
    page.toggleAttribute("data-mobile-sidebar-open", open);
    page.inert = open;
    return () => {
      page.removeAttribute("data-mobile-sidebar-open");
      page.inert = false;
    };
  }, [page, open]);

  useLayoutEffect(() => {
    if (!page || wasOpen.current === open) return;
    wasOpen.current = open;
    if (open) {
      focusTarget.current?.focus({ preventScroll: true });
      return;
    }
    const active = document.activeElement;
    // A sheet opened from the sidebar, or the page it led to, holds the focus.
    if (active && active !== document.body && !panel.current?.contains(active)) return;
    [...page.querySelectorAll<HTMLElement>("[data-mobile-menu-trigger]")]
      .find((node) => node.getBoundingClientRect().width > 0)?.focus({ preventScroll: true });
  }, [page, open, focusTarget]);

  useEffect(() => {
    if (!page || warm) return;
    const start = () => setWarm(true);
    if (typeof requestIdleCallback !== "function") {
      const timer = setTimeout(start, 1_000);
      return () => clearTimeout(timer);
    }
    const idle = requestIdleCallback(start, { timeout: 3_000 });
    return () => cancelIdleCallback(idle);
  }, [page, warm]);

  useEffect(() => {
    if (!open || !page) return;
    const onKeyDown = (event: KeyboardEvent) => {
      const active = document.activeElement;
      // A sheet opened from the sidebar (the account, the project picker) has its own keys.
      if (event.defaultPrevented || !panel.current || (active && active !== document.body && !panel.current.contains(active))) return;
      if (event.key === "Escape") {
        event.preventDefault();
        onOpenChange(false);
        return;
      }
      if (event.key !== "Tab") return;
      const stops = [...panel.current.querySelectorAll<HTMLElement>(FOCUSABLE)]
        .filter((node) => node.getBoundingClientRect().width > 0 && !node.closest('[inert], [aria-hidden="true"]'));
      const first = stops[0];
      const last = stops.at(-1);
      if (!first || !last) return;
      if (event.shiftKey && (active === first || active === focusTarget.current)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, page, focusTarget, onOpenChange]);

  useEffect(() => {
    const workspace = page?.parentElement;
    if (!page || !workspace) return;
    let drag: Drag | null = null;
    let swallowClick = false;
    let swallowTimer: ReturnType<typeof setTimeout> | undefined;
    // Read from the page rather than from `open`: a state change must not
    // rebind these listeners in the middle of a gesture.
    const isOpen = () => page.hasAttribute("data-mobile-sidebar-open");
    const width = () => panel.current?.offsetWidth ?? 0;

    const paint = (offset: number) => {
      const progress = width() > 0 ? offset / width() : 0;
      page.toggleAttribute("data-mobile-sidebar-dragging", true);
      page.style.transition = "none";
      page.style.transform = `translate3d(${offset}px, 0, 0)`;
      // The screen's own radius throughout where the app knows it, else a
      // corner that grows with the gesture (app/globals.css).
      const radius = `max(var(--mobile-page-radius-start), calc(var(--mobile-page-radius) * ${progress}))`;
      page.style.borderRadius = `${radius} 0 0 ${radius}`;
    };
    const clear = () => {
      page.removeAttribute("data-mobile-sidebar-dragging");
      page.style.transition = "";
      page.style.transform = "";
      page.style.borderRadius = "";
      setDragging(false);
    };
    /** Hands the page back to the stylesheet, which glides it to its place. */
    const release = (next: boolean) => {
      drag = null;
      page.toggleAttribute("data-mobile-sidebar-open", next);
      clear();
      onOpenChange(next);
    };

    const onTouchStart = (event: TouchEvent) => {
      // A second finger: a pinch, not a swipe.
      if (event.touches.length !== 1) {
        if (drag?.horizontal) release(isOpen());
        drag = null;
        return;
      }
      swallowClick = false;
      setWarm(true);
      const touch = event.touches[0];
      if (!(event.target instanceof Element)) return;
      drag = {
        id: touch.identifier, x: touch.clientX, y: touch.clientY, lastX: touch.clientX, lastTime: event.timeStamp,
        velocity: 0, target: event.target, from: isOpen() ? width() : 0, horizontal: false,
      };
    };
    const onTouchMove = (event: TouchEvent) => {
      if (!drag) return;
      const touch = [...event.touches].find((candidate) => candidate.identifier === drag?.id);
      if (!touch) return;
      if (!drag.horizontal) {
        const dx = touch.clientX - drag.x;
        const intent = sidebarGestureIntent(dx, touch.clientY - drag.y);
        if (intent === "pending") return;
        const direction = dx > 0 ? "right" : "left";
        const opened = isOpen();
        const fromEdge = !opened && drag.x - page.getBoundingClientRect().left <= SIDEBAR_EDGE_ZONE;
        const area = page.contains(drag.target) ? page : workspace;
        if (intent === "vertical" || (direction === "right") === opened || event.defaultPrevented
          || (!fromEdge && sidebarGestureIsReserved(drag.target, area, direction))) {
          drag = null;
          return;
        }
        drag.horizontal = true;
        // From the finger's place, so the page does not jump by the slop.
        drag.x = touch.clientX;
        setDragging(true);
      }
      // Before the browser starts a scroll of its own.
      if (event.cancelable) event.preventDefault();
      const elapsed = event.timeStamp - drag.lastTime;
      if (elapsed > 0) drag.velocity = (touch.clientX - drag.lastX) / elapsed;
      drag.lastX = touch.clientX;
      drag.lastTime = event.timeStamp;
      paint(Math.max(0, Math.min(width(), drag.from + touch.clientX - drag.x)));
    };
    const onTouchEnd = (event: TouchEvent) => {
      const current = drag;
      drag = null;
      if (!current?.horizontal) return;
      swallowClick = true;
      clearTimeout(swallowTimer);
      swallowTimer = setTimeout(() => { swallowClick = false; }, 400);
      const offset = Math.max(0, Math.min(width(), current.from + current.lastX - current.x));
      // A finger that stopped before lifting carries no flick.
      const velocity = event.timeStamp - current.lastTime < 100 ? current.velocity : 0;
      release(sidebarSettlesOpen({ offset, width: width(), velocity, from: current.from > 0 ? "open" : "closed" }));
    };
    const onTouchCancel = () => {
      if (drag?.horizontal) release(isOpen());
      drag = null;
    };
    // The click some browsers still send after a drag must not follow the
    // link under the finger.
    const onClick = (event: MouseEvent) => {
      if (!swallowClick) return;
      swallowClick = false;
      event.preventDefault();
      event.stopPropagation();
    };
    workspace.addEventListener("touchstart", onTouchStart, { passive: true });
    // Not passive: a drag of the page must keep its lists from scrolling.
    workspace.addEventListener("touchmove", onTouchMove, { passive: false });
    workspace.addEventListener("touchend", onTouchEnd);
    workspace.addEventListener("touchcancel", onTouchCancel);
    workspace.addEventListener("click", onClick, true);
    return () => {
      clearTimeout(swallowTimer);
      clear();
      workspace.removeEventListener("touchstart", onTouchStart);
      workspace.removeEventListener("touchmove", onTouchMove);
      workspace.removeEventListener("touchend", onTouchEnd);
      workspace.removeEventListener("touchcancel", onTouchCancel);
      workspace.removeEventListener("click", onClick, true);
    };
  }, [page, onOpenChange]);

  if (!page?.parentElement) return null;
  const shown = open || dragging;
  return createPortal(
    <div role={shown ? "dialog" : undefined} aria-modal={open || undefined} aria-label={shown ? label : undefined} inert={!open} data-mobile-sidebar-reveal data-shown={shown ? "" : undefined}>
      <div ref={panel} className="mobile-sidebar-panel">{(warm || shown) && children}</div>
      {/* The page set aside: a tap on it, or a swipe back, returns to it. */}
      {open && <button type="button" tabIndex={-1} data-mobile-sidebar-dismiss aria-label={tc("close")} onClick={() => onOpenChange(false)} />}
    </div>,
    page.parentElement,
  );
}
