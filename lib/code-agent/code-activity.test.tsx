// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  reportCodeStatus, resetCodeActivity, showCodeSession, useCodeActivitySignals, type CodeActivitySignals,
} from "./code-activity";

let signals: CodeActivitySignals;
function Probe() {
  signals = useCodeActivitySignals();
  return null;
}

let root: ReturnType<typeof createRoot>;
beforeEach(async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  resetCodeActivity();
  root = createRoot(document.createElement("div"));
  await act(async () => root.render(<Probe />));
});
afterEach(async () => {
  await act(async () => root.unmount());
  vi.unstubAllGlobals();
});

const report = (sessionId: string, status: Parameters<typeof reportCodeStatus>[1]) =>
  act(async () => reportCodeStatus(sessionId, status));

describe("code activity signals", () => {
  it("works while a turn runs, then leaves the conversation unread until it shows", async () => {
    await report("s1", "running");
    expect(signals).toEqual({ busy: true, unreadSessionId: null, awaitsAnswer: false });
    await report("s1", "idle");
    expect(signals).toEqual({ busy: false, unreadSessionId: "s1", awaitsAnswer: false });

    let hide = () => {};
    await act(async () => { hide = showCodeSession("s1"); });
    expect(signals.unreadSessionId).toBeNull();
    // On screen, the next ending is seen as it happens.
    await report("s1", "running");
    await report("s1", "idle");
    expect(signals.unreadSessionId).toBeNull();
    hide();
    await report("s1", "running");
    await report("s1", "error");
    expect(signals.unreadSessionId).toBe("s1");
  });

  it("says when a conversation waits on the person, and that a new turn clears it", async () => {
    await report("s2", "running");
    await report("s2", "waiting_input");
    expect(signals).toEqual({ busy: false, unreadSessionId: "s2", awaitsAnswer: true });
    await report("s2", "running");
    expect(signals).toEqual({ busy: true, unreadSessionId: null, awaitsAnswer: false });
  });

  it("does not call a session unread from its first report alone", async () => {
    await report("s3", "idle");
    expect(signals.unreadSessionId).toBeNull();
  });
});
