"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";

/**
 * An agent reads a file or lists issues in a few milliseconds. Shown as they
 * happen, such actions flash past; these hooks keep each one on screen long
 * enough to be read, and let a slower one show for as long as it lasts.
 */
export const STEADY_ACTION_MS = 500;

const NONE: ReadonlySet<string> = new Set();

/**
 * The calls that ended before they had been on screen for `STEADY_ACTION_MS`:
 * the thread still shows them as running. None once the turn is over.
 */
export function useLingeringCalls(running: readonly string[], working: boolean): ReadonlySet<string> {
  const [lingering, setLingering] = useState<ReadonlySet<string>>(NONE);
  const since = useRef(new Map<string, number>());
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const key = running.join("\n");

  // Before the paint, so an action that ends never shows as done in between.
  useLayoutEffect(() => {
    const now = performance.now();
    const open = new Set(key ? key.split("\n") : []);
    for (const id of open) if (!since.current.has(id)) since.current.set(id, now);
    for (const [id, start] of since.current) {
      if (open.has(id)) continue;
      since.current.delete(id);
      const left = start + STEADY_ACTION_MS - now;
      if (!working || left <= 0) continue;
      setLingering((held) => new Set(held).add(id));
      timers.current.set(id, setTimeout(() => {
        timers.current.delete(id);
        setLingering((held) => new Set([...held].filter((other) => other !== id)));
      }, left));
    }
  }, [key, working]);

  useEffect(() => {
    const pending = timers.current;
    return () => {
      for (const timer of pending.values()) clearTimeout(timer);
      pending.clear();
    };
  }, []);

  return working ? lingering : NONE;
}

/** The outcomes of the calls, the lingering ones put back to running. */
export function useSteadyResults<R extends { status: string }>(
  results: ReadonlyMap<string, R>,
  lingering: ReadonlySet<string>,
): ReadonlyMap<string, R | { status: "running" }> {
  return useMemo(() => {
    if (lingering.size === 0) return results;
    const steady = new Map<string, R | { status: "running" }>(results);
    for (const id of lingering) steady.set(id, { status: "running" });
    return steady;
  }, [results, lingering]);
}

/**
 * `value`, held for `STEADY_ACTION_MS` before one with another `key` replaces
 * it. Values that pass in the meantime are skipped. One with the same key (a
 * label that gets its details) shows at once, as does anything when `hold` is
 * off.
 */
export function useSteadyValue<T>(value: T, key: string, hold: boolean): { value: T; key: string } {
  const [shownKey, setShownKey] = useState(key);
  /** The last form of the value on screen, for when another one waits. */
  const held = useRef(value);
  const since = useRef(0);

  useLayoutEffect(() => {
    if (key === shownKey) held.current = value;
  });
  useLayoutEffect(() => {
    since.current = performance.now();
  }, [shownKey]);
  useLayoutEffect(() => {
    if (key === shownKey) return;
    const left = hold ? since.current + STEADY_ACTION_MS - performance.now() : 0;
    if (left <= 0) {
      setShownKey(key);
      return;
    }
    const timer = setTimeout(() => setShownKey(key), left);
    return () => clearTimeout(timer);
  }, [key, shownKey, hold]);

  return key === shownKey ? { value, key } : { value: held.current, key: shownKey };
}
