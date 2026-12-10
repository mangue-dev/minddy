import { describe, expect, it } from "vitest";

import { ACCOUNT_EXPORT_SECTIONS } from "@/lib/account-data-manifest";
import {
  ACCOUNT_TRANSFER_FORMAT,
  ACCOUNT_TRANSFER_SECTIONS,
  ACCOUNT_TRANSFER_VERSION,
  CURRENT_ACCOUNT_EXPORT_VERSION,
  RETIRED_ACCOUNT_TRANSFER_SECTIONS,
  validateAccountTransfer,
} from "@/lib/account-transfer";

const emptyDocument = {
  format_version: 2,
  exported_at: "2026-08-20T00:00:00.000Z",
  account: { id: "source-user" },
  preferences: null,
  owned_projects: [],
  memberships: [],
  issues: [],
  comments: [],
  attachments: [],
  page_files: [],
  pages: [],
  objectives: [],
  views: [],
  cycles: [],
  scratchpad: null,
  assistant_conversations: [],
  code_agent_conversations: [],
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
};

describe("account transfer compatibility", () => {
  it("retains personal Numo defaults and rejects malformed preference arrays", () => {
    const rows = [{ provider: "openrouter", model: "test/model" }];
    const result = validateAccountTransfer({ ...emptyDocument, numo_preferences: rows });
    expect(result.ok && result.document.numo_preferences).toEqual(rows);
    expect(validateAccountTransfer({ ...emptyDocument, numo_preferences: "bad" }))
      .toMatchObject({ ok: false, field: "numo_preferences" });
  });
  it("accepts legacy v2 exports and normalizes the current envelope", () => {
    const result = validateAccountTransfer(emptyDocument);

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.document.transfer_format).toBe(ACCOUNT_TRANSFER_FORMAT);
    expect(result.document.transfer_version).toBe(ACCOUNT_TRANSFER_VERSION);
    expect(result.document.categories).toEqual([]);
    expect(result.document.issue_categories).toEqual([]);
  });

  it("normalizes the collections added after v2 for legacy exports", () => {
    const result = validateAccountTransfer(emptyDocument);

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.document.agent_routines).toEqual([]);
    expect(result.document.numo_preferences).toEqual([]);
  });

  it("accepts the explicit current transfer envelope without the retired sections", () => {
    const { preferences: _preferences, code_agent_conversations: _code, ...current } =
      emptyDocument;
    const result = validateAccountTransfer({
      ...current,
      format_version: CURRENT_ACCOUNT_EXPORT_VERSION,
      transfer_format: ACCOUNT_TRANSFER_FORMAT,
      transfer_version: ACCOUNT_TRANSFER_VERSION,
      categories: [],
      issue_categories: [],
    });

    expect(result.ok).toBe(true);
  });

  it("accepts a v3 file with code-agent sections and leaves them out of the document", () => {
    const result = validateAccountTransfer({
      ...emptyDocument,
      format_version: 3,
      preferences: { default_model: "legacy/model", branch_prefix: "agent/" },
      code_agent_conversations: [{ id: "conversation", turns: [], messages: [] }],
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    for (const section of RETIRED_ACCOUNT_TRANSFER_SECTIONS) {
      expect(result.document).not.toHaveProperty(section);
    }
  });

  it("accepts a v4 file with palette bookmarks and leaves them out of the document", () => {
    const result = validateAccountTransfer({
      ...emptyDocument,
      format_version: CURRENT_ACCOUNT_EXPORT_VERSION,
      saved_views: [{ id: "bookmark", name: "Mine", href: "/all?assignee=me" }],
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.document).not.toHaveProperty("saved_views");
  });

  it("ignores malformed retired sections instead of rejecting the file", () => {
    expect(validateAccountTransfer({
      ...emptyDocument,
      format_version: 3,
      preferences: "legacy",
      code_agent_conversations: "legacy",
      saved_views: "legacy",
    })).toMatchObject({ ok: true });
  });

  it("rejects unknown versions and malformed collections", () => {
    expect(validateAccountTransfer({ ...emptyDocument, format_version: 99 })).toMatchObject({
      ok: false,
      error: "unsupportedVersion",
    });
    expect(validateAccountTransfer({ ...emptyDocument, format_version: 1 })).toMatchObject({
      ok: false,
      error: "unsupportedVersion",
      field: "format_version",
    });
    expect(validateAccountTransfer({ ...emptyDocument, issues: "not-an-array" })).toMatchObject({
      ok: false,
      error: "missingField",
      field: "issues",
    });
  });

  it.each([2, 3, CURRENT_ACCOUNT_EXPORT_VERSION])(
    "accepts hidden projects as optional and defaults them to none (format v%s)",
    (version) => {
      const old = validateAccountTransfer({ ...emptyDocument, format_version: version });
      expect(old).toMatchObject({ ok: true, document: { hidden_projects: [] } });

      const rows = [{ project_id: "p1", hidden_at: "2026-08-01T00:00:00Z" }];
      expect(validateAccountTransfer({ ...emptyDocument, format_version: version, hidden_projects: rows }))
        .toMatchObject({ ok: true, document: { hidden_projects: rows } });
    },
  );

  it("rejects malformed hidden projects", () => {
    expect(validateAccountTransfer({ ...emptyDocument, hidden_projects: "p1" }))
      .toMatchObject({ ok: false, error: "invalidField", field: "hidden_projects" });
    expect(validateAccountTransfer({ ...emptyDocument, hidden_projects: ["p1"] }))
      .toMatchObject({ ok: false, error: "invalidField", field: "hidden_projects" });
  });
});

/**
 * Frozen wire contract: the validated output of one fixture per supported
 * format version, and the verdict for every malformed section. The snapshots
 * change only when the published transfer format changes.
 */
const SECTION_ROW = { id: "row-1", note: "kept as is" };
const ARRAY_SECTIONS = [
  "owned_projects", "memberships", "issues", "comments", "attachments", "page_files", "pages",
  "objectives", "views", "cycles", "assistant_conversations", "notifications", "push_devices",
  "statistics", "ai_usage", "api_keys", "connected_apps", "git_connections",
  "git_user_identities", "model_keys",
];
const OPTIONAL_ARRAY_SECTIONS = [
  "categories", "issue_categories", "agent_routines", "numo_preferences",
  "decision_preferences", "numo_memories", "hidden_projects",
];

function fullDocument(version: number) {
  const document: Record<string, unknown> = {
    format_version: version,
    exported_at: "2026-08-20T00:00:00.000Z",
    readme: { about: "fixture" },
    account: { id: "source-user" },
    scratchpad: { content: "notes", updated_at: "2026-08-01T00:00:00Z" },
    billing: { stripe_plan_id: "plan" },
  };
  for (const section of [...ARRAY_SECTIONS, ...OPTIONAL_ARRAY_SECTIONS]) {
    document[section] = [{ ...SECTION_ROW, section }];
  }
  return document;
}

describe("account transfer wire contract", () => {
  it("normalizes a v2 file that has only the sections of that version", async () => {
    await expect(JSON.stringify(validateAccountTransfer(emptyDocument), null, 2) + "\n")
      .toMatchFileSnapshot("./__snapshots__/account-transfer-v2.json");
  });

  it("normalizes a v3 file with every section and the retired ones", async () => {
    const input = {
      ...fullDocument(3),
      preferences: { default_model: "legacy/model" },
      code_agent_conversations: [{ id: "c" }],
    };
    await expect(JSON.stringify(validateAccountTransfer(input), null, 2) + "\n")
      .toMatchFileSnapshot("./__snapshots__/account-transfer-v3.json");
  });

  it("normalizes a v4 file with every section", async () => {
    const input = { ...fullDocument(4), transfer_format: ACCOUNT_TRANSFER_FORMAT, transfer_version: 1,
      saved_views: [{ id: "bookmark" }] };
    await expect(JSON.stringify(validateAccountTransfer(input), null, 2) + "\n")
      .toMatchFileSnapshot("./__snapshots__/account-transfer-v4.json");
  });

  it("names the first missing or malformed section", () => {
    const verdicts: Record<string, unknown> = {};
    for (const section of ARRAY_SECTIONS) {
      const { [section]: _dropped, ...without } = fullDocument(4);
      verdicts[`${section}:missing`] = validateAccountTransfer(without);
      verdicts[`${section}:rows`] = validateAccountTransfer({ ...fullDocument(4), [section]: ["x"] });
    }
    for (const section of OPTIONAL_ARRAY_SECTIONS) {
      verdicts[`${section}:string`] = validateAccountTransfer({ ...fullDocument(4), [section]: "x" });
      verdicts[`${section}:rows`] = validateAccountTransfer({ ...fullDocument(4), [section]: [1] });
    }
    for (const section of ["scratchpad", "billing"]) {
      verdicts[`${section}:array`] = validateAccountTransfer({ ...fullDocument(4), [section]: [] });
    }
    verdicts.readme = validateAccountTransfer({ ...fullDocument(4), readme: { about: 1 } });
    verdicts.account = validateAccountTransfer({ ...fullDocument(4), account: [] });
    verdicts.exported_at = validateAccountTransfer({ ...fullDocument(4), exported_at: 1 });
    verdicts.transfer_format = validateAccountTransfer({ ...fullDocument(4), transfer_format: "x" });
    verdicts.transfer_version = validateAccountTransfer({ ...fullDocument(4), transfer_version: 2 });
    verdicts.not_object = validateAccountTransfer([]);
    return expect(JSON.stringify(verdicts, null, 2) + "\n")
      .toMatchFileSnapshot("./__snapshots__/account-transfer-verdicts.json");
  });
});

describe("account transfer section table", () => {
  it("lists the same sections as the account data manifest, in the same order", () => {
    expect(Object.keys(ACCOUNT_TRANSFER_SECTIONS)).toEqual(Object.keys(ACCOUNT_EXPORT_SECTIONS));
  });
});
