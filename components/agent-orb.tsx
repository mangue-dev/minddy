"use client";

import { useLayoutEffect, useRef } from "react";
import { mountOrb, type OrbState } from "@yogesharc/thinking-orbs/vanilla";
import { onAmbientFrame } from "@/lib/ambient-motion";
import { cn } from "@/lib/utils";

/** What an agent is doing, as its orb shows it. */
export type AgentOrbState = Extract<
  OrbState,
  "reasoning" | "searching" | "working" | "background" | "compacting"
>;

const SIZE = 20;

/**
 * The animated mark of the action running now, in place of its icon
 * (https://www.thinkingorbs.com). It draws in the text color, holds still
 * under reduced motion and off screen, and is hidden from screen readers: the
 * label next to it says what runs.
 *
 * It is drawn before the paint, which the package's own React component does
 * not do: an orb that moves from one line to the next would blink. Orbs of the
 * same state share one clock, so the next one carries on the same movement.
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
    const orb = mountOrb(ref.current, { state, size: SIZE });
    orb.pause();
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return orb.destroy;
    let frame = 0;
    const stop = onAmbientFrame(() => {
      cancelAnimationFrame(frame);
      // `play` asks for the next frame. This one, asked just after, runs in
      // the same frame once the orb has drawn, and stops it there.
      orb.play();
      frame = requestAnimationFrame(orb.pause);
    });
    return () => {
      stop();
      cancelAnimationFrame(frame);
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
