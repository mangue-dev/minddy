import { describe, expect, it } from "vitest";
import type { ChangelogIllustration, ChangelogReleaseSummary } from "./changelog-types";
import {
  WHATS_NEW_DISMISSED_META_KEY,
  dismissedWhatsNew,
  whatsNewAnnouncement,
} from "./whats-new-announcement";

const DAY = 86_400_000;
const PUBLISHED = "2026-12-26T17:12:00Z";
const code = (name: string): ChangelogIllustration => ({ kind: "code", name });
const release = (version: string, names: string[] = ["side-chat"], publishedAt = PUBLISHED): ChangelogReleaseSummary => ({
  version, publishedAt, title: `Release ${version}`, summary: "", changes: [],
  features: names.map((name) => ({ id: name, illustration: code(name), title: "", summary: "", details: [] })),
});
const announce = (over: Partial<Parameters<typeof whatsNewAnnouncement>[0]> = {}) => whatsNewAnnouncement({
  releases: [release("0.60.2")], dismissed: undefined, now: Date.parse(PUBLISHED) + DAY, drawable: () => true, ...over,
});

describe("the release Home announces", () => {
  it("lasts seven days after the release", () => {
    expect(announce({ now: Date.parse(PUBLISHED) + 7 * DAY - 1 })?.version).toBe("0.60.2");
    expect(announce({ now: Date.parse(PUBLISHED) + 7 * DAY })).toBeNull();
  });

  it("skips a release without illustration, back to the latest that has one", () => {
    const releases = [release("0.60.3", []), release("0.60.2"), release("0.50.0")];
    expect(announce({ releases })?.version).toBe("0.60.2");
    expect(announce({ releases: [release("0.60.3", [])] })).toBeNull();
    expect(announce({ drawable: () => false })).toBeNull();
  });

  it("compares versions by number, not by letter", () => {
    expect(announce({ releases: [release("0.9.0"), release("0.10.0")] })?.version).toBe("0.10.0");
  });

  it("stays closed for that version, and opens again for the next", () => {
    const stored = dismissedWhatsNew(undefined, "0.60.2")[WHATS_NEW_DISMISSED_META_KEY];
    expect(announce({ dismissed: stored })).toBeNull();
    expect(announce({ dismissed: stored, releases: [release("0.60.2"), release("0.61.0")] })?.version).toBe("0.61.0");
  });

  it("keeps the newest version closed when an older tab closes its own", () => {
    expect(dismissedWhatsNew("0.61.0", "0.60.2")).toEqual({ [WHATS_NEW_DISMISSED_META_KEY]: "0.61.0" });
    expect(dismissedWhatsNew("not a version", "0.60.2")).toEqual({ [WHATS_NEW_DISMISSED_META_KEY]: "0.60.2" });
  });

  it("shortens a minor release's number, not a patch's", () => {
    expect(announce({ releases: [release("0.60.0")] })?.label).toBe("0.60");
    expect(announce()?.label).toBe("0.60.2");
    expect(announce({ releases: [release("1.0.0")] })?.label).toBe("1.0");
  });

  it("shows three figures, never a dark one at the back", () => {
    const names = (list: string[]) => announce({ releases: [release("0.60.0", list)] })?.illustrations
      .map((illustration) => illustration.kind === "code" && illustration.name);
    expect(names(["code-agent", "computers", "self-host", "tabs"])).toEqual(["code-agent", "self-host", "computers"]);
    expect(names(["side-chat", "self-host"])).toEqual(["self-host", "side-chat"]);
    expect(names(["self-host"])).toEqual(["self-host"]);
  });
});
