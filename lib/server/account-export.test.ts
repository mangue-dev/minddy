import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

/** A query builder over empty tables: every read resolves to no rows. */
function emptyQuery() {
  const query: Record<string, unknown> = {};
  const chain = () => query;
  for (const name of ["select", "order", "limit", "or", "eq", "in", "is", "not", "neq", "gte", "lte", "gt", "lt", "range"]) {
    query[name] = chain;
  }
  query.maybeSingle = async () => ({ data: null, error: null });
  query.single = async () => ({ data: null, error: null });
  query.then = (resolve: (value: unknown) => unknown) => Promise.resolve({ data: [], error: null }).then(resolve);
  return query;
}

const service = {
  from: () => emptyQuery(),
  rpc: async () => ({ data: [], error: null }),
  auth: {
    admin: {
      getUserById: async (id: string) =>
        id === "missing"
          ? { data: { user: null }, error: null }
          : { data: { user: { id, email: "u@example.test", user_metadata: {}, app_metadata: {}, created_at: "2026-01-01T00:00:00Z" } }, error: null },
    },
  },
  storage: { from: () => ({ download: async () => ({ data: null, error: null }) }) },
};

vi.mock("@/lib/supabase-service", () => ({ getServiceClient: () => service }));

const { buildAccountExport } = await import("./account-export");
const { ACCOUNT_EXPORT_ENVELOPE_FIELDS, ACCOUNT_EXPORT_SECTIONS } = await import("@/lib/account-data-manifest");

const USER = "11111111-1111-4111-8111-111111111111";

describe("buildAccountExport", () => {
  it("writes exactly the sections of the published transfer format", async () => {
    const exported = await buildAccountExport(USER);
    expect(Object.keys(exported).sort()).toEqual([
      "account", "agent_routines", "ai_usage", "api_keys", "assistant_conversations",
      "attachments", "billing", "categories", "comments", "connected_apps", "cycles",
      "decision_preferences", "exported_at", "format_version", "git_connections",
      "git_user_identities", "hidden_projects", "issue_categories", "issues", "memberships",
      "model_keys", "notifications", "numo_home_briefs", "numo_journal_entries",
      "numo_memories", "numo_preferences", "numo_watches", "objectives", "owned_projects",
      "page_files", "pages", "push_devices", "readme", "scratchpad", "statistics",
      "transfer_format", "transfer_version", "views",
    ]);
  });

  it("writes the sections the account data manifest declares", async () => {
    const exported = await buildAccountExport(USER);
    expect(Object.keys(exported).sort()).toEqual(
      [...Object.keys(ACCOUNT_EXPORT_SECTIONS), ...ACCOUNT_EXPORT_ENVELOPE_FIELDS].sort(),
    );
  });

  it("explains every section of the file in its readme, in English (MIN-1124)", async () => {
    const { readme } = await buildAccountExport(USER);
    const missing = Object.keys(ACCOUNT_EXPORT_SECTIONS).filter((section) => !readme[section]);
    expect(missing).toEqual([]);
    expect(Object.keys(readme).filter((key) =>
      !(key in ACCOUNT_EXPORT_SECTIONS) && !["about", "secrets", "contact"].includes(key))).toEqual([]);
    for (const [key, text] of Object.entries(readme)) {
      expect(text, key).not.toMatch(/[àâçéèêëîïôûùüœ]|\b(vous|votre|les|des|une)\b/i);
    }
  });

  it("reports a missing account with an error the route logs and never shows", async () => {
    await expect(buildAccountExport("missing")).rejects.toThrow("Account not found");
  });
});
