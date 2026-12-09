import { describe, expect, it } from "vitest";
import {
  draftIconUrl,
  draftOrbSeed,
  projectDraftFromRow,
  projectDraftToRow,
  stepIndexOf,
  PROJECT_WIZARD_STEPS,
  type ProjectDraftInput,
} from "./project-draft";

const draft: ProjectDraftInput = {
  id: "11111111-1111-4111-8111-111111111111",
  orbSeed: null,
  name: "Comète",
  key: "COM",
  keyTouched: true,
  step: "git",
  seed: { kind: "import" },
  icon: { kind: "site", previewUrl: "https://x.test/f.png", siteUrl: "https://x.test" },
  repo: {
    connectionId: "c1",
    provider: "github",
    externalRepoId: "42",
    fullName: "mangue-dev/comete",
  },
  smartAssignEnabled: false,
};

/** What the route returns for this draft. */
const rowFor = (input: ProjectDraftInput) => ({
  ...projectDraftToRow(input),
  updated_at: "2026-08-04T10:00:00Z",
});

describe("projectDraftFromRow / projectDraftToRow", () => {
  it("returns exactly what was stored", () => {
    // The table contract: two columns read (name, step), everything else in
    // jsonb. A field that does not enter is a field that the recovery loses — without
    // report nothing, since the wizard reopens anyway.
    const back = projectDraftFromRow(rowFor(draft));
    expect(back).toEqual({ ...draft, updatedAt: "2026-08-04T10:00:00Z" });
  });

  it("drops the retired auto-assignment switch from an older draft", () => {
    const row = rowFor(draft);
    const back = projectDraftFromRow({ ...row, data: { ...row.data, autoAssignEnabled: true } });
    expect(back).not.toHaveProperty("autoAssignEnabled");
    expect(projectDraftToRow(back).data).not.toHaveProperty("autoAssignEnabled");
  });

  it("falls back to safe defaults when `data` is empty", () => {
    // A draft written by a previous version of the wizard: the project is worth
    // better without an icon or primer than a wizard which crashes when reopening it.
    const back = projectDraftFromRow({
      id: draft.id,
      name: "Comète",
      step: "icon",
      data: {},
      updated_at: "2026-08-04T10:00:00Z",
    });
    expect(back.key).toBe("");
    expect(back.seed).toBeNull();
    expect(back.icon).toEqual({ kind: "none" });
    expect(back.repo).toBeNull();
    // Never restarted: the draft orb remains that of its id, and the project
    // created will keep the same — it's the wizard preview that promised it.
    expect(back.orbSeed).toBeNull();
    // Smart Assign is proposed ACTIVATED by the wizard: a silent draft must
    // fall back on this default, not on `false`.
    expect(back.smartAssignEnabled).toBe(true);
  });

  it("reopens a draft saved at the retired members step at the next one (MIN-1105)", () => {
    const row = rowFor(draft);
    const back = projectDraftFromRow({
      ...row,
      step: "members",
      data: { ...row.data, invitees: ["ana@example.com"] },
    });
    expect(back.step).toBe("seed");
    expect(back).not.toHaveProperty("invitees");
  });

  it("rejects a step it does not know", () => {
    const back = projectDraftFromRow({
      ...rowFor(draft),
      step: "une-étape-supprimée-depuis",
    });
    expect(back.step).toBe("project");
  });

  it("rejects a half-written draft instead of replaying it", () => {
    // An incomplete `repo` would lead to a `bindGitRepoApi` without a connection id,
    // after project creation — the exact place where we don't want failure.
    const back = projectDraftFromRow({
      ...rowFor(draft),
      data: { ...projectDraftToRow(draft).data, repo: { fullName: "x/y" } },
    });
    expect(back.repo).toBeNull();
  });

  it("discards the retired brief and Numo choices when reading an older draft", () => {
    const row = rowFor(draft);
    const back = projectDraftFromRow({ ...row, data: { ...row.data, seed: { kind: "numo" } } });
    expect(back.seed).toBeNull();
    expect(projectDraftFromRow({ ...row, data: { ...row.data, seed: { kind: "brief", text: "x" } } }).seed).toBeNull();
    expect(back.name).toBe(draft.name);
    expect(back.repo).toEqual(draft.repo);
  });
});


describe("PROJECT_WIZARD_STEPS", () => {
  it("imports issues right before the finishing touches, with no invitation step (MIN-1105)", () => {
    expect(PROJECT_WIZARD_STEPS).toEqual(["project", "icon", "git", "seed", "finish"]);
  });

  it("no longer asks where the project starts from", () => {
    expect(PROJECT_WIZARD_STEPS).not.toContain("origin");
  });
});

describe("stepIndexOf", () => {
  it("reopens at the stored step", () => {
    expect(stepIndexOf({ ...draft, step: "seed", updatedAt: "" })).toBe(
      PROJECT_WIZARD_STEPS.indexOf("seed"),
    );
  });

  it("falls back to the beginning for a step the wizard no longer has", () => {
    // A bare `indexOf` would return -1, and the wizard would reopen on the
    // last step (upper limit of `WizardDialog`).
    expect(stepIndexOf({ ...draft, step: "origin" as never, updatedAt: "" })).toBe(0);
  });

  it("still reopens a draft saved at the final step on the final step", () => {
    // Drafts point at their step by name, so a step added or removed before
    // `finish` does not move them.
    expect(stepIndexOf({ ...draft, step: "finish", updatedAt: "" })).toBe(PROJECT_WIZARD_STEPS.length - 1);
  });
});

describe("draftIconUrl", () => {
  it("returns the chosen preview or no icon", () => {
    expect(draftIconUrl({ ...draft, updatedAt: "" })).toBe("https://x.test/f.png");
    expect(
      draftIconUrl({ ...draft, icon: { kind: "none" }, updatedAt: "" }),
    ).toBeNull();
  });
});

describe("draftOrbSeed", () => {
  it("falls back to the draft id until the seed has been rerun", () => {
    expect(draftOrbSeed({ ...draft, updatedAt: "" })).toBe(draft.id);
  });

  it("uses the rerun seed and preserves it through a database round trip", () => {
    // The point of the test: the wizard shows an orb BEFORE the project exists.
    // If the seed does not cross the draft table, resume the
    // draft would render a color other than the one we had chosen.
    const rerolled = { ...draft, orbSeed: "33333333-3333-4333-8333-333333333333" };
    expect(draftOrbSeed({ ...rerolled, updatedAt: "" })).toBe(rerolled.orbSeed);
    expect(projectDraftFromRow(rowFor(rerolled)).orbSeed).toBe(rerolled.orbSeed);
  });
});
