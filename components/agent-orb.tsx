"use client";

import { useLayoutEffect, useRef } from "react";
import { onAmbientFrameInSight } from "@/lib/ambient-motion";
import { mountMorphingOrb, ORB_MORPH_MS, type MorphingOrbState, type OrbPose } from "@/lib/orb-morph";
import { cn } from "@/lib/utils";

/** What an agent is doing, as its orb shows it. */
export type AgentOrbState = MorphingOrbState;

const SIZE = 20;

/**
 * The orbs that just left, as they were. The next action is often another
 * line, so its orb is another component, mounted in the same commit: it
 * carries on from there. Several may change at once (the heading of
 * an open group and its line), in the same order each time. Later than that,
 * it is a new orb.
 */
let left: { pose: OrbPose; at: number }[] = [];
const HANDOFF_MS = 50;

function takeLeftPose(): OrbPose | null {
  const now = performance.now();
  left = left.filter(({ at }) => now - at <= HANDOFF_MS);
  return left.shift()?.pose ?? null;
}

/**
 * The animated mark of the action running now, in place of its icon
 * (https://www.thinkingorbs.com). It draws in the text color, holds still
 * under reduced motion and off screen, and is hidden from screen readers: the
 * label next to it says what runs.
 *
 * It is drawn before the paint, which the package's own React component does
 * not do: an orb that moves from one line to the next would blink. Orbs of the
 * same state share one clock, and from one state to another the sphere keeps
 * turning while its dots change (`lib/orb-morph.ts`).
 * The package redraws at the display's rate; here it draws one frame on each
 * step of the app's slow clock (`lib/ambient-motion.ts`), rests in between, and
 * asks for no frame while it is out of sight. `contain-strict` keeps each of its
 * frames from repainting what surrounds it.
 *
 * The orb is tuned to read at 20px. The negative margin gives it the 16px box
 * of `TOOL_ICON_CLASS`, so a line keeps its height and its label does not move
 * when the action ends and its icon returns.
 */
export function AgentOrb({ state, className }: { state: AgentOrbState; className?: string }) {
  const ref = useRef<SVGSVGElement>(null);
  useLayoutEffect(() => {
    const svg = ref.current;
    if (!svg) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const from = still ? null : takeLeftPose();
    const orb = mountMorphingOrb(svg, { state, size: SIZE, from });
    if (still) return orb.destroy;
    // The short change of state plays at the display's rate, then the slow clock takes over.
    const settledAt = from ? performance.now() + ORB_MORPH_MS : 0;
    // Out of sight, the slow clock never comes: the change of state ends by itself.
    const settle = from ? setTimeout(orb.pause, ORB_MORPH_MS) : undefined;
    if (!from) orb.pause();
    let frame = 0;
    const stop = onAmbientFrameInSight(svg, (now) => {
      if (now < settledAt) return;
      cancelAnimationFrame(frame);
      // `play` asks for the next frame. This one, asked just after, runs in
      // the same frame once the orb has drawn, and stops it there.
      orb.play();
      frame = requestAnimationFrame(orb.pause);
    });
    return () => {
      stop();
      clearTimeout(settle);
      cancelAnimationFrame(frame);
      const now = performance.now();
      left = [...left.filter(({ at }) => now - at <= HANDOFF_MS), { pose: orb.pose(), at: now }];
      orb.destroy();
    };
  }, [state]);
  return (
    <svg
      ref={ref}
      aria-hidden
      data-orb={state}
      width={SIZE}
      height={SIZE}
      viewBox={`0 0 ${SIZE} ${SIZE}`}
      fill="currentColor"
      className={cn("-m-0.5 size-5 shrink-0 contain-strict", className)}
    />
  );
}
