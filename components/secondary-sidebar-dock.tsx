"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

import { SECONDARY_SIDEBAR_WIDTH } from "@/lib/app-chrome-layout";

/** The rail whose hover recalls the hidden sidebar (components/app-rail.tsx). */
const RAIL_SELECTOR = "[data-app-rail]";

/** A menu, tooltip or popover floating out of the rail or the sidebar. */
const POPPER_SELECTOR = "[data-radix-popper-content-wrapper]";

/**
 * The secondary sidebar's place inside the content pane (MIN-1207).
 *
 * Collapsing it gives its width back to the content: the reserved width
 * travels to zero on the shell's curve and the panel slides out to the left
 * with it, clipped by the pane. Nothing inside reflows during the travel.
 * The navigation stays mounted, so a page's teleported bar, its scroll
 * position and its filter survive a hide and show.
 *
 * While hidden, resting the pointer on the rail recalls the panel over the
 * content, without giving it back its width; it leaves once the pointer is
 * off both the rail and the panel. Keyboard focus inside it and a menu opened
 * from it keep it there. Otherwise a hidden panel is inert, out of the focus
 * order and of the accessibility tree.
 */
export function SecondarySidebarDock({
  hidden,
  children,
}: {
  hidden: boolean;
  children: ReactNode;
}) {
  const panel = useRef<HTMLDivElement | null>(null);
  const [recalled, setRecalled] = useState(false);
  const [focusWithin, setFocusWithin] = useState(false);
  // The last pointer position the page saw. On the macOS desktop app, sliding
  // into a draggable window region reaches the page as the pointer leaving the
  // document: this position tells such a slide from a genuine exit.
  const lastPointer = useRef({ x: Number.NaN, y: Number.NaN });

  const floating = hidden && (recalled || focusWithin);

  // A new visibility choice ends a temporary recall.
  useEffect(() => {
    setRecalled(false);
    setFocusWithin(false);
  }, [hidden]);

  // Recall: the pointer reaches the rail. `pointerover` fires when the
  // hovered element changes, not on every move, so a hidden sidebar costs
  // next to nothing while the pointer is elsewhere.
  useEffect(() => {
    if (!hidden) return;
    const onOver = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      const target = event.target as Element | null;
      if (target?.closest?.(RAIL_SELECTOR)) setRecalled(true);
    };
    document.addEventListener("pointerover", onOver);
    return () => document.removeEventListener("pointerover", onOver);
  }, [hidden]);

  /** Is this page position over the rail or the recalled panel's box? */
  const insideNavigation = useCallback((x: number, y: number) => {
    const el = panel.current;
    if (!el) return false;
    const rail = document.querySelector(RAIL_SELECTOR)?.getBoundingClientRect();
    // The panel's resting box, measured from the dock, not its current one:
    // during its entry, a pointer heading where it lands is already inside.
    const dock = (el.parentElement ?? el).getBoundingClientRect();
    const inRail = rail != null && x >= rail.left && x <= rail.right && y >= rail.top && y <= rail.bottom;
    const inPanel = x >= dock.left && x <= dock.left + SECONDARY_SIDEBAR_WIDTH && y >= dock.top && y <= dock.bottom;
    return inRail || inPanel;
  }, []);

  // Dismissal is geometric. A page's bar is teleported into the panel, and
  // React propagates a portal's events along its own tree: leave handlers on
  // the panel would miss the teleported list. A document `pointermove`
  // compared with the boxes does not depend on who is mounted where, and it
  // only listens while the panel is recalled.
  useEffect(() => {
    if (!hidden || !recalled) return;
    /** A dropdown or popover opened from the panel says so on its trigger. */
    const layerOpen = () => panel.current?.querySelector('[aria-haspopup][aria-expanded="true"]') != null;
    const onMove = (event: PointerEvent) => {
      lastPointer.current = { x: event.clientX, y: event.clientY };
      const target = event.target as Element | null;
      // Going over a layer that floats outside both boxes is not leaving.
      if (target?.closest?.(POPPER_SELECTOR)) return;
      if (target && panel.current?.contains(target)) return;
      if (layerOpen()) return;
      setRecalled(insideNavigation(event.clientX, event.clientY));
    };
    // Once that layer closes, the pointer may already be elsewhere with no
    // move to come: decide right away.
    const layers = new MutationObserver(() => {
      if (layerOpen()) return;
      const { x, y } = lastPointer.current;
      if (Number.isFinite(x) && !insideNavigation(x, y)) setRecalled(false);
    });
    if (panel.current) {
      layers.observe(panel.current, { subtree: true, attributes: true, attributeFilter: ["aria-expanded"] });
    }
    // Leaving the window by an edge sends no further move. A leave whose last
    // position was still over the navigation is a slide into a drag region
    // (macOS desktop app); the next real move decides then.
    const onDocumentLeave = () => {
      const { x, y } = lastPointer.current;
      if (Number.isFinite(x) && insideNavigation(x, y)) return;
      if (layerOpen()) return;
      setRecalled(false);
    };
    document.addEventListener("pointermove", onMove);
    document.documentElement.addEventListener("pointerleave", onDocumentLeave);
    return () => {
      layers.disconnect();
      document.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onDocumentLeave);
    };
  }, [hidden, recalled, insideNavigation]);

  // Keyboard focus keeps a recalled panel. Native listeners: `focusin` and
  // `focusout` climb the DOM, so they also see the teleported bar. A click
  // focuses too, and that is when the panel should go: keyboard focus only.
  useEffect(() => {
    const el = panel.current;
    if (!el) return;
    const focusIn = (event: FocusEvent) => {
      if ((event.target as HTMLElement | null)?.matches?.(":focus-visible")) setFocusWithin(true);
    };
    const focusOut = (event: FocusEvent) => {
      if (!el.contains(event.relatedTarget as Node | null)) setFocusWithin(false);
    };
    el.addEventListener("focusin", focusIn);
    el.addEventListener("focusout", focusOut);
    return () => {
      el.removeEventListener("focusin", focusIn);
      el.removeEventListener("focusout", focusOut);
    };
  }, []);

  // While the recalled panel is on screen it covers the content header,
  // which on macOS is a window drag region that would win over the panel's
  // top band; the stylesheet retires it for exactly that time.
  useEffect(() => {
    if (!floating) return;
    document.body.setAttribute("data-sidebar-floating", "true");
    return () => document.body.removeAttribute("data-sidebar-floating");
  }, [floating]);

  const shown = !hidden || floating;
  return (
    <div
      data-sidebar-hidden={hidden}
      className="relative h-full shrink-0 [transition:width_280ms_cubic-bezier(0.32,0.72,0,1)] motion-reduce:[transition:none]"
      style={{ width: hidden ? 0 : SECONDARY_SIDEBAR_WIDTH }}
    >
      <div
        ref={panel}
        data-open={shown}
        data-floating={floating}
        inert={!shown}
        aria-hidden={!shown || undefined}
        // The pane's own surface, cut from the content by a transparent
        // hairline that shows the window behind (app/globals.css); recalled
        // over the content, the hairline is a border again. The sidebar
        // tokens take the pane's background here, so every row, fade and
        // teleported page bar paints on white instead of the chrome gray.
        // Off screen, the pane's clipping hides it; recalled, it slides over
        // the content, above its sticky headers (z-30) and page header (z-35).
        className="app-pane-sidebar sidebar-nav-panel absolute inset-y-0 left-0 z-[38] flex border-r border-transparent transition-[translate,box-shadow] data-[floating=true]:border-border duration-[280ms] ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none data-[floating=true]:shadow-[16px_0_40px_-24px_rgba(0,0,0,0.35)]"
        style={{ width: SECONDARY_SIDEBAR_WIDTH, translate: shown ? "0 0" : `-${SECONDARY_SIDEBAR_WIDTH}px 0` }}
      >
        {children}
        {/* Under the active tab of the top bar, the hairline fades out at
            its top instead of stopping dead against the tab's surface
            (MIN-1226): the tab's shape sets how much, from 0 to 1, as it
            moves (components/app-tab-active-shape.tsx). */}
        <span aria-hidden className="pane-divider-fade" />
      </div>
    </div>
  );
}
