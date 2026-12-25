"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";

/**
 * Shows a text that arrives in bursts at a steady pace.
 *
 * A model's text reaches the page every 100 to 250ms, a few words to several
 * lines at a time, and drawn as it lands it jumps. Here what was received
 * flows out a few characters per frame, about `CATCH_UP_MS` behind, at a speed
 * that follows the model's own: the text never falls further behind on a fast
 * answer.
 *
 * Only an addition flows, and the start of a text said to be `live`. Any other
 * text shown for the first time (a saved message) or replaced by another is
 * shown whole.
 */

const CATCH_UP_MS = 300;
/** How fast the pace follows the arrivals: slow enough that a burst does not show. */
const PACE_MS = 150;
/** The end of a text does not trail off slower than this. */
const MIN_CHARS_PER_MS = 0.06;
/** Markdown is parsed on each step, so not on every frame of a fast display. */
const STEP_MS = 30;

export interface TextFlow {
  /** Characters shown, not rounded. */
  shown: number;
  /** Characters per millisecond. */
  pace: number;
}

/** Where the text stands `elapsed` ms later, with `length` characters received. */
export function advanceTextFlow(flow: TextFlow, length: number, elapsed: number): TextFlow {
  const wanted = (length - flow.shown) / CATCH_UP_MS;
  const pace = Math.max(MIN_CHARS_PER_MS, flow.pace + (wanted - flow.pace) * Math.min(1, elapsed / PACE_MS));
  return { shown: Math.min(length, flow.shown + pace * elapsed), pace };
}

/** The first `shown` characters, never half of a surrogate pair. */
export function shownText(text: string, shown: number): string {
  const end = Math.floor(shown);
  if (end >= text.length) return text;
  const last = text.charCodeAt(end - 1);
  return text.slice(0, last >= 0xd800 && last <= 0xdbff ? end - 1 : end);
}

/**
 * The texts on screen that flowed. A message being written changes component
 * when it is stored or joins the work of its turn: the new one mounts before
 * the old one goes, finds its text here and carries on from the same character.
 */
const flowing = new Map<object, { text: string; flow: TextFlow }>();

function startingFlow(text: string, live: boolean): TextFlow {
  for (const entry of flowing.values()) {
    if (entry.text && text.startsWith(entry.text)) return entry.flow;
  }
  const whole = !live || matchMedia("(prefers-reduced-motion: reduce)").matches;
  return { shown: whole ? text.length : 0, pace: 0 };
}

export function useSmoothText(text: string, { live = false }: { live?: boolean } = {}): string {
  const [flow, setFlow] = useState(() => startingFlow(text, live));
  const latest = useRef({ flow, text });

  // Another text, not a longer one: shown whole, before the paint.
  useLayoutEffect(() => {
    const { text: before } = latest.current;
    latest.current.text = text;
    if (text === before) return;
    if (text.startsWith(before) && !matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (latest.current.flow.shown === text.length) return;
    latest.current.flow = { shown: text.length, pace: 0 };
    setFlow(latest.current.flow);
  }, [text]);

  useEffect(() => {
    if (latest.current.flow.shown >= text.length && !live) return;
    const id = {};
    flowing.set(id, { text, flow: latest.current.flow });
    let last = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const elapsed = now - last;
      if (elapsed >= STEP_MS) {
        last = now;
        const next = advanceTextFlow(latest.current.flow, text.length, elapsed);
        latest.current.flow = next;
        flowing.set(id, { text, flow: next });
        setFlow(next);
        if (next.shown >= text.length) return;
      }
      frame = requestAnimationFrame(step);
    });
    return () => {
      cancelAnimationFrame(frame);
      flowing.delete(id);
    };
  }, [text, live]);

  return shownText(text, flow.shown);
}
