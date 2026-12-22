// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  CODE_PREFERENCES_META_KEY, readCodePreferences, writeCodeCliPreference, writeCodePermissionPreference, writeCodeWorktreePreference,
} from "@/lib/code-agent/cli-preference";
import CodePreferencesSync from "./code-preferences-sync";

const auth = vi.hoisted(() => ({
  value: null as null | { user: { id: string; user_metadata: Record<string, unknown> }; updateUserMetadata: (patch: Record<string, unknown>) => Promise<void> },
}));
vi.mock("@/lib/auth-context", () => ({ useAuthOptional: () => auth.value }));

let host: HTMLDivElement;
let root: Root;
const updateUserMetadata = vi.fn(async (_patch: Record<string, unknown>) => {});

function signIn(metadata: Record<string, unknown>) {
  auth.value = { user: { id: "user-1", user_metadata: metadata }, updateUserMetadata };
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  window.localStorage.clear();
  updateUserMetadata.mockClear();
  auth.value = null;
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("CodePreferencesSync", () => {
  it("brings the account's picks back after a sign-in", async () => {
    signIn({ [CODE_PREFERENCES_META_KEY]: { cli: "codex", models: { codex: { model: "gpt-5.6", effort: "high" } }, permission: "auto" } });
    await act(async () => root.render(<CodePreferencesSync />));
    expect(readCodePreferences()).toEqual({
      cli: "codex", models: { codex: { model: "gpt-5.6", effort: "high" } }, permission: "auto", worktree: null,
    });
    expect(updateUserMetadata).not.toHaveBeenCalled();
  });

  it("keeps the Worktree choice, on or off, through a sign-out and on another computer (MIN-1233)", async () => {
    signIn({});
    await act(async () => root.render(<CodePreferencesSync />));
    for (const worktree of [true, false]) {
      writeCodeWorktreePreference(worktree);
      await act(async () => vi.advanceTimersByTime(1_000));
      const saved = updateUserMetadata.mock.lastCall?.[0] ?? {};
      // Another computer, or this one after a sign-out: nothing left in its storage.
      await act(async () => root.unmount());
      window.localStorage.clear();
      expect(readCodePreferences().worktree).toBeNull();
      signIn(JSON.parse(JSON.stringify(saved)));
      root = createRoot(host);
      await act(async () => root.render(<CodePreferencesSync />));
      expect(readCodePreferences().worktree).toBe(worktree);
    }
  });

  it("writes picks made in a row to the account in one write", async () => {
    signIn({ [CODE_PREFERENCES_META_KEY]: { cli: "codex", models: {}, permission: null } });
    await act(async () => root.render(<CodePreferencesSync />));
    writeCodeCliPreference("claude");
    writeCodePermissionPreference("ask");
    expect(updateUserMetadata).not.toHaveBeenCalled();
    await act(async () => vi.advanceTimersByTime(1_000));
    expect(updateUserMetadata).toHaveBeenCalledTimes(1);
    expect(updateUserMetadata).toHaveBeenCalledWith({
      [CODE_PREFERENCES_META_KEY]: { cli: "claude", models: {}, permission: "ask", worktree: null },
    });
  });
});
