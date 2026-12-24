"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

import { cn } from "@/lib/utils";

/**
 * Which way a level swap travels: 1 descends (the incoming panel enters from
 * the right, the outgoing one leaves to the left), -1 climbs back (mirrored),
 * 0 swaps two panels of the same level (a project switch). A lateral swap
 * still travels, forward like a descent: every panel change reads as the
 * same horizontal slide, only its side changes.
 */
export type PanelDirection = -1 | 0 | 1;

/**
 * How far a panel travels while it fades in or out. The horizontal slide is
 * the swap's only motion (the rows do not move on their own), so it carries
 * a little more distance than a fade alone would need, and stays short.
 */
export const PANEL_OFFSET = 32;

/** The side a swap travels to: a lateral swap moves forward. */
export function panelTravel(direction: PanelDirection): -1 | 1 {
  return direction === -1 ? -1 : 1;
}

/**
 * The direction of the latest level swap, derived from the depth of the
 * panel on screen (home 0, then deeper levels) and its key: a deeper panel
 * descends, a shallower one climbs back, another key at the same depth (a
 * project switch) is lateral. Derived during render, so the swap that changes
 * the depth already plays in its own direction.
 */
export function usePanelDirection(depth: number, key: string): PanelDirection {
  const [state, setState] = useState({ depth, key, direction: 0 as PanelDirection });
  if (state.depth === depth && state.key === key) return state.direction;
  const direction = panelDirection(state.depth, depth);
  setState({ depth, key, direction });
  return direction;
}

export function panelDirection(fromDepth: number, toDepth: number): PanelDirection {
  return toDepth > fromDepth ? 1 : toDepth < fromDepth ? -1 : 0;
}

/** How long a panel that leaves stays in the page: the longest transition of `.sidebar-panel`, and a little more. */
export const PANEL_LEAVE_MS = 400;

/** The side a panel comes from; it leaves by the other one (`.sidebar-panel` in app/globals.css). */
function travelStyle(direction: PanelDirection): CSSProperties {
  return { "--panel-travel": `${panelTravel(direction) * PANEL_OFFSET}px` } as CSSProperties;
}

/**
 * The delay of a row in the panel that arrives: the rows fade in one after
 * the other rather than as a block, the delay capped so a long list does not
 * keep the eye waiting. They never move on their own: the panel's horizontal
 * slide is the swap's only travel. Outside an arriving panel it does nothing.
 */
export function panelRowStyle(index: number): CSSProperties {
  return { "--panel-row-delay": `${Math.round(60 + Math.min(index, 10) * 18)}ms` } as CSSProperties;
}

/** A panel that stays mounted while hidden, so what is teleported into it is never remounted. */
export function SidebarStaticPanel({
  shown,
  direction,
  className,
  children,
  ...props
}: {
  shown: boolean;
  direction: PanelDirection;
  className: string;
  children: ReactNode;
  "data-sidebar-panel"?: string;
}) {
  return (
    <div
      {...props}
      className={cn("sidebar-panel", className)}
      data-leaving={shown ? undefined : ""}
      inert={!shown}
      aria-hidden={!shown || undefined}
      style={travelStyle(direction)}
    >
      {children}
    </div>
  );
}

/**
 * Shows one panel at a time and lets the previous one slide away (MIN-1297).
 *
 * Visible is the resting state, written in CSS: the transition only describes
 * where a panel comes from and goes to. A panel used to be drawn transparent
 * for a script to bring in, and an animation that never ran left the sidebar
 * empty. A timer, not the end of the transition, removes the panel that left:
 * that end never comes either when nothing is animated.
 *
 * `panelKey` null shows nothing. A panel called back while it leaves keeps
 * its element, so it returns from where it was.
 */
export function SidebarPanelSwap({
  panelKey,
  direction,
  className,
  children,
}: {
  panelKey: string | null;
  direction: PanelDirection;
  className: string;
  children: ReactNode;
}) {
  // The panels in the page, in the order they came, and whether each came
  // after the first render: that one is simply there.
  const [panels, setPanels] = useState<{ key: string; arrived: boolean }[]>(() =>
    panelKey === null ? [] : [{ key: panelKey, arrived: false }],
  );
  if (panelKey !== null && !panels.some((panel) => panel.key === panelKey)) {
    setPanels([...panels, { key: panelKey, arrived: true }]);
  }

  // A panel that leaves keeps showing what it last showed.
  const [lastShown] = useState(() => new Map<string, ReactNode>());
  useLayoutEffect(() => {
    if (panelKey !== null) lastShown.set(panelKey, children);
  });

  const count = panels.length;
  const leaving = panels.some((panel) => panel.key !== panelKey);
  useEffect(() => {
    if (!leaving) return;
    const timer = setTimeout(() => {
      setPanels((current) => current.filter((panel) => panel.key === panelKey));
      for (const key of lastShown.keys()) if (key !== panelKey) lastShown.delete(key);
    }, PANEL_LEAVE_MS);
    return () => clearTimeout(timer);
  }, [leaving, count, panelKey, lastShown]);

  return panels.map(({ key, arrived }) => {
    const present = key === panelKey;
    return (
      <div
        key={key}
        className={cn("sidebar-panel", className)}
        data-arriving={arrived && present ? "" : undefined}
        data-leaving={present ? undefined : ""}
        // The panel that leaves is visible without covering the controls of the one that arrives.
        inert={!present}
        aria-hidden={!present || undefined}
        style={travelStyle(direction)}
      >
        {present ? children : lastShown.get(key)}
      </div>
    );
  });
}

/**
 * The same slide on an element that stays: another page's list arriving in
 * the panel already on screen. The browser returns to the element's own
 * style when the animation ends or is canceled, so it is never left hidden.
 */
export function useSlideIn(element: { current: HTMLElement | null }, key: string | null, enabled: boolean): void {
  const previous = useRef({ key, enabled });
  useLayoutEffect(() => {
    const before = previous.current;
    previous.current = { key, enabled };
    if (!enabled || !before.enabled || before.key === key) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const node = element.current;
    const slide = node?.animate?.({ translate: [`${PANEL_OFFSET}px 0`, "0 0"] }, { duration: 340, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
    const fade = node?.animate?.({ opacity: [0, 1] }, { duration: 220, easing: "ease-out" });
    return () => {
      slide?.cancel();
      fade?.cancel();
    };
  }, [element, key, enabled]);
}
