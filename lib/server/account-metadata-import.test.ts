import { describe, expect, it } from "vitest";
import { ONBOARDING_CURRENT_VERSION, resolveOnboardingState } from "@/lib/onboarding";
import { mergeImportedAccountMetadata, selectImportedAccountMetadata } from "./account-metadata-import";

const signals = { projectCount: 0, issueCount: 0 };

describe("imported onboarding metadata", () => {
  it.each([
    ["numo", "mcp"],
    ["mcp"],
    ["project", "tickets", "mcp", "cycles"],
    ["project", "tickets", "numo", "mcp", "cycles"],
  ])("preserves current-format progress for %j", (...steps) => {
    const source = {
      onboarding_started: true,
      onboarding_dismissed: false,
      onboarding_version: ONBOARDING_CURRENT_VERSION,
      onboarding_steps: steps,
    };
    const restored = selectImportedAccountMetadata(source);

    expect(restored).toEqual(source);
    expect(resolveOnboardingState({ ...signals, meta: restored }))
      .toEqual(resolveOnboardingState({ ...signals, meta: source }));
  });

  it("preserves legacy progress without assigning it the current format", () => {
    const source = { onboarding_started: true, onboarding_steps: ["issue", "import", "key", "mcp"] };
    const restored = selectImportedAccountMetadata(source);

    expect(restored).toEqual(source);
    expect(resolveOnboardingState({ ...signals, meta: restored }))
      .toEqual(resolveOnboardingState({ ...signals, meta: source }));
  });

  it("accepts an explicit legacy version", () => {
    expect(selectImportedAccountMetadata({ onboarding_version: 1 })).toEqual({ onboarding_version: 1 });
  });

  it.each([0, -1, 1.5, ONBOARDING_CURRENT_VERSION + 1, NaN, Infinity, "2", true, null, {}, []])(
    "rejects invalid or unsupported onboarding version %j",
    (version) => {
      expect(selectImportedAccountMetadata({ onboarding_version: version })).toEqual({});
    },
  );

  it("filters unknown steps and arbitrary metadata while deduplicating supported IDs", () => {
    expect(selectImportedAccountMetadata({
      onboarding_steps: ["numo", "numo", "mcp", "key", "issue", "import", "unknown", 2, null, {}],
      private_notes: "not an account preference",
    })).toEqual({ onboarding_steps: ["numo", "mcp", "key", "issue", "import"] });
  });

  it.each([null, "numo", 2, {}])("ignores malformed onboarding steps %j", (steps) => {
    expect(selectImportedAccountMetadata({ onboarding_steps: steps })).toEqual({});
  });
});

describe("imported appearance metadata (MIN-696)", () => {
  it("keeps valid palettes and the glass toggle", () => {
    const source = { theme: "dark", theme_light: "catppuccin-latte", theme_dark: "high-contrast-dark", theme_transparency: false };
    expect(selectImportedAccountMetadata(source)).toEqual(source);
  });

  it("drops unknown or opposite-mode palettes", () => {
    expect(selectImportedAccountMetadata({ theme_light: "nord-dark", theme_dark: "neon", theme_transparency: "off" }))
      .toEqual({});
  });
});

describe("imported metadata, behavior frozen before MIN-1124", () => {
  const everyRestoredKey = {
    auto_assign_created: true, auto_assign_on_start: false, prompt_copy_auto_start: true, smart_fill: true,
    cycles_enabled: true, cycle_auto_capture_started: true, cycle_auto_capture_completed: false,
    notif_assigned: false, notif_mention: true, notif_comment: false, notif_agent: true, notif_routine: false,
    notif_pull_request: true, notif_pr_opened: false, notif_pr_review_requested: true, notif_pr_approved: false, notif_pr_changes_requested: true, notif_pr_merged: false, notif_pr_checks_failed: true,
    notif_feedback: false, notif_page: true, notif_numo: false, notif_code_agent: true,
    onboarding_started: true, onboarding_dismissed: true, desktop_prompt_dismissed: true,
    smart_fill_created: true, smart_fill_triage: false, smart_fill_reevaluate: true, smart_fill_title: false,
    numo_memory: true, theme_transparency: true,
    theme: "system", locale: "fr", theme_light: "catppuccin-latte", theme_dark: "high-contrast-dark",
    analytics_consent: "declined", cycle_intensity: "heavy", numo_default_status: "todo",
    cycle_duration_weeks: 2, cycle_start_dow: 7, cycle_upcoming_count: 4, onboarding_version: 1,
    display_name: "Ada", full_name: "Ada L.", name: "Ada",
    onboarding_steps: ["numo", "key"],
  };

  it("restores exactly the keys it restored before, with identical values", () => {
    expect(selectImportedAccountMetadata(everyRestoredKey)).toEqual(everyRestoredKey);
  });

  it("drops out-of-range numbers, bad enums, blank or oversized names and wrong types", () => {
    expect(selectImportedAccountMetadata({
      cycle_duration_weeks: 3, cycle_start_dow: 0, cycle_upcoming_count: 5,
      locale: "xx", numo_default_status: "done", analytics_consent: "maybe",
      display_name: "   ", full_name: "x".repeat(201), name: 4, smart_fill: "yes",
    })).toEqual({});
  });

  it("returns nothing for a non-object", () => {
    for (const value of [null, undefined, "x", 3, []]) expect(selectImportedAccountMetadata(value)).toEqual({});
  });
});

describe("imported settings beyond the first allow list (MIN-1124)", () => {
  const settings = {
    numo_background: true, dictation_cleanup: false, haptics: false,
    smart_fill_relations: false, smart_fill_objectives: true, smart_fill_objective_name: false,
    issue_indexing: false, week_start: "saturday",
    dictation_vocabulary: [{ term: "Minddy", heardAs: "mindy" }],
  };

  it("restores the remaining account settings", () => {
    expect(selectImportedAccountMetadata(settings)).toEqual(settings);
  });

  it("validates the new keys", () => {
    expect(selectImportedAccountMetadata({
      week_start: "tuesday", haptics: "yes", dictation_vocabulary: "x",
    })).toEqual({});
  });

  it("normalizes an imported vocabulary like the settings screen", () => {
    expect(selectImportedAccountMetadata({
      dictation_vocabulary: [{ term: " Minddy " }, { term: "minddy" }, { nope: 1 }, null],
    })).toEqual({ dictation_vocabulary: [{ term: "Minddy" }] });
  });

  it("keeps account-bound and unknown keys out", () => {
    expect(selectImportedAccountMetadata({ email: "a@example.test", avatar_url: "https://x.test/a.png", sub: "1" }))
      .toEqual({});
  });

  it("restores background Numo only while the memory is on", () => {
    expect(mergeImportedAccountMetadata({}, { numo_background: true }).numo_background).toBe(true);
    expect(mergeImportedAccountMetadata({ numo_memory: false }, { numo_background: true }).numo_background)
      .toBe(false);
    expect(mergeImportedAccountMetadata({}, { numo_memory: false, numo_background: true }))
      .toMatchObject({ numo_memory: false, numo_background: false });
  });

  it("leaves the destination's other metadata untouched", () => {
    expect(mergeImportedAccountMetadata({ avatar_url: "keep", theme: "light" }, { theme: "dark" }))
      .toEqual({ avatar_url: "keep", theme: "dark" });
  });
});
