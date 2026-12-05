// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  SIGN_IN_HANDOFF_CHECK_MS,
  SIGN_IN_HANDOFF_MAX_MS,
  beginSignInHandoff,
  endSignInHandoff,
  signInHandoffPending,
  waitForHandoffContent,
} from "./sign-in-handoff";

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  endSignInHandoff();
  vi.useRealTimers();
});

describe("the sign-in hand-off", () => {
  it("marks the document until it ends, and on its own after the limit", () => {
    beginSignInHandoff();
    expect(signInHandoffPending()).toBe(true);
    endSignInHandoff();
    expect(signInHandoffPending()).toBe(false);

    beginSignInHandoff();
    vi.advanceTimersByTime(SIGN_IN_HANDOFF_MAX_MS);
    expect(signInHandoffPending()).toBe(false);
  });

  it("waits until the page has shown its content for two checks in a row", () => {
    const ready = vi.fn();
    const shows = [false, true, false, true, true];
    waitForHandoffContent(ready, () => shows.shift() ?? true);
    vi.advanceTimersByTime(SIGN_IN_HANDOFF_CHECK_MS * 4);
    expect(ready).not.toHaveBeenCalled();
    vi.advanceTimersByTime(SIGN_IN_HANDOFF_CHECK_MS);
    expect(ready).toHaveBeenCalledOnce();
  });

  it("gives up on a page that never shows, once", () => {
    const ready = vi.fn();
    waitForHandoffContent(ready, () => false);
    vi.advanceTimersByTime(SIGN_IN_HANDOFF_MAX_MS * 2);
    expect(ready).toHaveBeenCalledOnce();
  });

  it("reads Home's pending content as loading", () => {
    const ready = vi.fn();
    const pending = document.createElement("div");
    pending.setAttribute("data-pending-content", "");
    document.body.append(pending);
    waitForHandoffContent(ready);
    vi.advanceTimersByTime(SIGN_IN_HANDOFF_CHECK_MS * 3);
    expect(ready).not.toHaveBeenCalled();
    pending.remove();
    vi.advanceTimersByTime(SIGN_IN_HANDOFF_CHECK_MS * 2);
    expect(ready).toHaveBeenCalledOnce();
  });
});
