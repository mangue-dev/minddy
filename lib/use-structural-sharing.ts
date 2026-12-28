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
