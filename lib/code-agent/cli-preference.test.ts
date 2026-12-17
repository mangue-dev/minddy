// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  CODE_CLI_PREFERENCE_KEY,
  readCodePreferences,
  subscribeCodePreferences,
  writeCodeCliPreference,
  writeCodeModelPreference,
  writeCodePermissionPreference,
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
      permission: null });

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
});
