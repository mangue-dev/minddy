// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  CODE_CLI_PREFERENCE_KEY,
  readCodePreferences,
  subscribeCodePreferences,
  writeCodeCliPreference,
  writeCodeModelPreference,
} from "./cli-preference";

afterEach(() => window.localStorage.clear());

describe("code agent preferences", () => {
  it("tells every subscriber of a new pick at once, and only of a real change", () => {
    const heard = vi.fn();
    const stop = subscribeCodePreferences(heard);
    writeCodeCliPreference("claude");
    writeCodeModelPreference("claude", { model: "opus", effort: "high" });
    expect(heard).toHaveBeenCalledTimes(2);
    expect(readCodePreferences()).toEqual({ cli: "claude", models: { claude: { model: "opus", effort: "high" } } });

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
