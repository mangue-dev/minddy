import { randomBytes } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { validateAccountTransfer, type AccountTransferDocument } from "@/lib/account-transfer";
import { EncryptedStore } from "./encryption/store";
import { MAX_SCRATCHPAD_LENGTH } from "@/lib/scratchpad";

vi.mock("server-only", () => ({}));

interface Row extends Record<string, unknown> {}

const database = vi.hoisted(() => ({
  rows: {} as Record<string, Row[]>,
  writes: [] as Array<{ table: string; rows: Row[] }>,
  crypto: null as EncryptedStore | null,
}));

function makeQuery(table: string) {
  const filters: Array<(row: Row) => boolean> = [];
  let writeRows: Row[] | null = null;
  let operation = "select";

  const matching = () =>
    (database.rows[table] ?? []).filter((row) => filters.every((filter) => filter(row)));
  const run = () => {
    if (writeRows) {
      if (table === "user_scratchpad") {
        if (operation === "update") {
          writeRows = matching().map((row) => ({ ...row, ...writeRows![0] }));
        } else {
          writeRows = writeRows.map((row) => ({ encryption_version: 0, encrypted_content: null,
            updated_at: "2026-09-23T12:00:00Z", ...row }));
        }
        database.rows[table] = writeRows;
      }
      if (table === "stat_events") database.rows[table] = [...(database.rows[table] ?? []), ...writeRows];
      database.writes.push({ table, rows: writeRows });
      return { data: writeRows, error: null };
    }
    return { data: matching(), error: null };
  };

  const query: Record<string, unknown> = {};
  Object.assign(query, {
    select: () => query,
    order: () => query,
    limit: () => query,
    or: () => query,
    eq: (column: string, value: unknown) => {
      filters.push((row) => row[column] === value);
      return query;
    },
    in: (column: string, values: unknown[]) => {
      filters.push((row) => values.includes(row[column]));
      return query;
    },
    is: (column: string, value: unknown) => {
      filters.push((row) => (row[column] ?? null) === value);
      return query;
    },
    upsert: (rows: Row | Row[]) => {
      writeRows = Array.isArray(rows) ? rows : [rows];
      return query;
    },
    update: (row: Row) => {
      operation = "update";
      writeRows = [row];
      return query;
    },
    insert: (row: Row | Row[]) => {
      operation = "insert";
      writeRows = Array.isArray(row) ? row : [row];
      return query;
    },
    maybeSingle: async () => {
      const result = run();
      return { data: Array.isArray(result.data) ? result.data[0] ?? null : result.data, error: null };
    },
    then: (resolve: (value: unknown) => unknown) => Promise.resolve(run()).then(resolve),
  });
  return query;
}

const rpcCalls = vi.hoisted(() => [] as Array<{ fn: string; args: Record<string, unknown> }>);
const uploads = vi.hoisted(() => [] as Array<{ path: string; options: Record<string, unknown> }>);

const service = {
  from: (table: string) => makeQuery(table),
  rpc: async (fn: string, args: Record<string, unknown>) => {
    rpcCalls.push({ fn, args });
    if (fn === "next_issue_numbers") return { data: 40, error: null };
    return { data: true, error: null };
  },
  storage: {
    from: () => ({
      upload: async (path: string, _bytes: unknown, options: Record<string, unknown>) => {
        uploads.push({ path, options });
        return { error: null };
      },
      getPublicUrl: () => ({ data: { publicUrl: "https://example.test/icon" } }),
    }),
  },
  auth: {
    admin: {
      getUserById: async () => ({ data: { user: { user_metadata: {} } } }),
      updateUserById: async () => ({ error: null }),
    },
  },
};

vi.mock("@/lib/supabase-service", () => ({ getServiceClient: () => service }));
vi.mock("./encryption/registry", () => ({
  getEncryptedStore: () => {
    if (!database.crypto) throw new Error("Test key wrapper unavailable");
    return database.crypto;
  },
  // No data key exists in this fixture, so plain categories are written as is.
  SupabaseKeyRegistry: class { async loadCurrent() { return null; } },
}));

const { ACCOUNT_IMPORT_SECTIONS, AccountImportScopeError, importAccountTransfer } = await import("./account-import");
const { buildAccountExport } = await import("./account-export");

const USER = "11111111-1111-4111-8111-111111111111";
const SOURCE_USER = "22222222-2222-4222-8222-222222222222";
const OWNED_PROJECT = "33333333-3333-4333-8333-333333333333";
const OTHER_PROJECT = "44444444-4444-4444-8444-444444444444";
const OTHER_OWNER = "55555555-5555-4555-8555-555555555555";
const ISSUE = "66666666-6666-4666-8666-666666666666";
const OBJECTIVE = "77777777-7777-4777-8777-777777777777";

function transfer(overrides: Partial<AccountTransferDocument> = {}): AccountTransferDocument {
  return {
    format_version: 4,
    exported_at: "2026-08-25T12:00:00.000Z",
    account: { id: SOURCE_USER },
    owned_projects: [],
    memberships: [],
    issues: [],
    comments: [],
    attachments: [],
    page_files: [],
    pages: [],
    objectives: [],
    categories: [],
    issue_categories: [],
    views: [],
    cycles: [],
    scratchpad: null,
    assistant_conversations: [],
    notifications: [],
    push_devices: [],
    statistics: [],
    billing: null,
    ai_usage: [],
    api_keys: [],
    connected_apps: [],
    git_connections: [],
    git_user_identities: [],
    model_keys: [],
    ...overrides,
  };
}

beforeEach(() => {
  database.rows = {};
  database.writes.length = 0;
  rpcCalls.length = 0;
  uploads.length = 0;
  database.crypto = null;
  vi.stubEnv("MINDDY_CONTENT_ENCRYPTION_ENABLED", "false");
});
afterEach(() => { vi.unstubAllEnvs(); vi.restoreAllMocks(); });

describe("account import tenant isolation", () => {
  it("imports only bounded product metadata into Auth", async () => {
    const write = vi.spyOn(service.auth.admin, "updateUserById");
    await importAccountTransfer(transfer({ account: { id: SOURCE_USER, user_metadata: {
      theme: "dark", locale: "en", numo_default_status: "in_progress", private_notes: "PRIVATE_AUTH_SENTINEL",
      avatar_url: "https://example.test/PRIVATE_AUTH_SENTINEL", smart_fill: { private: "PRIVATE_AUTH_SENTINEL" },
    } } }), USER);
    expect(write).toHaveBeenCalled();
    expect(JSON.stringify(write.mock.calls)).not.toContain("PRIVATE_AUTH_SENTINEL");
    expect(write.mock.calls[0]).toEqual([USER, { user_metadata: { theme: "dark", locale: "en" } }]);
  });

  it("restores current onboarding progress into Auth during an account transfer", async () => {
    const write = vi.spyOn(service.auth.admin, "updateUserById");
    const metadata = {
      onboarding_started: true,
      onboarding_dismissed: false,
      onboarding_version: 2,
      onboarding_steps: ["numo", "mcp"],
    };

    await importAccountTransfer(transfer({ account: { id: SOURCE_USER, user_metadata: metadata } }), USER);

    expect(write).toHaveBeenCalledExactlyOnceWith(USER, { user_metadata: metadata });
  });
  it("restores hidden projects for projects the importer can read and drops the rest (MIN-1124)", async () => {
    database.rows.projects = [{ id: OWNED_PROJECT, owner_id: USER, key: "OLD", name: "Existing",
      automations: [], smart_assign_rules: {} }];
    const unknown = "88888888-8888-4888-8888-888888888888";

    const result = await importAccountTransfer(transfer({
      owned_projects: [{ id: OWNED_PROJECT, key: "NEW", name: "Owned" }],
      hidden_projects: [
        { project_id: OWNED_PROJECT, hidden_at: "2026-08-01T00:00:00Z" },
        { project_id: OTHER_PROJECT },
        { project_id: unknown },
        { project_id: 7 },
      ],
    }), USER);

    const written = database.writes.filter((write) => write.table === "hidden_projects");
    expect(written).toHaveLength(1);
    expect(written[0]?.rows).toEqual([{ user_id: USER, project_id: OWNED_PROJECT }]);
    expect(result.personalData).toBeGreaterThanOrEqual(1);
  });

  it("writes no hidden project when an older export has none", async () => {
    await importAccountTransfer(transfer(), USER);
    expect(database.writes.some((write) => write.table === "hidden_projects")).toBe(false);
  });

  it("rejects a membership that references another tenant's project", async () => {
    database.rows.projects = [{ id: OTHER_PROJECT, owner_id: OTHER_OWNER }];

    await expect(
      importAccountTransfer(
        transfer({ memberships: [{ project_id: OTHER_PROJECT, role: "member" }] }),
        USER,
      ),
    ).rejects.toBeInstanceOf(AccountImportScopeError);
    expect(database.writes).toEqual([]);
  });

  it("performs no writes when a mixed payload contains a foreign reference", async () => {
    database.rows.projects = [{ id: OTHER_PROJECT, owner_id: OTHER_OWNER }];

    await expect(
      importAccountTransfer(
        transfer({
          owned_projects: [{ id: OWNED_PROJECT, key: "OWN", name: "Owned" }],
          memberships: [{ project_id: OTHER_PROJECT, role: "member" }],
        }),
        USER,
      ),
    ).rejects.toBeInstanceOf(AccountImportScopeError);
    expect(database.writes).toEqual([]);
  });

  it("rejects an imported data ID that is already bound to another project", async () => {
    database.rows.projects = [{ id: OWNED_PROJECT, owner_id: USER, key: "OWN" }];
    database.rows.issues = [
      { id: ISSUE, project_id: OTHER_PROJECT, created_by: OTHER_OWNER },
    ];

    await expect(
      importAccountTransfer(
        transfer({
          owned_projects: [{ id: OWNED_PROJECT, key: "OWN", name: "Owned" }],
          issues: [
            {
              id: ISSUE,
              project_id: OWNED_PROJECT,
              number: 1,
              title: "Imported issue",
              created_by: SOURCE_USER,
            },
          ],
        }),
        USER,
      ),
    ).rejects.toBeInstanceOf(AccountImportScopeError);
    expect(database.writes).toEqual([]);
  });

  it("rejects a cross-project reference before importing an otherwise owned graph", async () => {
    await expect(
      importAccountTransfer(
        transfer({
          owned_projects: [
            { id: OWNED_PROJECT, key: "OWN", name: "Owned" },
            { id: OTHER_PROJECT, key: "OTH", name: "Other" },
          ],
          objectives: [
            { id: OBJECTIVE, project_id: OTHER_PROJECT, name: "Foreign objective" },
          ],
          issues: [
            {
              id: ISSUE,
              project_id: OWNED_PROJECT,
              objective_id: OBJECTIVE,
              number: 1,
              title: "Imported issue",
              created_by: SOURCE_USER,
            },
          ],
        }),
        USER,
      ),
    ).rejects.toBeInstanceOf(AccountImportScopeError);
    expect(database.writes).toEqual([]);
  });

  it("accepts an existing same-tenant membership without changing its role", async () => {
    database.rows.projects = [{ id: OTHER_PROJECT, owner_id: OTHER_OWNER }];
    database.rows.project_members = [
      { project_id: OTHER_PROJECT, user_id: USER, role: "member" },
    ];

    const result = await importAccountTransfer(
      transfer({ memberships: [{ project_id: OTHER_PROJECT, role: "owner" }] }),
      USER,
    );

    expect(result.membershipsRestored).toBe(1);
    expect(result.skippedMemberships).toBe(0);
    expect(database.writes).toEqual([]);
    expect(database.rows.project_members[0]?.role).toBe("member");
  });

  it("imports project data when every identifier belongs to the account", async () => {
    database.rows.projects = [{ id: OWNED_PROJECT, owner_id: USER, key: "OLD",
      name: "Existing", automations: [], smart_assign_rules: {} }];

    const result = await importAccountTransfer(
      transfer({
        owned_projects: [{ id: OWNED_PROJECT, key: "NEW", name: "Owned" }],
        issues: [
          {
            id: ISSUE,
            project_id: OWNED_PROJECT,
            number: 1,
            title: "Imported issue",
            created_by: SOURCE_USER,
          },
        ],
      }),
      USER,
    );

    expect(result.projects).toBe(1);
    expect(result.issues).toBe(1);
    expect(database.writes.map((write) => write.table)).toEqual(["projects", "issues"]);
  });

  it("imports Numo defaults for the receiving owner and exports only that account's preferences", async () => {
    await importAccountTransfer(transfer({ numo_preferences: [{ user_id: SOURCE_USER, provider: "openrouter", model: "test/model" }] }), USER);
    expect(database.writes.find((write) => write.table === "user_numo_preferences")?.rows)
      .toEqual([expect.objectContaining({ user_id: USER, provider: "openrouter", model: "test/model" })]);
    database.rows.user_numo_preferences = [
      { user_id: USER, provider: "openrouter", model: "test/model" },
      { user_id: OTHER_OWNER, provider: "anthropic", model: "private-model" },
    ];
    const exported = await buildAccountExport(USER);
    expect(exported.numo_preferences).toEqual([expect.objectContaining({ provider: "openrouter", model: "test/model" })]);
  });
  it("imports the reasoning level with the model, and a preference exported before it had one", async () => {
    await importAccountTransfer(transfer({ numo_preferences: [
      { user_id: SOURCE_USER, provider: "openrouter", model: "test/model", reasoning_level: "high" },
      { user_id: SOURCE_USER, provider: "anthropic", model: null },
    ] }), USER);
    expect(database.writes.filter((write) => write.table === "user_numo_preferences").flatMap((write) => write.rows)).toEqual([
      expect.objectContaining({ provider: "openrouter", reasoning_level: "high" }),
      expect.objectContaining({ provider: "anthropic", reasoning_level: null }),
    ]);
  });
  it("imports each task tier's choice, and spreads an older single choice over every tier (MIN-1097)", async () => {
    await importAccountTransfer(transfer({ numo_preferences: [
      { user_id: SOURCE_USER, provider: "openrouter", model: "std/model", reasoning_level: "medium",
        light_model: "light/model", light_reasoning_level: "low", complex_model: null, complex_reasoning_level: "high" },
      { user_id: SOURCE_USER, provider: "anthropic", model: "claude-one", reasoning_level: "high" },
    ] }), USER);
    expect(database.writes.filter((write) => write.table === "user_numo_preferences").flatMap((write) => write.rows)).toEqual([
      expect.objectContaining({
        provider: "openrouter", model: "std/model", light_model: "light/model", light_reasoning_level: "low",
        complex_model: null, complex_reasoning_level: "high",
      }),
      expect.objectContaining({
        provider: "anthropic", model: "claude-one", light_model: "claude-one", complex_model: "claude-one",
        light_reasoning_level: "high", complex_reasoning_level: "high",
      }),
    ]);
  });
  it("refuses an imported reasoning level that does not exist", async () => {
    await expect(importAccountTransfer(transfer({ numo_preferences: [
      { user_id: SOURCE_USER, provider: "openrouter", model: null, reasoning_level: "extreme" },
    ] }), USER)).rejects.toThrow("Invalid imported Numo preference");
  });
  it("imports personal notes encrypted and exports their plaintext through the repository", async () => {
    vi.spyOn(console, "info").mockImplementation(() => {});
    vi.stubEnv("MINDDY_CONTENT_ENCRYPTION_ENABLED", "true");
    const material = randomBytes(32);
    database.crypto = new EncryptedStore({
      current: async () => ({ version: 1, bytes: Buffer.from(material) }),
      byVersion: async (_scope, version) => ({ version, bytes: Buffer.from(material) }),
    });
    const statistics = [{ kind: "scratchpad_task_completed", occurred_at: "2026-09-23T12:00:00Z",
      project_name: "Private historical project", issue_title: "", task_text: "Private checked task", issue_number: null }];
    const result = await importAccountTransfer(transfer({ scratchpad: { content: "Imported private notes" }, statistics }), USER);
    expect(result.personalData).toBe(2);
    expect(database.rows.user_scratchpad[0]).toMatchObject({ user_id: USER, content: null, encryption_version: 1, rev: 1 });
    expect(JSON.stringify(database.writes)).not.toContain("Imported private notes");
    expect(JSON.stringify(database.writes)).not.toContain("Private historical project");
    expect(JSON.stringify(database.writes)).not.toContain("Private checked task");
    const exported = await buildAccountExport(USER);
    expect(exported.statistics).toEqual(statistics);
    expect(exported.scratchpad).toEqual({
      content: "Imported private notes", updated_at: "2026-09-23T12:00:00Z",
    });
    database.crypto = null;
    await expect(buildAccountExport(USER)).rejects.toThrow("Test key wrapper unavailable");
  });

  it("imports a v3 file while ignoring its retired code-agent sections", async () => {
    const CONVERSATION = "88888888-8888-4888-8888-888888888888";
    const AGENT_NOTIFICATION = "99999999-9999-4999-8999-999999999999";
    const ISSUE_NOTIFICATION = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
    const validated = validateAccountTransfer({
      ...transfer(),
      format_version: 3,
      owned_projects: [{ id: OWNED_PROJECT, owner_id: SOURCE_USER, key: "OLD", name: "Owned" }],
      preferences: { user_id: SOURCE_USER, default_model: "legacy/model", branch_prefix: "agent/" },
      code_agent_conversations: [{
        id: CONVERSATION, project_id: OWNED_PROJECT, title: "Legacy code work",
        turns: [{ id: OBJECTIVE, status: "completed", outcome: "Done" }],
        messages: [{ role: "user", content: "Fix the build", turn_id: OBJECTIVE }],
        contexts: [{ kind: "issue", resource_id: ISSUE, snapshot: {} }],
      }],
      notifications: [
        { id: AGENT_NOTIFICATION, type: "agent_run_completed", agent_conversation_id: CONVERSATION,
          project_id: OWNED_PROJECT, created_at: "2026-08-25T12:00:00.000Z" },
        { id: ISSUE_NOTIFICATION, type: "assigned", agent_conversation_id: null,
          project_id: OWNED_PROJECT, created_at: "2026-08-25T12:00:00.000Z" },
      ],
    });
    expect(validated.ok).toBe(true);
    if (!validated.ok) return;

    const result = await importAccountTransfer(validated.document, USER);

    expect(result.projects).toBe(1);
    expect(database.writes.map((write) => write.table)).toEqual(["projects", "notifications"]);
    expect(database.writes[1].rows).toEqual([expect.objectContaining({ id: ISSUE_NOTIFICATION, user_id: USER })]);
    expect(database.writes[1].rows[0]).not.toHaveProperty("agent_conversation_id");
    expect(JSON.stringify(database.writes)).not.toContain("Legacy code work");
  });

  it("exports the current format without the retired code-agent sections", async () => {
    database.rows.notifications = [{ id: ISSUE, user_id: USER, type: "assigned" }];
    const exported = await buildAccountExport(USER);
    expect(exported.format_version).toBe(4);
    expect(exported).not.toHaveProperty("preferences");
    expect(exported).not.toHaveProperty("code_agent_conversations");
    expect(validateAccountTransfer(JSON.parse(JSON.stringify(exported))).ok).toBe(true);
  });

  it("rejects an oversized imported notebook rather than silently truncating it", async () => {
    await expect(importAccountTransfer(transfer({ scratchpad: { content: "x".repeat(MAX_SCRATCHPAD_LENGTH + 1) } }), USER))
      .rejects.toThrow("exceeds the content limit");
    expect(database.writes).toEqual([]);
  });
});


it("recomputes imported monthly schedules without replaying their expired appointment", async () => {
  await importAccountTransfer(transfer({ owned_projects: [{ id: OWNED_PROJECT, owner_id: SOURCE_USER, key: "OLD", name: "Imported project" }], agent_routines: [{ id: ISSUE, project_id: OWNED_PROJECT, owner_id: SOURCE_USER, title: "Monthly review", prompt: "Review project progress", prompt_mentions: [], base_branch: null, frequency: "monthly", hour: 8, minute: 0, weekdays: [], days_of_month: [1, 15], timezone: "Europe/Paris", enabled: true, next_run_at: "2020-01-01T08:00:00Z" }] }), USER);
  const row = database.writes.find(write => write.table === "agent_routines")!.rows[0];
  expect(row.enabled).toBe(true);
  expect(Date.parse(row.next_run_at as string)).toBeGreaterThan(Date.now());
  expect(row.trigger).toEqual({ type: "schedule" });
});

it("preserves imported database schema and typed entry values for trigger review", async () => {
  const databaseId = OBJECTIVE, entryId = ISSUE, propertyId = OTHER_OWNER;
  await importAccountTransfer(transfer({ owned_projects: [{ id: OWNED_PROJECT, owner_id: SOURCE_USER, key: "OLD", name: "Imported project" }], pages: [{ id: databaseId, project_id: OWNED_PROJECT, title: "Requests", icon: null, content: { type: "doc", content: [] }, database_schema: [{ id: propertyId, type: "people", name: "Reviewer" }], database_title_name: "Request", property_values: {} }, { id: entryId, project_id: OWNED_PROJECT, parent_id: databaseId, title: "Request", icon: null, content: { type: "doc", content: [] }, database_schema: null, database_title_name: null, property_values: { [propertyId]: [SOURCE_USER] } }], agent_routines: [{ id: OTHER_PROJECT, project_id: OWNED_PROJECT, owner_id: SOURCE_USER, title: "Review request", prompt: "Review matching requests", prompt_mentions: [], base_branch: null, timezone: "UTC", enabled: true, trigger: { type: "database", databaseId, conditions: { field: "property", propertyId, operator: "contains", value: SOURCE_USER } } }] }), USER);
  const rows = database.writes.find(write => write.table === "pages")!.rows;
  expect(rows[0].database_schema).toEqual([{ id: propertyId, type: "people", name: "Reviewer" }]);
  expect(rows[1].parent_id).toBe(rows[0].id);
  expect(rows[1].property_values).toEqual({ [propertyId]: [USER] });
  const routine = database.writes.find(write => write.table === "agent_routines")!.rows[0];
  expect(routine.trigger).toMatchObject({ databaseId: rows[0].id, conditions: { propertyId, value: USER } });
  // The fake does not persist imported pages; a missing reference must leave the routine paused.
  expect(routine.enabled).toBe(false);
  expect(routine.next_run_at).toBeNull();
});

describe("account import rights and server-owned fields (MIN-1106)", () => {
  const ATTACHMENT = "88888888-8888-4888-8888-888888888888";
  const COMMENT = "99999999-9999-4999-8999-999999999999";
  const sharedIssue = {
    id: ISSUE,
    project_id: OTHER_PROJECT,
    number: 7,
    title: "Imported issue",
    created_by: SOURCE_USER,
    created_at: "2020-01-01T00:00:00.000Z",
    remote_provider: "github",
    remote_number: 1,
    remote_url: "https://example.test/forged",
  };
  const written = (table: string) =>
    database.writes.filter((write) => write.table === table).flatMap((write) => write.rows);

  function sharedProject(role: string) {
    database.rows.projects = [{ id: OTHER_PROJECT, owner_id: OTHER_OWNER }];
    database.rows.project_members = [
      { project_id: OTHER_PROJECT, user_id: USER, role, can_comment: false },
    ];
  }

  it("refuses issues written into a project where the importer is a reader", async () => {
    sharedProject("reader");
    await expect(
      importAccountTransfer(transfer({ issues: [sharedIssue] }), USER),
    ).rejects.toBeInstanceOf(AccountImportScopeError);
    expect(database.writes).toEqual([]);
  });

  it("refuses routines in a project the importer does not own", async () => {
    sharedProject("member");
    await expect(
      importAccountTransfer(transfer({ agent_routines: [{
        id: COMMENT, project_id: OTHER_PROJECT, name: "Routine",
      }] }), USER),
    ).rejects.toBeInstanceOf(AccountImportScopeError);
    expect(database.writes).toEqual([]);
  });

  it("numbers a member's issue in a shared project and drops forged provenance", async () => {
    sharedProject("member");
    await importAccountTransfer(transfer({
      issues: [sharedIssue],
      comments: [{ id: COMMENT, issue_id: ISSUE, body: "Hi", via_assistant: true, via_mcp: true }],
    }), USER);

    const [issue] = written("issues");
    expect(issue).toMatchObject({ project_id: OTHER_PROJECT, number: 40 });
    expect(issue.created_at).not.toBe(sharedIssue.created_at);
    for (const field of ["remote_provider", "remote_number", "remote_url"]) {
      expect(issue[field] ?? null).toBeNull();
    }
    expect(rpcCalls).toContainEqual({ fn: "next_issue_numbers",
      args: { p_project_id: OTHER_PROJECT, p_count: 1 } });
    const [comment] = written("comments");
    expect(comment).not.toHaveProperty("via_assistant");
    expect(comment).not.toHaveProperty("via_mcp");
  });

  it("stores imported files under a fresh path, never over an existing object", async () => {
    await importAccountTransfer(transfer({
      owned_projects: [{ id: OWNED_PROJECT, key: "OWN", name: "Owned" }],
      issues: [{ id: ISSUE, project_id: OWNED_PROJECT, number: 1, title: "T", created_by: SOURCE_USER }],
      attachments: [{
        id: ATTACHMENT, project_id: OWNED_PROJECT, issue_id: ISSUE, kind: "file",
        file_name: "a.txt", mime_type: "text/plain", size_bytes: 2,
        storage_base64: Buffer.from("hi").toString("base64"),
      }],
    }), USER);

    expect(uploads).toHaveLength(1);
    expect(uploads[0].path).not.toContain(ATTACHMENT);
    expect(uploads[0].path).toMatch(new RegExp(`^projects/${OWNED_PROJECT}/[0-9a-f-]{36}$`));
    expect(uploads[0].options.upsert).toBe(false);
    expect(written("attachments")[0].storage_path).toBe(uploads[0].path);
  });

  it("checks the storage quota before writing anything", async () => {
    vi.spyOn(service, "rpc").mockImplementation(async (fn: string) =>
      ({ data: fn === "account_storage_quota_allows" ? false : true, error: null }));
    const { AccountImportQuotaError } = await import("./account-import");
    await expect(importAccountTransfer(transfer({
      owned_projects: [{ id: OWNED_PROJECT, key: "OWN", name: "Owned" }],
      issues: [{ id: ISSUE, project_id: OWNED_PROJECT, number: 1, title: "T", created_by: SOURCE_USER }],
      attachments: [{
        id: ATTACHMENT, project_id: OWNED_PROJECT, issue_id: ISSUE, kind: "file",
        file_name: "a.txt", mime_type: "text/plain", size_bytes: 2,
        storage_base64: Buffer.from("hi").toString("base64"),
      }],
    }), USER)).rejects.toBeInstanceOf(AccountImportQuotaError);
    expect(database.writes).toEqual([]);
  });

  it("never imports the usage ledger", async () => {
    await importAccountTransfer(transfer({
      ai_usage: [{ feature: "numo", model: "m", total_tokens: 10, created_at: "2026-01-01T00:00:00Z" }],
    }), USER);
    expect(written("ai_usage")).toEqual([]);
  });

  it("keeps the key of a project the archive updates in place", async () => {
    database.rows.projects = [{ id: OWNED_PROJECT, owner_id: USER, key: "MIN",
      name: "Existing", automations: [], smart_assign_rules: {} }];
    await importAccountTransfer(transfer({
      owned_projects: [{ id: OWNED_PROJECT, key: "MIN", name: "Owned" }],
    }), USER);
    expect(written("projects")[0].key).toBe("MIN");
  });
});

describe("account import write order (frozen before the per-section split, MIN-1127)", () => {
  const id = (n: number) => `aaaaaaaa-aaaa-4aaa-8aaa-${String(n).padStart(12, "0")}`;

  it("writes every restorable section once, in a fixed order, and counts them", async () => {
    vi.spyOn(console, "info").mockImplementation(() => {});
    database.rows.projects = [
      { id: OWNED_PROJECT, owner_id: USER, key: "OLD", name: "Existing", automations: [], smart_assign_rules: {} },
      { id: OTHER_PROJECT, owner_id: OTHER_OWNER },
    ];
    database.rows.project_members = [{ project_id: OTHER_PROJECT, user_id: USER, role: "member" }];
    const result = await importAccountTransfer(transfer({
      account: { id: SOURCE_USER, user_metadata: { theme: "dark" } },
      owned_projects: [{ id: OWNED_PROJECT, key: "NEW", name: "Owned" }],
      memberships: [{ project_id: OTHER_PROJECT, role: "member" }],
      hidden_projects: [{ project_id: OWNED_PROJECT }],
      objectives: [{ id: OBJECTIVE, project_id: OWNED_PROJECT, name: "Goal" }],
      categories: [{ id: id(1), project_id: OWNED_PROJECT, name: "Bug", color: "red", position: 1 }],
      cycles: [{ id: id(2), start_date: "2026-01-01", end_date: "2026-01-07" }],
      issues: [{ id: ISSUE, project_id: OWNED_PROJECT, number: 1, title: "Issue", created_by: SOURCE_USER }],
      issue_categories: [{ issue_id: ISSUE, category_id: id(1) }],
      pages: [{ id: id(3), project_id: OWNED_PROJECT, title: "Page", content: {} }],
      page_files: [{ id: id(4), project_id: OWNED_PROJECT, page_id: id(3), file_name: "a.txt",
        mime_type: "text/plain", size_bytes: 1, storage_base64: "eA==" }],
      comments: [{ id: id(5), issue_id: ISSUE, body: "Hi" }],
      attachments: [{ id: id(6), project_id: OWNED_PROJECT, issue_id: ISSUE, kind: "link", url: "https://example.test" }],
      numo_preferences: [{ provider: "openrouter", model: "test/model" }],
      decision_preferences: [{ engine: null, provider: null, model: null, model_engine: null }],
      scratchpad: { content: "notes" },
      views: [{ id: id(7), name: "View", filters: {}, display: {} }],
      agent_routines: [{ id: id(8), project_id: OWNED_PROJECT, title: "R", prompt: "p", prompt_mentions: [],
        trigger: { type: "schedule" }, enabled: false }],
      assistant_conversations: [{ id: id(9), project_id: OWNED_PROJECT, title: "Chat",
        messages: [{ role: "user", content: "hello" }, { role: "assistant", content: "hi" }] }],
      notifications: [{ id: id(10), project_id: OWNED_PROJECT, type: "mention", issue_id: ISSUE }],
      statistics: [{ kind: "issue_created", occurred_at: "2026-09-23T12:00:00Z" }],
    }), USER);

    const writes = database.writes.map((write) => `${write.table} x${write.rows.length}`);
    await expect(JSON.stringify({ result, writes, rpc: rpcCalls.map((call) => call.fn),
      uploads: uploads.length }, null, 2) + "\n")
      .toMatchFileSnapshot("./__snapshots__/account-import-write-order.json");
  });
});

describe("account import sections", () => {
  it("restores exactly the sections the data manifest marks as read back by the import", async () => {
    const { ACCOUNT_TABLE_DISPOSITIONS } = await import("@/lib/account-data-manifest");
    const { ACCOUNT_TRANSFER_SECTIONS } = await import("@/lib/account-transfer");
    const handled = ACCOUNT_IMPORT_SECTIONS.map(({ section }) => section);
    expect(new Set(handled).size).toBe(handled.length);
    for (const section of handled) expect(ACCOUNT_TRANSFER_SECTIONS, section).toHaveProperty(section);

    const dispositions = Object.values(ACCOUNT_TABLE_DISPOSITIONS);
    for (const disposition of dispositions) {
      if (disposition.kind === "exported") expect(handled, disposition.section).toContain(disposition.section);
      if (disposition.kind === "export-only") expect(handled, disposition.section).not.toContain(disposition.section);
    }
  });
});
