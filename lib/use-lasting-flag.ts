"use client";

import { useEffect, useState } from "react";

/** A save shorter than this passes without a word. */
export const SAVING_SHOWN_AFTER_MS = 1_200;

/**
 * True once `active` has lasted `delay`, false as soon as it stops. A save
 * indicator reads it: each keystroke starts a save that ends in a moment, and
 * a spinner for every one of them flickers beside the text.
 */
export function useLastingFlag(active: boolean, delay = SAVING_SHOWN_AFTER_MS): boolean {
  const [lasted, setLasted] = useState(false);
  useEffect(() => {
    if (!active) return;
    const timer = setTimeout(() => setLasted(true), delay);
    return () => {
      clearTimeout(timer);
      setLasted(false);
    };
  }, [active, delay]);
  return active && lasted;
}
