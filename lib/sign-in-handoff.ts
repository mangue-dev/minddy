import { LOADING_CONTENT_SELECTOR } from "@/lib/first-content";

/**
 * The hand-off from a sign-in to the app.
 *
 * The sign-in screen shows its redirect screen (the brand mark,
 * components/auth/redirecting-screen.tsx) once the session is settled, then
 * navigates on the client. The page it lands on still loads: Home, for one,
 * holds its greeting and Numo's word back until both can appear together. In
 * the mobile app that wait showed as a blank page under the bottom bar for
 * more than a second, after the mark had already gone.
 *
 * So the sign-in screen marks the document with {@link SIGN_IN_HANDOFF_ATTRIBUTE}
 * as it hands off, and the signed-in app, mounted in the same commit that
 * removes the sign-in screen, draws the mark again
 * (components/auth/sign-in-handoff.tsx) until the page it landed on shows its
 * content, or {@link SIGN_IN_HANDOFF_MAX_MS} at most. The attribute draws
 * nothing by itself: a sign-in that lands outside the signed-in app (an
 * authorization page) shows that page as before, and the attribute goes
 * after the same limit.
 */
export const SIGN_IN_HANDOFF_ATTRIBUTE = "data-sign-in-handoff";

/** The longest the mark waits for the page after a sign-in. */
export const SIGN_IN_HANDOFF_MAX_MS = 4_000;

/** How often the page is checked for content. */
export const SIGN_IN_HANDOFF_CHECK_MS = 100;

/**
 * Checks in a row the page must pass: a route that has just mounted may not
 * have drawn its skeleton or its pending content yet.
 */
export const SIGN_IN_HANDOFF_SETTLED_CHECKS = 2;

let expiry: ReturnType<typeof setTimeout> | undefined;

export function beginSignInHandoff(root: HTMLElement = document.documentElement): void {
  root.setAttribute(SIGN_IN_HANDOFF_ATTRIBUTE, "");
  clearTimeout(expiry);
  expiry = setTimeout(() => endSignInHandoff(root), SIGN_IN_HANDOFF_MAX_MS);
}

export function endSignInHandoff(root: HTMLElement = document.documentElement): void {
  clearTimeout(expiry);
  expiry = undefined;
  root.removeAttribute(SIGN_IN_HANDOFF_ATTRIBUTE);
}

export function signInHandoffPending(root: HTMLElement = document.documentElement): boolean {
  return root.hasAttribute(SIGN_IN_HANDOFF_ATTRIBUTE);
}

function documentShowsContent(): boolean {
  return !document.querySelector(LOADING_CONTENT_SELECTOR);
}

/**
 * Calls `onReady` once the page shows its content
 * ({@link SIGN_IN_HANDOFF_SETTLED_CHECKS} checks in a row) or after
 * {@link SIGN_IN_HANDOFF_MAX_MS}. Returns a function that stops waiting.
 */
export function waitForHandoffContent(
  onReady: () => void,
  showsContent: () => boolean = documentShowsContent,
): () => void {
  let settled = 0;
  let done = false;
  const stop = () => {
    done = true;
    clearInterval(check);
    clearTimeout(limit);
  };
  const finish = () => {
    if (done) return;
    stop();
    onReady();
  };
  const check = setInterval(() => {
    settled = showsContent() ? settled + 1 : 0;
    if (settled >= SIGN_IN_HANDOFF_SETTLED_CHECKS) finish();
  }, SIGN_IN_HANDOFF_CHECK_MS);
  const limit = setTimeout(finish, SIGN_IN_HANDOFF_MAX_MS);
  return stop;
}
