// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  applyCodePreferences,
  CODE_CLI_PREFERENCE_KEY,
  CODE_MODEL_PREFERENCE_KEY,
  hasCodePreferences,
  parseCodePreferences,
  readCodePreferences,
  subscribeCodePreferences,
  writeCodeCliPreference,
  writeCodeModelPreference,
  writeCodePermissionPreference,
  writeCodeWorktreePreference,
} from "./cli-preference";

afterEach(() => window.localStorage.clear());

describe("code agent preferences", () => {
  it("tells every subscriber of a new pick at once, and only of a real change", () => {
    const heard = vi.fn();
    const stop = subscribeCodePreferences(heard);
    writeCodeCliPreference("claude");
    writeCodeModelPreference("claude", { model: "opus", effort: "high" });
    expect(heard).toHaveBeenCalledTimes(2);
    expect(readCodePreferences()).toEqual({ cli: "claude", models: { claude: { model: "opus", effort: "high" } },
      permission: null, worktree: null });

    writeCodeCliPreference("claude");
    writeCodeModelPreference("claude", { model: "opus", effort: "high" });
    expect(heard).toHaveBeenCalledTimes(2);
    // One object until something changes, as useSyncExternalStore requires.
    expect(readCodePreferences()).toBe(readCodePreferences());

    // Each CLI keeps its own model.
    writeCodeModelPreference("codex", { model: "gpt-5", effort: null });
    expect(readCodePreferences().models.claude).toEqual({ model: "opus", effort: "high" });
    stop();
    writeCodeCliPreference("codex");
    expect(heard).toHaveBeenCalledTimes(3);
  });

  it("keeps the kind of permission mode last picked, for every CLI", () => {
    const heard = vi.fn();
    const stop = subscribeCodePreferences(heard);
    writeCodePermissionPreference("full_access");
    writeCodePermissionPreference("full_access");
    expect(heard).toHaveBeenCalledTimes(1);
    expect(readCodePreferences().permission).toBe("full_access");
    // A value this version does not know starts in the person's own CLI settings.
    window.localStorage.setItem("minddy.code-agent.permission", "bypassPermissions");
    window.dispatchEvent(new StorageEvent("storage", { key: "minddy.code-agent.permission" }));
    expect(heard).toHaveBeenCalledTimes(2);
    expect(readCodePreferences().permission).toBeNull();
    stop();
  });

  it("asks for no worktree until the switch is on, and remembers it turned off again (MIN-1233)", () => {
    expect(readCodePreferences().worktree).toBeNull();
    writeCodeWorktreePreference(true);
    expect(readCodePreferences().worktree).toBe(true);
    writeCodeWorktreePreference(false);
    // Off is a pick too: the account hears of it even when it is the only one.
    expect(readCodePreferences().worktree).toBe(false);
    expect(hasCodePreferences(readCodePreferences())).toBe(true);
  });

  it("follows a pick made in another window", () => {
    const heard = vi.fn();
    const stop = subscribeCodePreferences(heard);
    window.localStorage.setItem(CODE_CLI_PREFERENCE_KEY, "opencode");
    window.dispatchEvent(new StorageEvent("storage", { key: CODE_CLI_PREFERENCE_KEY }));
    window.dispatchEvent(new StorageEvent("storage", { key: "minddy.other" }));
    expect(heard).toHaveBeenCalledTimes(1);
    expect(readCodePreferences().cli).toBe("opencode");
    stop();
  });

  it("reads the picks kept on the account and drops what it does not know", () => {
    expect(parseCodePreferences(undefined)).toBeNull();
    expect(parseCodePreferences("claude")).toBeNull();
    expect(parseCodePreferences({
      cli: "codex",
      models: { codex: { model: "gpt-5.6", effort: "high" }, other: { model: "x" } },
      permission: "bypassPermissions",
    })).toEqual({ cli: "codex", models: { codex: { model: "gpt-5.6", effort: "high" } }, permission: null, worktree: null });
    expect(parseCodePreferences({ worktree: false })?.worktree).toBe(false);
    expect(parseCodePreferences({ worktree: "yes" })?.worktree).toBeNull();
  });

  it("replaces this computer's picks with the account's, and tells subscribers once", () => {
    writeCodeCliPreference("claude");
    writeCodeModelPreference("claude", { model: "opus", effort: "high" });
    const heard = vi.fn();
    const stop = subscribeCodePreferences(heard);
    applyCodePreferences({ cli: "opencode", models: {}, permission: "auto", worktree: true });
    expect(readCodePreferences()).toEqual({ cli: "opencode", models: {}, permission: "auto", worktree: true });
    expect(window.localStorage.getItem(CODE_MODEL_PREFERENCE_KEY)).toBeNull();
    applyCodePreferences({ cli: "opencode", models: {}, permission: "auto", worktree: true });
    expect(heard).toHaveBeenCalledTimes(1);
    stop();
  });
});
