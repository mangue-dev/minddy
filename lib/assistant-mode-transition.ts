"use client";

import { flushSync } from "react-dom";

/** The element that marks where an assistant's Chat and Code modes swap: Home's page, or the panel's shell. */
export const ASSISTANT_MODE_SCOPE_ATTRIBUTE = "data-assistant-mode-scope";
/** Set on that element for the length of a switch: the CSS names its composer and options then (globals.css). */
export const ASSISTANT_MODE_SWITCHING_ATTRIBUTE = "data-assistant-mode-switching";

/**
 * Switches an assistant between Chat and Code (MIN-1132) as one movement: the
 * composer slides from where Chat holds it to where Code does (and back), the
 * code agent's options under it fade in, and the rest crossfades.
 *
 * A same-document view transition, where the browser has one: elsewhere, and
 * with reduced motion, the switch is immediate. The names exist only during
 * the switch and only inside `from`'s scope, so a second assistant on screen
 * (the panel over Home) never shares them, which would cancel the transition.
 */
export function switchAssistantMode(from: Element | null, target: string, update: () => void): void {
  const scope = from?.closest(`[${ASSISTANT_MODE_SCOPE_ATTRIBUTE}]`) ?? null;
  const reduced = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  if (!scope || reduced || typeof document.startViewTransition !== "function") {
    update();
    return;
  }
  // The same switch asked again before it lands is dropped. Radix Tabs asks
  // twice for one click: on mousedown, then on the focus that follows, while
  // the tab still reads unselected since the update waits for the
  // transition. A second transition would skip the first, whose update then
  // lands before the second captures the old state: nothing would move.
  const running = runningSwitches.get(scope);
  if (running?.target === target) return;
  // A quick second switch skips the first: only the latest one clears the mark.
  const id = (running?.id ?? 0) + 1;
  runningSwitches.set(scope, { id, target });
  scope.setAttribute(ASSISTANT_MODE_SWITCHING_ATTRIBUTE, "");
  const transition = document.startViewTransition(async () => {
    flushSync(update);
    await composerMounted(scope);
  });
  // A skipped transition (a second switch, a hidden tab) rejects `ready` with
  // an AbortError while the switch itself has happened: nothing to report.
  void transition.ready?.catch(() => {});
  const settle = () => {
    if (runningSwitches.get(scope)?.id !== id) return;
    runningSwitches.delete(scope);
    scope.removeAttribute(ASSISTANT_MODE_SWITCHING_ATTRIBUTE);
  };
  void transition.finished.then(settle, settle);
}

const runningSwitches = new WeakMap<Element, { id: number; target: string }>();

/** The composer both modes share, named for the switch in globals.css. */
const COMPOSER_SELECTOR = "[data-keyboard-dock] .chat-input-surface";
/** Longest the screen holds the old mode while the new one's composer mounts. */
const COMPOSER_WAIT_MS = 400;

/**
 * Resolves once the mode just switched to shows its composer, or after
 * `COMPOSER_WAIT_MS`. Code's view loads its module and its coding CLIs the
 * first time: captured before, the new state would hold a skeleton and the
 * composer would have nowhere to move to.
 */
function composerMounted(scope: Element): Promise<void> {
  return new Promise((resolve) => {
    const started = Date.now();
    const check = () => {
      if (scope.querySelector(COMPOSER_SELECTOR) || Date.now() - started >= COMPOSER_WAIT_MS) resolve();
      else setTimeout(check, 16);
    };
    check();
  });
}
