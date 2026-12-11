import { describe, expect, it } from "vitest";
import policy from "@/lib/server/encryption/data-policy.json";
import {
  ACCOUNT_EXPORT_SECTIONS,
  ACCOUNT_TABLE_DISPOSITIONS,
  UNRECORDED_EXCLUSION_REASON,
} from "@/lib/account-data-manifest";

type Policy = Record<string, { scope: { kind?: string; choices?: Array<{ kind: string }> } }>;

const tables = policy as unknown as Policy;
const userScoped = Object.keys(tables).filter((table) => {
  const { scope } = tables[table];
  return scope.kind === "user" || scope.choices?.some((choice) => choice.kind === "user");
});

describe("account data manifest", () => {
  it("classifies every user-scoped table of the data policy, and only those", () => {
    expect(Object.keys(ACCOUNT_TABLE_DISPOSITIONS).sort()).toEqual([...userScoped].sort());
  });

  it("reads every section from tables the policy knows", () => {
    for (const [section, sectionTables] of Object.entries(ACCOUNT_EXPORT_SECTIONS)) {
      for (const table of sectionTables) {
        expect(tables, `${section} reads ${table}`).toHaveProperty(table);
      }
    }
  });

  it("points every exported table at a section that reads it", () => {
    for (const [table, disposition] of Object.entries(ACCOUNT_TABLE_DISPOSITIONS)) {
      if (disposition.kind === "excluded") continue;
      expect(ACCOUNT_EXPORT_SECTIONS[disposition.section], `${table} -> ${disposition.section}`).toContain(table);
    }
  });

  it("records why a table is excluded, except for the tables listed when the manifest was written", () => {
    // These exclusions predate the manifest and nobody has recorded why yet
    // (MIN-1127). A table added later must state its reason.
    const unrecorded = Object.entries(ACCOUNT_TABLE_DISPOSITIONS)
      .filter(([, disposition]) => disposition.kind === "excluded" && disposition.reason === UNRECORDED_EXCLUSION_REASON)
      .map(([table]) => table)
      .sort();
    expect(unrecorded).toEqual([
      "agent_quota_resets", "app_tabs", "assistant_active_conversation", "demo_forge_repositories",
      "feedback_sessions", "feedback_votes", "numo_conversation_state", "numo_event_batches",
      "numo_notes", "numo_surface_events", "numo_urgent_note_claims", "numo_wakes", "page_viewers",
      "project_drafts", "rich_documents", "user_ai_capability_assignments", "user_avatars",
      "user_realtime_generations",
    ]);
    for (const [table, disposition] of Object.entries(ACCOUNT_TABLE_DISPOSITIONS)) {
      if (disposition.kind === "excluded") expect(disposition.reason.length, table).toBeGreaterThan(10);
    }
  });
});
