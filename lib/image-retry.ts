"use client";

import { useCallback, useSyncExternalStore } from "react";

/**
 * Images that failed to load, and the attempts to load them again.
 *
 * A browser requests an `<img>` once: a request lost while the network comes
 * back (a computer that just started or woke up) leaves its broken-image icon
 * for as long as the element stays mounted, which is the whole session for the
 * rail. Here the failure is shared by URL, so the twenty avatars of one person
 * on a board wait for a single request per attempt.
 */

/** Waits before each attempt. Past the last one, only the window coming back
    or the network returning starts another. */
const RETRY_DELAYS_MS = [1_000, 3_000, 10_000, 30_000, 60_000];

type ImageState = {
  listeners: Set<() => void>;
  failed: boolean;
  attempts: number;
  timer: ReturnType<typeof setTimeout> | undefined;
  probe: HTMLImageElement | null;
};

const images = new Map<string, ImageState>();
let watching = false;

function stateOf(url: string): ImageState {
  let state = images.get(url);
  if (!state) {
    state = { listeners: new Set(), failed: false, attempts: 0, timer: undefined, probe: null };
    images.set(url, state);
  }
  return state;
}

function setFailed(state: ImageState, failed: boolean) {
  if (state.failed === failed) return;
  state.failed = failed;
  for (const listener of state.listeners) listener();
}

function stopAttempts(state: ImageState) {
  clearTimeout(state.timer);
  state.timer = undefined;
  if (state.probe) state.probe.onload = state.probe.onerror = null;
  state.probe = null;
}

function attempt(url: string, state: ImageState) {
  if (state.probe) return;
  clearTimeout(state.timer);
  state.attempts++;
  const probe = new Image();
  state.probe = probe;
  probe.onload = () => {
    stopAttempts(state);
    setFailed(state, false);
  };
  probe.onerror = () => {
    stopAttempts(state);
    scheduleAttempt(url, state);
  };
  probe.src = url;
}

function scheduleAttempt(url: string, state: ImageState) {
  const delay = RETRY_DELAYS_MS[state.attempts];
  if (delay === undefined) return;
  state.timer = setTimeout(() => attempt(url, state), delay);
}

function attemptAll() {
  for (const [url, state] of images) if (state.failed) attempt(url, state);
}

function watchReturn() {
  if (watching) return;
  watching = true;
  window.addEventListener("online", () => {
    for (const state of images.values()) state.attempts = 0;
    attemptAll();
  });
  window.addEventListener("focus", attemptAll);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") attemptAll();
  });
}

/** Records that an `<img>` could not load `url`, and starts trying again. */
export function reportImageFailed(url: string) {
  const state = stateOf(url);
  if (state.failed) return;
  watchReturn();
  setFailed(state, true);
  scheduleAttempt(url, state);
}

/** Records that an `<img>` shows `url`: a later failure starts from the first
    delay. A successful attempt alone does not, or an image that loads for the
    attempt and then fails in the page would be requested in a loop. */
export function reportImageLoaded(url: string) {
  const state = images.get(url);
  if (state && !state.failed) state.attempts = 0;
}

/** Whether `url` is currently unavailable. Turns false once it loads again. */
export function useImageFailed(url: string): boolean {
  // Kept between renders: subscribing again would drop the attempts under way.
  const subscribeToUrl = useCallback((listener: () => void) => subscribe(url, listener), [url]);
  return useSyncExternalStore(
    subscribeToUrl,
    () => images.get(url)?.failed ?? false,
    () => false,
  );
}

function subscribe(url: string, listener: () => void) {
  const state = stateOf(url);
  state.listeners.add(listener);
  return () => {
    state.listeners.delete(listener);
    // Nobody shows this image anymore: the next one to do so loads it afresh.
    if (state.listeners.size > 0) return;
    stopAttempts(state);
    if (images.get(url) === state) images.delete(url);
  };
}
