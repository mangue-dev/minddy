"use client";

import { useLayoutEffect, useMemo, useRef } from "react";
import { replaceEqualDeep } from "@tanstack/react-query";

/**
 * `value`, with every part equal to the one of the last render kept as the
 * same object. For a list derived whole from data that grows: what did not
 * change keeps its identity, so memoized components below skip it.
 *
 * `value` must be plain data (objects, arrays, primitives) and memoized by the
 * caller, since each new one is compared. Two strings from the same source
 * compare at once, however long they are.
 */
export function useStructuralSharing<T>(value: T): T {
  const last = useRef(value);
  const shared = useMemo(() => replaceEqualDeep(last.current, value) as T, [value]);
  useLayoutEffect(() => {
    last.current = shared;
  }, [shared]);
  return shared;
}

/**
 * The same for a map: each entry equal to the one of the last render keeps its
 * value, and the map itself stays the same object when none changed.
 */
export function useSharedMap<K, V>(value: ReadonlyMap<K, V>): ReadonlyMap<K, V> {
  const last = useRef(value);
  const shared = useMemo(() => shareMap(last.current, value), [value]);
  useLayoutEffect(() => {
    last.current = shared;
  }, [shared]);
  return shared;
}

export function shareMap<K, V>(before: ReadonlyMap<K, V>, value: ReadonlyMap<K, V>): ReadonlyMap<K, V> {
  if (before === value) return before;
  const shared = new Map<K, V>();
  let same = before.size === value.size;
  for (const [key, entry] of value) {
    const held = before.get(key);
    const kept = held === undefined ? entry : replaceEqualDeep(held, entry) as V;
    shared.set(key, kept);
    if (kept !== held) same = false;
  }
  return same ? before : shared;
}
