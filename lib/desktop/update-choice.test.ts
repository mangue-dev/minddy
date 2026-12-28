import { describe, expect, it } from "vitest";
import {
  UPDATE_POSTPONE_MS,
  dismissedUpdate,
  isUpdateDismissed,
  parseDismissedUpdate,
  parseUpdateAnswer,
  parseUpdateDismissal,
} from "./update-choice";

const NOW = 1_800_000_000_000;

describe("an update the person put off", () => {
  it("comes back after a day when postponed", () => {
    const later = dismissedUpdate("later", "0.70.0", NOW);
    expect(isUpdateDismissed(later, "0.70.0", NOW + UPDATE_POSTPONE_MS - 1)).toBe(true);
    expect(isUpdateDismissed(later, "0.70.0", NOW + UPDATE_POSTPONE_MS)).toBe(false);
  });

  it("never comes back when skipped, but the next version does", () => {
    const skipped = dismissedUpdate("skip", "0.70.0", NOW);
    expect(isUpdateDismissed(skipped, "0.70.0", NOW + 1_000 * UPDATE_POSTPONE_MS)).toBe(true);
    expect(isUpdateDismissed(skipped, "0.70.1", NOW)).toBe(false);
  });

  it("does not stay postponed for years when the clock was set back", () => {
    const later = dismissedUpdate("later", "0.70.0", NOW);
    expect(isUpdateDismissed(later, "0.70.0", NOW - 400 * UPDATE_POSTPONE_MS)).toBe(false);
  });

  it("asks when the stored answer cannot be read", () => {
    for (const raw of [null, "skip", {}, { version: "0.70.0" }, { version: "", until: null }, { version: "0.70.0", until: "soon" }]) {
      expect(parseDismissedUpdate(raw)).toBeNull();
    }
    expect(parseDismissedUpdate({ version: "0.70.0", until: null })).toEqual({ version: "0.70.0", until: null });
  });
});

describe("answers from a page", () => {
  it("accepts the closed list only", () => {
    expect(parseUpdateAnswer("update")).toBe("update");
    expect(parseUpdateAnswer("install")).toBeNull();
    expect(parseUpdateDismissal("skip")).toBe("skip");
    // The page can put an update off, never install one through this channel.
    expect(parseUpdateDismissal("update")).toBeNull();
  });
});
