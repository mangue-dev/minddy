"use client";

import { useEffect, useRef } from "react";
import { useAppTabActive } from "@/lib/app-tab-route-context";
import { eventKey } from "@/lib/keyboard/event-key";
import { isTypingTarget, useChordPrefixForEvents } from "@/lib/keyboard/keyboard-context";
import { hasVisibleOpenDialog } from "@/lib/visible-overlays";
import type { BuildActions } from "./build-actions";

/**
 * ⇧A and ⇧P for the record a whole page shows, with no hover to aim them.
 * Bubble phase on purpose: a hovered issue card or notebook task takes the
 * keys in the capture phase and stops them, so it keeps its own.
 */
export function useBuildShortcuts(actions: Pick<BuildActions, "launchAgent" | "handOff">, enabled: boolean) {
  const active = useAppTabActive();
  const chordPrefixRef = useChordPrefixForEvents();
  const latest = useRef(actions);
  useEffect(() => {
    latest.current = actions;
  });
  useEffect(() => {
    if (!enabled || !active) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.repeat) return;
      if (!event.shiftKey || event.metaKey || event.ctrlKey || event.altKey) return;
      const key = eventKey(event);
      if (key !== "a" && key !== "p") return;
      if (isTypingTarget(event.target) || chordPrefixRef.current !== null || hasVisibleOpenDialog()) return;
      event.preventDefault();
      if (key === "a") latest.current.launchAgent();
      else latest.current.handOff();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [enabled, active, chordPrefixRef]);
}
