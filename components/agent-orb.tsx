"use client";

import { useLayoutEffect, useRef } from "react";
import { mountOrb, type OrbState } from "@yogesharc/thinking-orbs/vanilla";
import { onAmbientFrame } from "@/lib/ambient-motion";
import { morphingOrb, ORB_MORPH_MS, type OrbDot } from "@/lib/orb-morph";
import { cn } from "@/lib/utils";

/** What an agent is doing, as its orb shows it. */
export type AgentOrbState = Extract<
  OrbState,
  "reasoning" | "searching" | "working" | "background" | "compacting"
>;

const SIZE = 20;

/**
 * The frames of the orbs that just left. The next action is often another
 * line, so its orb is another component, mounted in the same commit: it takes
 * the frame and carries on from it. Several may change at once (the heading of
 * an open group and its line), in the same order each time. Later than that,
 * it is a new orb.
 */
let left: { frame: readonly OrbDot[]; at: number }[] = [];
const HANDOFF_MS = 50;

function takeLeftFrame(): readonly OrbDot[] | null {
  const now = performance.now();
  left = left.filter(({ at }) => now - at <= HANDOFF_MS);
  return left.shift()?.frame ?? null;
}

/**
 * The animated mark of the action running now, in place of its icon
 * (https://www.thinkingorbs.com). It draws in the text color, holds still
 * under reduced motion and off screen, and is hidden from screen readers: the
 * label next to it says what runs.
 *
 * It is drawn before the paint, which the package's own React component does
 * not do: an orb that moves from one line to the next would blink. Orbs of the
 * same state share one clock, so the next one carries on the same movement,
 * and the dots glide from one state to another (`lib/orb-morph.ts`).
 * The package redraws at the display's rate; here it draws one frame on each
 * step of the app's slow clock (`lib/ambient-motion.ts`) and rests in between.
 *
 * The orb is tuned to read at 20px. The negative margin gives it the 16px box
 * of `TOOL_ICON_CLASS`, so a line keeps its height and its label does not move
 * when the action ends and its icon returns.
 */
export function AgentOrb({ state, className }: { state: AgentOrbState; className?: string }) {
  const ref = useRef<SVGSVGElement>(null);
  useLayoutEffect(() => {
    if (!ref.current) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const from = still ? null : takeLeftFrame();
    const { render, shown } = morphingOrb(from);
    const orb = mountOrb(ref.current, { state, size: SIZE, render });
    if (still) return orb.destroy;
    // The short change of state plays at the display's rate, then the slow clock takes over.
    const settledAt = from ? performance.now() + ORB_MORPH_MS : 0;
    if (!from) orb.pause();
    let frame = 0;
    const stop = onAmbientFrame((now) => {
      if (now < settledAt) return;
      cancelAnimationFrame(frame);
      // `play` asks for the next frame. This one, asked just after, runs in
      // the same frame once the orb has drawn, and stops it there.
      orb.play();
      frame = requestAnimationFrame(orb.pause);
    });
    return () => {
      stop();
      cancelAnimationFrame(frame);
      const now = performance.now();
      left = [...left.filter(({ at }) => now - at <= HANDOFF_MS), { frame: shown(), at: now }];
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
      className={cn("-m-0.5 size-5 shrink-0", className)}
    />
  );
}
