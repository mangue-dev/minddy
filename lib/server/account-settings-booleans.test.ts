import { describe, expect, it, vi } from "vitest";

type Meta = Record<string, unknown>;

const state = vi.hoisted(() => ({ meta: {} as Record<string, unknown> }));

vi.mock("@/lib/supabase-service", () => ({
  getServiceClient: () => ({
    auth: {
      admin: {
        getUserById: async () => ({
          data: { user: { id: "user-1", email: "u@example.test", user_metadata: state.meta } },
          error: null,
        }),
        updateUserById: async (_id: string, patch: { user_metadata: Meta }) => {
          state.meta = { ...patch.user_metadata };
          return { error: null };
        },
      },
    },
  }),
}));

import { updateAccountSettings } from "./account-settings";

/** Every key the account settings accept as a plain on/off switch (the wire names are the contract). */
const BOOLEAN_KEYS = [
  "auto_assign_created", "auto_assign_on_start", "numo_memory", "numo_background",
  "prompt_copy_auto_start", "smart_fill", "smart_fill_created", "smart_fill_triage",
  "smart_fill_reevaluate", "smart_fill_title", "smart_fill_relations", "issue_indexing",
  "smart_fill_objectives", "smart_fill_objective_name", "dictation_cleanup", "haptics",
  "theme_transparency", "code_auto_fix", "code_auto_merge", "code_auto_open_pr",
  "notif_assigned", "notif_mention", "notif_comment", "notif_agent", "notif_routine",
  "notif_pr_opened", "notif_pr_review_requested", "notif_pr_approved", "notif_pr_changes_requested", "notif_pr_merged", "notif_pr_checks_failed",
  "notif_feedback", "notif_page", "notif_numo", "notif_code_agent",
  "cycles_enabled", "cycle_auto_capture_started", "cycle_auto_capture_completed",
] as const;

async function update(meta: Meta, input: Record<string, unknown>) {
  state.meta = { numo_memory: true, ...meta };
  const result = await updateAccountSettings({ userId: "user-1", input });
  return { result, meta: state.meta };
}

describe("updateAccountSettings: on/off switches", () => {
  for (const key of BOOLEAN_KEYS) {
    it(`${key} stores true and false`, async () => {
      for (const value of [true, false]) {
        const { result, meta } = await update({}, { [key]: value });
        expect(result.ok).toBe(true);
        expect(meta[key]).toBe(value);
      }
    });

    it(`${key} refuses a value that is not a boolean and writes nothing`, async () => {
      for (const value of ["yes", 1, null, undefined]) {
        if (value === null && key === "theme_transparency") continue;
        const { result, meta } = await update({}, { [key]: value });
        expect(result).toEqual({ ok: false, error: `${key} must be a boolean.` });
        expect(meta).toEqual({ numo_memory: true });
      }
    });
  }

  it("clears theme_transparency with null", async () => {
    const { result, meta } = await update({ theme_transparency: true }, { theme_transparency: null });
    expect(result.ok).toBe(true);
    expect(meta.theme_transparency).toBeUndefined();
  });

  it("keeps the other metadata when one switch changes", async () => {
    const { meta } = await update({ locale: "fr", display_name: "Ada" }, { haptics: false });
    expect(meta).toMatchObject({ locale: "fr", display_name: "Ada", haptics: false });
  });

  it("refuses background Numo while the memory is off, even in the same call", async () => {
    const refused = await update({ numo_memory: false }, { numo_background: true });
    expect(refused.result).toEqual({
      ok: false,
      error: "numo_background needs numo_memory: turn Numo's memory on first.",
    });
    const sameCall = await update({ numo_memory: false }, { numo_memory: true, numo_background: true });
    expect(sameCall.result.ok).toBe(true);
    const turnOff = await update({ numo_memory: false }, { numo_background: false });
    expect(turnOff.result.ok).toBe(true);
  });

  it("reports the first invalid switch in a fixed order when several are wrong", async () => {
    const pairs: Array<[string, string]> = [
      ["prompt_copy_auto_start", "numo_memory"],
      ["smart_fill", "prompt_copy_auto_start"],
      ["numo_background", "numo_memory"],
      ["auto_assign_on_start", "auto_assign_created"],
      ["smart_fill_created", "smart_fill"],
      ["notif_numo", "smart_fill_created"],
      ["cycles_enabled", "notif_numo"],
      ["haptics", "smart_fill"],
    ];
    const winners = [];
    for (const [a, b] of pairs) {
      const { result } = await update({}, { [a]: "x", [b]: "x" });
      winners.push(result.ok ? "ok" : result.error);
    }
    expect(winners).toEqual([
      "numo_memory must be a boolean.",
      "prompt_copy_auto_start must be a boolean.",
      "numo_memory must be a boolean.",
      "auto_assign_created must be a boolean.",
      "smart_fill must be a boolean.",
      "smart_fill_created must be a boolean.",
      "notif_numo must be a boolean.",
      "smart_fill must be a boolean.",
    ]);
  });
});
