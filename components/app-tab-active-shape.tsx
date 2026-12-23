"use client";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { appTabDividerFade, appTabPaneCorners, appTabShapePaths } from "@/lib/app-tab-shape";

/** Radius of the active tab's top corners: concentric with a project's
 *  icon, 16px rounded by 4px, which sits 10px below the tab's top and 10px
 *  from its side. Every tab keeps it, with or without that icon. */
const TAB_RADIUS = 14;
/** Size of the curves at its feet, away from the pane's corners. */
const TAB_FLARE = 12;
/** How long the shape takes to move to a newly chosen tab. */
const MOVE_MS = 200;
/** Cubic ease-out, for the compositor and for the frames that follow it. */
const MOVE_EASING = "cubic-bezier(0.33, 1, 0.68, 1)";
const easeOut = (progress: number) => 1 - (1 - progress) ** 3;
/** The longest step a frame may take in a glide drawn frame by frame: after
 *  a long task, the glide resumes where it was rather than jumping to its
 *  end. */
const MAX_FRAME_MS = 32;
/** How long the shape keeps following after a drag, at least: the tabs slide
 *  into their new places. It follows the dragged copy for as long as that
 *  copy settles (`SETTLE_DROP_ANIMATION`), however long that takes. */
const SETTLE_MS = 400;
const DRAG_COPY = "[data-app-tab-drag-overlay]";
/** Clip of the outline: everything above the pane's top border. */
const FAR = 10_000;
/** The hairline between the secondary sidebar and the content. */
const PANE_DIVIDER = '.sidebar-nav-panel[data-floating="false"][data-open="true"]';
/** What the shape sets on the pane. */
const PANE_PROPERTIES = ["--app-pane-top-left-radius", "--app-pane-top-right-radius", "--app-tab-divider-fade"];

type Box = { left: number; right: number; top: number };

/**
 * The active tab of the top bar, drawn as a bump on the content pane
 * (MIN-1226): one outline that rises from the pane's top border, runs over
 * the tab and comes back down into it, filled with the pane's surface. The
 * tabs themselves paint nothing; this shape sits behind them in the tab list.
 *
 * It follows the active tab: it glides to a newly chosen tab, follows it
 * while tabs are dragged around (the dragged copy when that tab is the one
 * being dragged), and straightens the pane's top corners when the tab
 * reaches the pane's side (`lib/app-tab-shape.ts`). The hairline between the
 * secondary sidebar and the content fades out at its top under the tab
 * (`--app-tab-divider-fade`, components/secondary-sidebar-dock.tsx).
 *
 * A switch between tabs of the same width, the common case, glides on the
 * compositor: the shape is drawn on the new tab at once and slides there
 * with a transform animation, which keeps running while the newly shown page
 * renders and holds the main thread. The pane's corners and the divider
 * follow it frame by frame. Between tabs of different widths, a pinned one
 * and a regular one, the outline itself changes from frame to frame, a frame
 * never advancing it by more than `MAX_FRAME_MS`. Positions are read from
 * the page and written straight to the SVG and the pane, without a React
 * render per frame.
 */
export function AppTabActiveShape({ layoutKey, dragging }: {
  /** Changes whenever the tabs may have moved: the shape measures again. */
  layoutKey: string;
  /** A tab is being dragged: follow every frame until it settles. */
  dragging: boolean;
}) {
  const svgRef = useRef<SVGSVGElement>(null);
  const fillRef = useRef<SVGPathElement>(null);
  const strokeRef = useRef<SVGPathElement>(null);
  const clipRef = useRef<SVGRectElement>(null);
  const draggingRef = useRef(dragging);

  const engine = useMemo(() => {
    /** Where the shape shows now, glide included. */
    let current: Box | null = null;
    let source: Element | null = null;
    /** A glide in progress: where it started and how far it went. */
    let from: Box | null = null;
    let elapsed = 0;
    let last = 0;
    /** The compositor animation that carries the glide, when there is one. */
    let slide: Animation | null = null;
    let followUntil = 0;
    let frame = 0;

    // The shape's coordinates: the tab list it covers, which the SVG fills.
    // Not the SVG's own box, which the compositor slides during a glide.
    const frameOf = (svg: SVGSVGElement) => (svg.parentElement ?? svg).getBoundingClientRect();

    const target = (svg: SVGSVGElement) => {
      // The dragged copy of the active tab, while it is dragged; the tab
      // itself otherwise.
      const element = document.querySelector(`${DRAG_COPY}[data-active]`)
        ?? svg.parentElement?.querySelector(".app-tab[data-active]");
      if (!element) return null;
      const origin = frameOf(svg);
      const box = element.getBoundingClientRect();
      return { element, box: { left: box.left - origin.left, right: box.right - origin.left, top: box.top - origin.top } };
    };

    /** Draws the shape at `shape` and sets the pane for the shape showing
     *  at `shown`: the same box, except while the compositor slides the
     *  shape from one to the other. */
    const paint = (shape: Box | null, shown: Box | null = shape) => {
      const svg = svgRef.current;
      const pane = document.querySelector<HTMLElement>("[data-app-pane]");
      if (!svg || !fillRef.current || !strokeRef.current || !clipRef.current) return;
      if (!shape || !shown || !pane) {
        fillRef.current.setAttribute("d", "");
        strokeRef.current.setAttribute("d", "");
        for (const property of PANE_PROPERTIES) pane?.style.removeProperty(property);
        return;
      }
      const origin = frameOf(svg);
      const paneBox = pane.getBoundingClientRect();
      const paneRadius = Number.parseFloat(getComputedStyle(pane).getPropertyValue("--app-pane-radius")) || 0;
      // Whole device pixels: the 1px outline stays crisp at rest and while
      // it moves.
      const ratio = window.devicePixelRatio || 1;
      const snap = (value: number) => Math.round(value * ratio) / ratio;
      const paneTop = snap(paneBox.top - origin.top);
      const cornersAt = (box: Box) => appTabPaneCorners({
        gapLeft: origin.left + snap(box.left) - paneBox.left,
        gapRight: paneBox.right - (origin.left + snap(box.right)),
        flare: TAB_FLARE,
        paneRadius,
      });
      const shapeCorners = cornersAt(shape);
      const paths = appTabShapePaths({
        left: snap(shape.left), right: snap(shape.right), top: snap(shape.top), paneTop, radius: TAB_RADIUS,
        flareLeft: shapeCorners.flareLeft, flareRight: shapeCorners.flareRight,
      });
      const left = snap(shown.left);
      const right = snap(shown.right);
      const corners = cornersAt(shown);
      fillRef.current.setAttribute("d", paths.fill);
      strokeRef.current.setAttribute("d", paths.stroke);
      clipRef.current.setAttribute("height", String(FAR + paneTop));
      pane.style.setProperty("--app-pane-top-left-radius", `${corners.paneTopLeft}px`);
      pane.style.setProperty("--app-pane-top-right-radius", `${corners.paneTopRight}px`);
      // The divider's 1px column, in the shape's coordinates.
      const divider = pane.querySelector(PANE_DIVIDER)?.getBoundingClientRect();
      const fade = divider
        ? appTabDividerFade(divider.right - 0.5 - origin.left, { left, right, flareLeft: corners.flareLeft, flareRight: corners.flareRight })
        : 0;
      pane.style.setProperty("--app-tab-divider-fade", String(Number(fade.toFixed(3))));
    };

    const tick = () => {
      frame = 0;
      const svg = svgRef.current;
      if (!svg) return;
      const now = performance.now();
      const next = target(svg);
      const box = next?.box ?? null;
      // Another tab became active: glide from where the shape shows. The
      // swap between a tab and its dragged copy, at the start and the end of
      // a drag, happens where both stand, and the shape just follows.
      const isCopy = (element: Element) => element.matches(DRAG_COPY);
      if (next && box && current && source && next.element !== source && !isCopy(next.element) && !isCopy(source)) {
        slide?.cancel();
        slide = null;
        from = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? null : current;
        elapsed = 0;
        last = now;
        // Same width: the compositor carries the shape, whatever the main
        // thread is busy with.
        if (from && Math.abs((from.right - from.left) - (box.right - box.left)) < 0.5 && Math.abs(from.top - box.top) < 0.5) {
          slide = svg.animate(
            [{ transform: `translateX(${from.left - box.left}px)` }, { transform: "none" }],
            { duration: MOVE_MS, easing: MOVE_EASING },
          );
        }
      }
      // A drag of the active tab during a glide: the shape follows the
      // dragged copy from where it shows.
      if (next && isCopy(next.element) && from) {
        slide?.cancel();
        slide = null;
        from = null;
      }
      source = next?.element ?? null;
      // The dragged active tab covers the tabs it passes over: its shape
      // rises above them, under the dragged copy's icon and label.
      svg.style.zIndex = source && isCopy(source) ? "1" : "";
      let shown = box;
      if (box && from) {
        // The compositor's clock while it slides; otherwise the frames' own,
        // never more than a short step at a time.
        if (slide) elapsed = Number(slide.currentTime ?? 0);
        else elapsed += Math.min(now - last, MAX_FRAME_MS);
        last = now;
        const progress = elapsed / MOVE_MS;
        if (progress >= 1 || (slide && slide.playState === "finished")) {
          from = null;
          slide = null;
        } else {
          const eased = easeOut(Math.max(progress, 0));
          const mix = (a: number, b: number) => a + (b - a) * eased;
          shown = { left: mix(from.left, box.left), right: mix(from.right, box.right), top: mix(from.top, box.top) };
        }
      }
      current = shown;
      paint(slide ? box : shown, shown);
      if (from || draggingRef.current || now < followUntil || document.querySelector(DRAG_COPY)) {
        frame = requestAnimationFrame(tick);
      }
    };

    return {
      /** Measures and paints now, then keeps going while anything moves. */
      update() {
        if (frame) cancelAnimationFrame(frame);
        tick();
      },
      /** Keeps following for a while, through a move of the page's own. */
      settle() {
        followUntil = Math.max(followUntil, performance.now() + SETTLE_MS);
      },
      stop() {
        if (frame) cancelAnimationFrame(frame);
        frame = 0;
        slide?.cancel();
        slide = null;
      },
    };
  }, []);

  useLayoutEffect(() => {
    const wasDragging = draggingRef.current;
    draggingRef.current = dragging;
    if (wasDragging && !dragging) engine.settle();
    engine.update();
  }, [engine, layoutKey, dragging]);

  useEffect(() => {
    const svg = svgRef.current;
    const pane = document.querySelector<HTMLElement>("[data-app-pane]");
    const observer = new ResizeObserver(() => engine.update());
    if (svg?.parentElement) observer.observe(svg.parentElement);
    if (pane) observer.observe(pane);
    // The secondary sidebar slides in and out: its hairline moves under the
    // tab without any size changing, so follow the slide frame by frame.
    const slide = (event: TransitionEvent) => {
      if (!(event.target instanceof Element) || !event.target.matches(".sidebar-nav-panel")) return;
      engine.settle();
      engine.update();
    };
    pane?.addEventListener("transitionrun", slide);
    pane?.addEventListener("transitionend", slide);
    return () => {
      observer.disconnect();
      pane?.removeEventListener("transitionrun", slide);
      pane?.removeEventListener("transitionend", slide);
      engine.stop();
      for (const property of PANE_PROPERTIES) pane?.style.removeProperty(property);
    };
  }, [engine]);

  return <svg ref={svgRef} aria-hidden className="pointer-events-none absolute top-0 left-0 size-full overflow-visible">
    <defs>
      <clipPath id="app-tab-active-shape-clip">
        <rect ref={clipRef} x={-FAR} y={-FAR} width={2 * FAR} height={FAR} />
      </clipPath>
    </defs>
    <path ref={fillRef} className="fill-background" />
    <path ref={strokeRef} fill="none" className="stroke-border-chrome" strokeWidth={1}
      clipPath="url(#app-tab-active-shape-clip)" />
  </svg>;
}
