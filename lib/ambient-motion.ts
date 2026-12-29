/**
 * One slow clock for the movements that only say "this is running" (MIN-1313).
 *
 * A shimmering label, a masked icon and an orb cannot be animated by the
 * compositor: each of their frames repaints the page on the main thread. Left
 * to the display's own rate, up to 120 times per second, a window that only
 * waited for an agent kept a processor core half busy and heated the computer.
 * They read the same at `AMBIENT_FRAME_MS`, and because they share the clock,
 * ten of them cost one frame, not ten.
 *
 * The clock runs only while something moves and the page is visible, and what
 * is out of sight does not move: scrolled away or cropped by its container, it
 * would still ask for a frame of the whole page (MIN-1332).
 */

/** 20 frames per second. */
export const AMBIENT_FRAME_MS = 50;

type AmbientStep = (now: number) => void;

const steps = new Set<AmbientStep>();
let timer: ReturnType<typeof setInterval> | null = null;

function tick() {
  const now = performance.now();
  for (const step of steps) step(now);
}

function update() {
  const runs = steps.size > 0 && document.visibilityState !== "hidden";
  if (runs === (timer !== null)) return;
  if (timer) clearInterval(timer);
  timer = runs ? setInterval(tick, AMBIENT_FRAME_MS) : null;
}

/** Calls `step` on each frame of the shared clock, until the returned function is called. */
export function onAmbientFrame(step: AmbientStep): () => void {
  if (steps.size === 0) document.addEventListener("visibilitychange", update);
  steps.add(step);
  update();
  return () => {
    if (!steps.delete(step)) return;
    if (steps.size === 0) document.removeEventListener("visibilitychange", update);
    update();
  };
}

type SightListener = (inSight: boolean) => void;

/**
 * Tells `listener` whether `element` is on screen, now and on each change,
 * until the returned function is called. Without an observer, it always is.
 */
function watchSight(element: Element, listener: SightListener): () => void {
  if (typeof IntersectionObserver === "undefined") {
    listener(true);
    return () => {};
  }
  const observer = new IntersectionObserver((entries) => listener(entries[entries.length - 1].isIntersecting));
  observer.observe(element);
  return () => observer.disconnect();
}

/** `onAmbientFrame`, while `element` is on screen. */
export function onAmbientFrameInSight(element: Element, step: AmbientStep): () => void {
  let stop: (() => void) | null = null;
  const unwatch = watchSight(element, (inSight) => {
    if (inSight) {
      stop ??= onAmbientFrame(step);
    } else {
      stop?.();
      stop = null;
    }
  });
  return () => {
    unwatch();
    stop?.();
    stop = null;
  };
}

/** The endless animations of `app/tokens.css` that repaint on each frame. */
const AMBIENT_ANIMATIONS = new Set(["text-shimmer", "icon-shimmer"]);

const isAmbient = (animation: Animation) =>
  AMBIENT_ANIMATIONS.has((animation as Partial<CSSAnimation>).animationName ?? "");

/**
 * Moves the page's shimmers from the shared clock instead of the display's.
 * The CSS stays a complete animation: without this script it plays by itself.
 */
export function driveAmbientAnimations(): () => void {
  interface Held {
    /** The clock's time at the animation's start. */
    startedAt: number;
    inSight: boolean;
    unwatch: () => void;
  }
  const held = new Map<Animation, Held>();
  let stop: (() => void) | null = null;

  const release = (animation: Animation) => {
    held.get(animation)?.unwatch();
    held.delete(animation);
  };
  const step = (now: number) => {
    for (const [animation, { startedAt, inSight }] of held) {
      // The page canceled it, which leaves it without a time: giving it one
      // would bring it back for good. `playState` says it too, but reading it
      // makes the browser compute the page's styles a second time per frame.
      if (animation.currentTime === null) release(animation);
      // Back on screen, it is where it would have been: its time comes from the clock.
      else if (inSight) animation.currentTime = now - startedAt;
    }
    settle();
  };
  const settle = () => {
    let moves = false;
    for (const { inSight } of held.values()) moves ||= inSight;
    if (moves) {
      stop ??= onAmbientFrame(step);
    } else {
      stop?.();
      stop = null;
    }
  };
  const hold = (animation: Animation, element: Element) => {
    if (held.has(animation)) return;
    animation.pause();
    const entry: Held = {
      startedAt: performance.now() - Number(animation.currentTime ?? 0), inSight: false, unwatch: () => {},
    };
    held.set(animation, entry);
    entry.unwatch = watchSight(element, (inSight) => {
      entry.inSight = inSight;
      settle();
    });
  };

  const started = (event: AnimationEvent) => {
    if (!AMBIENT_ANIMATIONS.has(event.animationName) || !(event.target instanceof Element)) return;
    // Those canceled out of sight, which no step has looked at since.
    for (const animation of held.keys()) if (animation.currentTime === null) release(animation);
    for (const animation of event.target.getAnimations()) if (isAmbient(animation)) hold(animation, event.target);
  };
  document.addEventListener("animationstart", started);
  // Those the server's HTML started before this script ran.
  for (const animation of document.getAnimations?.() ?? []) {
    const element = (animation.effect as KeyframeEffect | null)?.target;
    if (element && isAmbient(animation)) hold(animation, element);
  }

  return () => {
    document.removeEventListener("animationstart", started);
    for (const [animation, { unwatch }] of held) {
      unwatch();
      if (animation.currentTime !== null) animation.play();
    }
    held.clear();
    settle();
  };
}
