import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

/**
 * MIN-1089: "Share" and the members' faces belong to a project's own screens.
 *
 * Invitations are per project, so a screen that spans projects (home, all
 * issues, pull requests, routines, inbox, library, statistics) has nobody to
 * invite and nothing to show there. This holds the list of headers that carry
 * the button, so adding it to a global screen is a decision and not a slip.
 */
const PROJECT_HEADERS = [
  "app/(app)/projects/[id]/page.tsx",
  "components/board-toolbar.tsx",
  "components/feedback/feedback-team-page.tsx",
  "components/objective-detail.tsx",
  "components/pages/page-view.tsx",
  "components/triage/triage-page.tsx",
];

const GLOBAL_SCREENS = /^(?:app\/\(app\)\/(?:home|all|pull-requests|routines|inbox|library|statistics)\/|components\/global-board\.tsx$)/;

function trackedSources(): string[] {
  return execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard", "app", "components", "lib"], { encoding: "utf8" })
    .split("\n")
    .filter((file) => /\.tsx?$/.test(file) && !/\.test\.tsx?$/.test(file));
}

describe("project share button scope", () => {
  it("is imported by project headers only", () => {
    const importers = trackedSources()
      .filter((file) => /from\s+["']@\/components\/project-share-button["']/.test(readFileSync(file, "utf8")))
      .sort();
    expect(importers).toEqual(PROJECT_HEADERS);
  });

  it("is not reached from a screen that spans projects", () => {
    const offenders = trackedSources()
      .filter((file) => GLOBAL_SCREENS.test(file))
      .filter((file) => /ProjectShareButton|shareProjectId/.test(readFileSync(file, "utf8")));
    expect(offenders).toEqual([]);
  });
});
