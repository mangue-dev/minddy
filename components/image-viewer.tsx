"use client";

import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion } from "framer-motion";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowLeft01Icon, ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import { TooltipPortalContainer } from "@/components/ui/tooltip";
import { useTranslations } from "next-intl";
import { useCallback, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode, type SyntheticEvent } from "react";
import { createPortal } from "react-dom";
import { PreviewHoldContext } from "@/components/preview-hold";
import { useImageZoom } from "@/components/use-image-zoom";
import type { PreviewNavigation } from "@/lib/preview-collection";
import { cn } from "@/lib/utils";

export const IMAGE_HERO_TRANSITION = {
  layout: { duration: 0.55, ease: [0.22, 1, 0.36, 1] as const },
};

const EASE_OUT = [0.22, 1, 0.36, 1] as const;
/**
 * The end of the flight back, as shares of its duration. The thumbnail returns
 * under the copy while the copy is still opaque, and only then does the copy
 * dissolve. The gap between the two absorbs a late frame: with neither of them
 * opaque, the page's background flashes through, black in the dark theme.
 */
const HERO_THUMBNAIL_BACK = 0.7;
const HERO_COPY_FADE = 0.85;

/**
 * The motion of a hero image's thumbnail. Both flights are the reader's own
 * copy, in the top layer where no side panel or sheet crops it: the thumbnail
 * hides the moment its image opens, and comes back under the landing copy.
 * Crossfading the two, Framer Motion's default, showed the thumbnail for much
 * of the flight, cut off at the edge of its panel (a desktop side panel, from
 * which the image flies to the middle of the screen). `data-hero-thumbnail`
 * is how the reader finds where to fly back to.
 */
export function heroThumbnailMotion(open: boolean, reducedMotion: boolean | null, layoutId?: string) {
  return {
    "data-hero-thumbnail": layoutId,
    layoutCrossfade: false,
    animate: { opacity: open ? 0 : 1 },
    transition: {
      ...IMAGE_HERO_TRANSITION,
      opacity: {
        duration: 0,
        delay: open || reducedMotion ? 0 : IMAGE_HERO_TRANSITION.layout.duration * HERO_THUMBNAIL_BACK,
      },
    },
  } as const;
}

const ENTER_DURATION = 0.3;
const EXIT_DURATION = 0.18;

/**
 * Events that must not leave the reader. A Radix modal below (the issue side
 * panel, a dialog, a sheet) listens on the document: for pointer-down and
 * focus outside its content, which close it, and for wheel and touch moves,
 * which its scroll lock cancels. The reader sits above it in the top layer, so
 * none of its interactions belong to that layer.
 */
const ISOLATED_EVENTS = [
  "pointerdown", "pointerup", "pointermove", "mousedown", "mouseup", "click", "dblclick", "contextmenu",
  "touchstart", "touchmove", "touchend", "wheel", "focusin", "focusout", "keydown", "keyup",
] as const;

/** The React tree still bubbles through a portal: stop there as well. */
const stopReactPropagation = (event: SyntheticEvent) => event.stopPropagation();

/** Mark a reader host so code below it can tell the reader is open. */
export const PREVIEW_VIEWER_ATTRIBUTE = "data-preview-viewer";

function createReaderHost(): HTMLElement {
  const host = document.createElement("div");
  host.setAttribute(PREVIEW_VIEWER_ATTRIBUTE, "");
  // React dispatches its own events on the portal container first; stopping
  // the native event here keeps it from reaching the document listeners.
  const stop = (event: Event) => event.stopPropagation();
  for (const name of ISOLATED_EVENTS) host.addEventListener(name, stop);
  document.body.appendChild(host);
  return host;
}

type PreviewViewerProps = {
  label: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: ReactNode;
  /** Replace the central control, using the supplied callback to dismiss the viewer. */
  action?: (close: () => void) => ReactNode;
  /**
   * Whether a click on the content or its margins dismisses the reader. Off by
   * default: file readers close only with Close or Escape, so their content,
   * scroll and menus stay usable. The documentation zoom opts in.
   */
  closeOnContentClick?: boolean;
  /** The content flies in from its thumbnail (shared layout id): no fade or scale on entry. */
  hero?: boolean;
  /**
   * Previous and Next around the central control, and the Left and Right
   * arrows, for a reader opened from a list of files (MIN-1099).
   */
  navigation?: PreviewNavigation;
};

/** Where Left and Right belong to the focused control, not to the reader. */
const OWN_ARROW_KEYS = "input, textarea, select, [contenteditable]:not([contenteditable=false]), audio, video, [role=menu], [role=slider]";

/** Native top-layer reader shared by documentation, resources, page blocks and pull requests. */
export function PreviewViewer({ label, open, onOpenChange, children, action, closeOnContentClick = false, hero = false, navigation }: PreviewViewerProps) {
  const t = useTranslations("Common");
  // A fresh host per opening: an overlay opened earlier marks the body's
  // existing children aria-hidden, which must not reach the reader.
  const [host, setHost] = useState<HTMLElement | null>(null);
  const reducedMotion = useReducedMotion();
  const dialog = useRef<HTMLDialogElement>(null);
  // The dialog element, as state: the tooltips of the reader portal into it.
  const [dialogElement, setDialogElement] = useState<HTMLDialogElement | null>(null);
  const bindDialog = useCallback((element: HTMLDialogElement | null) => {
    dialog.current = element;
    setDialogElement(element);
  }, []);
  const restoreScroll = useRef<(() => void) | null>(null);
  const close = () => onOpenChange(false);
  const finishClose = () => {
    if (open) return;
    dialog.current?.close();
    restoreScroll.current?.();
    restoreScroll.current = null;
    setHost(null);
  };

  useLayoutEffect(() => {
    if (open && !host) setHost(createReaderHost());
  }, [open, host]);

  // An in-app tab keeps its view when hidden, but runs its cleanups: the host
  // comes back with the tab, before the effect below shows the dialog again.
  useLayoutEffect(() => {
    if (!host) return;
    if (!host.isConnected) document.body.appendChild(host);
    return () => host.remove();
  }, [host]);

  // The host lasts until the closing animation ends, so the thumbnail is still
  // there for the image to fly back to.
  const hold = useContext(PreviewHoldContext);
  useLayoutEffect(() => (host && hold ? hold() : undefined), [host, hold]);

  useLayoutEffect(() => {
    if (!open || !dialog.current || dialog.current.open) return;
    // The native modal keeps focus inside and makes the page inert on every viewport.
    const modal = dialog.current;
    const previousFocus = document.activeElement;
    modal.showModal();
    modal.querySelector<HTMLButtonElement>("[data-preview-close]")?.focus({ preventScroll: true });
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    restoreScroll.current = () => {
      modal.close();
      document.body.style.overflow = overflow;
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) {
        previousFocus.focus({ preventScroll: true });
        // Exit animations may remove the last focused control after this callback.
        requestAnimationFrame(() => {
          if (!modal.open && previousFocus.isConnected && document.activeElement === document.body) previousFocus.focus({ preventScroll: true });
        });
      }
    };
  }, [open, host]);

  useLayoutEffect(() => () => {
    dialog.current?.close();
    restoreScroll.current?.();
    restoreScroll.current = null;
  }, []);

  const onPrevious = navigation?.onPrevious;
  const onNext = navigation?.onNext;
  const previousButton = useRef<HTMLButtonElement>(null);
  const nextButton = useRef<HTMLButtonElement>(null);
  // Reaching the first or the last file disables the button just pressed,
  // which would drop the focus out of the reader: it moves to the other one.
  useLayoutEffect(() => {
    const focused = document.activeElement;
    if (!onPrevious && focused === previousButton.current) nextButton.current?.focus();
    if (!onNext && focused === nextButton.current) previousButton.current?.focus();
  }, [onPrevious, onNext]);
  // Escape belongs to the reader while it is open. A layer below (the issue
  // side panel, a sheet) listens on the document in the capture phase and
  // would close as well; the window's capture phase runs first. The reader's
  // own actions menu keeps its Escape, which closes only the menu. Left and
  // Right move through a list of files, except where the focused control
  // uses them (a menu, a media timeline, a field).
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (!dialog.current?.open) return;
      const target = event.target instanceof Element ? event.target : null;
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.isComposing) return;
        if (target?.closest(OWN_ARROW_KEYS)) return;
        const move = event.key === "ArrowLeft" ? onPrevious : onNext;
        if (!move) return;
        event.preventDefault();
        move();
        return;
      }
      if (event.key !== "Escape") return;
      if (target?.closest("[role=menu]") && dialog.current.contains(target)) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      onOpenChange(false);
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [open, onOpenChange, onPrevious, onNext]);

  // Entry is gentle; exit is short and fades backdrop and content together,
  // so the page never shows through a lingering foreground.
  const timing = (enter: number, exit: number, delay = 0) => reducedMotion ? { duration: 0 }
    : open ? { duration: enter, ease: EASE_OUT, delay } : { duration: exit, ease: EASE_OUT };
  const dismissOnClick = closeOnContentClick ? close : undefined;
  if (!host) return null;
  return createPortal(<dialog ref={bindDialog} aria-label={label}
    onClick={stopReactPropagation} onPointerDown={stopReactPropagation} onPointerUp={stopReactPropagation}
    onPointerMove={stopReactPropagation} onMouseDown={stopReactPropagation} onWheel={stopReactPropagation}
    onTouchStart={stopReactPropagation} onTouchMove={stopReactPropagation} onContextMenu={stopReactPropagation}
    onKeyDown={stopReactPropagation}
    onCancel={event => { event.preventDefault(); close(); }}
    // A Radix modal below sets `pointer-events: none` on the body, which the
    // dialog would inherit even in the top layer.
    className="pointer-events-auto fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none overflow-hidden border-0 bg-transparent p-0 text-foreground outline-none backdrop:bg-transparent">
    <TooltipPortalContainer container={dialogElement}>
    <AnimatePresence onExitComplete={finishClose}>
      {open && <motion.div key="viewer" className="absolute inset-0 flex flex-col"
        initial="initial" animate="visible" exit="exit" onClick={dismissOnClick}>
        <motion.div aria-hidden className="absolute inset-0 bg-background/70 backdrop-blur-2xl backdrop-saturate-150"
          variants={{ initial: { opacity: 0 }, visible: { opacity: 1 }, exit: { opacity: 0 } }}
          transition={timing(ENTER_DURATION, EXIT_DURATION)} />
        {/* The content clears the notch and, in landscape, the side cut-outs:
            the viewer covers the whole screen, status bar included. */}
        <motion.div className="relative flex min-h-0 flex-1 items-center justify-center pt-[max(1rem,env(safe-area-inset-top))] pr-[max(0.5rem,env(safe-area-inset-right))] pl-[max(0.5rem,env(safe-area-inset-left))] sm:pt-[max(2rem,env(safe-area-inset-top))] sm:pr-[max(2rem,env(safe-area-inset-right))] sm:pl-[max(2rem,env(safe-area-inset-left))]"
          variants={hero
            // The copy stays on screen for its flight back (ImageViewer), then
            // dissolves into the thumbnail, already back under it. The browser
            // eases the whole timeline, not each step: without a linear one,
            // the fade starts well before its mark.
            ? { initial: { opacity: 1 }, visible: { opacity: 1 }, exit: {
                opacity: [1, 1, 0],
                transition: { duration: IMAGE_HERO_TRANSITION.layout.duration, times: [0, HERO_COPY_FADE, 1], ease: "linear" },
              } }
            : { initial: { opacity: 0, scale: 0.98, y: 8 }, visible: { opacity: 1, scale: 1, y: 0 }, exit: { opacity: 0, scale: 0.98, y: 0 } }}
          transition={timing(ENTER_DURATION, EXIT_DURATION)}>
          {children}
        </motion.div>
        <motion.div className="relative flex shrink-0 cursor-auto justify-center pt-4 pr-[max(1rem,env(safe-area-inset-right))] pb-[max(1.5rem,env(safe-area-inset-bottom))] pl-[max(1rem,env(safe-area-inset-left))]"
          onClick={event => event.stopPropagation()}
          variants={{ initial: { opacity: 0, y: 8 }, visible: { opacity: 1, y: 0 }, exit: { opacity: 0, y: 0 } }}
          transition={timing(0.24, EXIT_DURATION, 0.12)}>
          <div className="flex items-center gap-2">
            {navigation && <Button ref={previousButton} type="button" variant="outline" size="icon" className="size-12 rounded-full"
              aria-label={t("previousFile")} shortcut={["←"]} disabled={!onPrevious} onClick={onPrevious}>
              <HugeiconsIcon icon={ArrowLeft01Icon} className="size-5" aria-hidden />
            </Button>}
            {action ? action(close) : <Button data-preview-close type="button" variant="outline" className="min-h-12 min-w-40 rounded-full px-8" onClick={close}>{t("close")}</Button>}
            {navigation && <Button ref={nextButton} type="button" variant="outline" size="icon" className="size-12 rounded-full"
              aria-label={t("nextFile")} shortcut={["→"]} disabled={!onNext} onClick={onNext}>
              <HugeiconsIcon icon={ArrowRight01Icon} className="size-5" aria-hidden />
            </Button>}
          </div>
        </motion.div>
      </motion.div>}
    </AnimatePresence>
    </TooltipPortalContainer>
  </dialog>, host);
}

/**
 * The flight of a hero image between its thumbnail and the reader. The flight
 * in is Framer Motion's shared layout, from the thumbnail. The flight back is
 * the copy's own: as a shared layout it crossfaded into the thumbnail, cropped
 * by its panel, and without the crossfade it no longer moved. So the copy
 * first drops its layout id, then flies to where the thumbnail sits on screen
 * while the reader closes around it. Without a `layoutId` nothing flies.
 *
 * In a reader that moves through several images, `layoutId` is that of the
 * image on screen: only the first one flies in, the next ones replace it in
 * place, and the last one shown flies back to its own thumbnail.
 */
export function useHeroFlight(layoutId: string | undefined, open: boolean, onOpenChange: (open: boolean) => void) {
  const reducedMotion = useReducedMotion();
  const hero = !reducedMotion && !!layoutId;
  const flight = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const scaleX = useMotionValue(1);
  const scaleY = useMotionValue(1);
  const [returning, setReturning] = useState(false);
  const launched = useRef(false);
  const [wasOpen, setWasOpen] = useState(open);
  const [entryId, setEntryId] = useState(layoutId);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setEntryId(layoutId);
  } else if (open && entryId && entryId !== layoutId) {
    setEntryId(undefined);
  }
  const requestOpenChange = (next: boolean) => {
    if (next || !hero || returning) {
      onOpenChange(next);
      return;
    }
    setReturning(true);
  };
  useLayoutEffect(() => {
    if (!returning || launched.current) return;
    launched.current = true;
    const element = flight.current;
    const thumbnail = layoutId
      ? document.querySelector(`[data-hero-thumbnail="${CSS.escape(layoutId)}"]`)
      : null;
    if (element && thumbnail) {
      const from = element.getBoundingClientRect();
      const to = thumbnail.getBoundingClientRect();
      if (from.width > 0 && from.height > 0 && to.width > 0) {
        const transition = IMAGE_HERO_TRANSITION.layout;
        void animate(x, to.left + to.width / 2 - (from.left + from.width / 2), transition);
        void animate(y, to.top + to.height / 2 - (from.top + from.height / 2), transition);
        void animate(scaleX, to.width / from.width, transition);
        void animate(scaleY, to.height / from.height, transition);
      }
    }
    onOpenChange(false);
  }, [returning, layoutId, onOpenChange, x, y, scaleX, scaleY]);
  useEffect(() => {
    if (!open) return;
    launched.current = false;
    setReturning(false);
    x.set(0);
    y.set(0);
    scaleX.set(1);
    scaleY.set(1);
  }, [open, x, y, scaleX, scaleY]);

  return {
    hero,
    onOpenChange: requestOpenChange,
    figure: {
      returning,
      ref: flight,
      layoutId: hero && !returning && entryId === layoutId ? layoutId : undefined,
      style: { x, y, scaleX, scaleY },
      transition: hero ? IMAGE_HERO_TRANSITION : { duration: 0 },
    },
  };
}

/** The image a reader shows, carried by the flight of `useHeroFlight`, zoomed with the wheel or a pinch. */
export function HeroImage({ figure, src, alt, zoomOut = false }: {
  figure: ReturnType<typeof useHeroFlight>["figure"];
  src: string;
  alt: string;
  zoomOut?: boolean;
}) {
  const zoomed = useImageZoom(figure.ref, src, figure.returning);
  return <motion.div ref={figure.ref} layoutId={figure.layoutId} layoutCrossfade={false}
    style={figure.style} transition={figure.transition}
    // Enlarged, the image takes the whole screen, under the reader's controls.
    className={cn("touch-none", zoomed ? "cursor-grab active:cursor-grabbing" : "overflow-hidden", zoomOut && !zoomed && "cursor-zoom-out")}>
    {/* A new element per file: the previous image never shows at the next one's size. */}
    <img key={src} src={src} alt={alt} draggable={false}
      className="block max-h-[calc(100dvh-9rem)] max-w-[calc(100vw-1rem)] select-none object-contain sm:max-w-[calc(100vw-4rem)]" />
  </motion.div>;
}

/**
 * The image a shared reader shows, by its key. The key outlives the closing,
 * so the reader stays mounted while its image flies back.
 */
export function useSharedReader<Key>() {
  const [state, setState] = useState<{ key: Key; open: boolean } | null>(null);
  return {
    key: state ? state.key : null,
    open: state?.open ?? false,
    show: useCallback((key: Key) => setState({ key, open: true }), []),
    onOpenChange: useCallback((open: boolean) => setState((current) => current && { ...current, open }), []),
  };
}

/** An image reader; with a `layoutId`, the image flies from and back to its thumbnail. */
export function ImageViewer({ src, alt, layoutId, closeOnContentClick = false, onOpenChange, ...props }: Omit<PreviewViewerProps, "children" | "hero"> & {
  src: string;
  alt: string;
  layoutId?: string;
}) {
  const flight = useHeroFlight(layoutId, props.open, onOpenChange);
  return <PreviewViewer {...props} onOpenChange={flight.onOpenChange} closeOnContentClick={closeOnContentClick} hero={flight.hero}>
    <HeroImage figure={flight.figure} src={src} alt={alt} zoomOut={closeOnContentClick} />
  </PreviewViewer>;
}
