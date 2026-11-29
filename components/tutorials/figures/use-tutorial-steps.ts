"use client";

import { useCallback, useEffect, useState } from "react";
import { useReducedMotion } from "framer-motion";

/**
 * The clock of a tutorial figure (MIN-1034): it plays its steps once and
 * rests on the last one, which shows the outcome. Nothing loops, so the
 * motion ends by itself within a few seconds (WCAG 2.2.2) and needs no pause
 * control; `replay` starts it again. Under reduced motion the figure is the
 * last step alone.
 */
export function useTutorialSteps(length: number, stepMs = 1200) {
  const reduced = useReducedMotion();
  const [step, setStep] = useState(0);
  const last = length - 1;

  useEffect(() => {
    if (reduced || step >= last) return;
    const id = window.setTimeout(() => setStep(step + 1), stepMs);
    return () => window.clearTimeout(id);
  }, [last, reduced, step, stepMs]);

  const replay = useCallback(() => setStep(0), []);
  return {
    step: reduced ? last : step,
    /** The run this step belongs to changes on replay: key one-shot effects on it. */
    replay,
    canReplay: !reduced && step >= last,
  };
}
