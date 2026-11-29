import { describe, expect, it } from "vitest";

import {
  FEATURE_TUTORIALS_SEEN_META_KEY,
  FEATURE_TUTORIAL_IDS,
  readSeenTutorials,
  withSeenTutorial,
  withTutorialsReset,
} from "./feature-tutorials";

describe("feature tutorials seen by an account", () => {
  it("starts with none seen, whatever the metadata holds", () => {
    expect(readSeenTutorials(null).size).toBe(0);
    expect(readSeenTutorials({}).size).toBe(0);
    expect(readSeenTutorials({ [FEATURE_TUTORIALS_SEEN_META_KEY]: "smart-fill" }).size).toBe(0);
  });

  it("ignores the id of a tutorial that no longer exists", () => {
    const seen = readSeenTutorials({ [FEATURE_TUTORIALS_SEEN_META_KEY]: ["retired-tutorial", "smart-fill", 3] });
    expect([...seen]).toEqual(["smart-fill"]);
  });

  it("records a tutorial once and keeps the others", () => {
    const first = withSeenTutorial({}, "git-link");
    const second = withSeenTutorial(first, "smart-fill");
    const again = withSeenTutorial(second, "git-link");
    expect(again[FEATURE_TUTORIALS_SEEN_META_KEY]).toEqual(["smart-fill", "git-link"]);
  });

  it("drops retired ids from what it writes back", () => {
    const patch = withSeenTutorial({ [FEATURE_TUTORIALS_SEEN_META_KEY]: ["retired-tutorial"] }, "issue-plan");
    expect(patch[FEATURE_TUTORIALS_SEEN_META_KEY]).toEqual(["issue-plan"]);
  });

  it("shows every tutorial again after a reset", () => {
    const all = FEATURE_TUTORIAL_IDS.reduce<Record<string, unknown>>((meta, id) => withSeenTutorial(meta, id), {});
    expect(readSeenTutorials(all).size).toBe(FEATURE_TUTORIAL_IDS.length);
    expect(readSeenTutorials({ ...all, ...withTutorialsReset() }).size).toBe(0);
  });
});
