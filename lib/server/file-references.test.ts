import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import type { SupabaseClient } from "@supabase/supabase-js";

const { indexFileReferences, uploadPathsInText, INDEX_ROW_BUDGET } = await import("./file-references");

/**
 * MIN-1044: the library lists files that have no row, from an index built by
 * reading the texts and messages that cite them. These tests run the indexer
 * against an in-memory database of plaintext rows (the decoders pass legacy
 * rows through after validating them).
 */

const PROJECT = "07b14964-0def-4941-8ddf-686572d6345d";
const OTHER_PROJECT = "1c0f0a52-7c8f-4d55-9b0e-2f6a2f1f6f10";
const OWNER = "5ad9b962-93e7-4a7c-a44b-f4925484ba93";
const IMAGE = "11111111-1111-4111-8111-111111111111";
const SECOND = "22222222-2222-4222-8222-222222222222";
const CHAT = "33333333-3333-4333-8333-333333333333";
const PASTED = "44444444-4444-4444-8444-444444444444";
const WRITTEN = "55555555-5555-4555-8555-555555555555";

const src = (path: string) => `/api/attachments/file?path=${encodeURIComponent(path)}`;
const NOW = new Date("2026-11-30T12:00:00.000Z");
const EARLIER = "2026-11-01T09:00:00+00:00";

type Row = Record<string, unknown>;

const KEYS: Record<string, string[]> = {
  file_references: ["source_kind", "source_id", "storage_path"],
  file_reference_cursors: ["source_kind", "scope_id"],
};

function database(tables: Record<string, Row[]>, failing?: string) {
  const reads: string[] = [];
  const table = (name: string) => (tables[name] ??= []);
  const client = {
    from: (name: string) => {
      const filters: ((row: Row) => boolean)[] = [];
      const orders: string[] = [];
      let range: [number, number] = [0, Infinity];
      let remove = false;
      const query = {
        select: () => query,
        delete: () => { remove = true; return query; },
        order: (column: string) => { orders.push(column); return query; },
        eq: (column: string, value: unknown) => {
          filters.push((row) => row[column] === value);
          return query;
        },
        in: (column: string, values: unknown[]) => {
          filters.push((row) => values.includes(row[column]));
          return query;
        },
        gt: (column: string, value: string) => {
          filters.push((row) => Date.parse(row[column] as string) > Date.parse(value));
          return query;
        },
        range: (from: number, to: number) => { range = [from, to]; return query; },
        upsert: (input: Row | Row[], options: { onConflict: string; ignoreDuplicates?: boolean }) => {
          const keys = KEYS[name];
          for (const row of Array.isArray(input) ? input : [input]) {
            const index = table(name).findIndex((existing) => keys.every((key) => existing[key] === row[key]));
            if (index === -1) table(name).push({ ...row });
            else if (!options.ignoreDuplicates) table(name)[index] = { ...table(name)[index], ...row };
          }
          return Promise.resolve({ error: null });
        },
        then: (resolve: (value: unknown) => void) => {
          if (name === failing) return resolve({ data: null, error: { message: "boom" } });
          const matches = (row: Row) => filters.every((filter) => filter(row));
          if (remove) {
            tables[name] = table(name).filter((row) => !matches(row));
            return resolve({ data: null, error: null });
          }
          reads.push(name);
          const rows = table(name).filter(matches).sort((a, b) => {
            for (const column of orders) {
              const order = String(a[column]).localeCompare(String(b[column]));
              if (order !== 0) return order;
            }
            return 0;
          });
          resolve({ data: rows.slice(range[0], range[1] + 1), error: null });
        },
      };
      return query;
    },
  } as unknown as SupabaseClient;
  return { client, reads, tables };
}

const issue = (description: string, extra: Row = {}) => ({
  id: crypto.randomUUID(), project_id: PROJECT, title: "Ticket", description, plan: null,
  remote_url: null, automation_override: null, updated_at: EARLIER, ...extra,
});

const references = (db: ReturnType<typeof database>) =>
  (db.tables.file_references ?? []).map((row) => `${row.source_kind}:${row.storage_path}`).sort();

describe("uploadPathsInText", () => {
  it("reads the object behind an attachment address, encoded or not", () => {
    expect(uploadPathsInText({
      description: `![a](${src(`projects/${PROJECT}/${IMAGE}`)})`,
      nested: [{ src: `/api/attachments/file?path=chat/${OWNER}/${CHAT.toUpperCase()}` }],
    })).toEqual([`projects/${PROJECT}/${IMAGE}`, `chat/${OWNER}/${CHAT}`]);
  });

  it("finds the path behind other parameters", () => {
    expect(uploadPathsInText(`/api/attachments/file?download=1&path=projects/${PROJECT}/${IMAGE}`))
      .toEqual([`projects/${PROJECT}/${IMAGE}`]);
  });

  it("ignores a bare id, a page file and a historical named object", () => {
    expect(uploadPathsInText([
      `see ${IMAGE}`,
      `/api/projects/${PROJECT}/pages/files/${IMAGE}`,
      src(`projects/${PROJECT}/pages/${SECOND}/${IMAGE}`),
      src(`projects/${PROJECT}/${IMAGE}/report.pdf`),
    ])).toEqual([]);
  });
});

describe("indexFileReferences", () => {
  it("indexes an image written into a description, with its scope and source", async () => {
    const ticket = issue(`Before ![shot](${src(`projects/${PROJECT}/${IMAGE}`)})`);
    const db = database({ issues: [ticket] });

    expect(await indexFileReferences(db.client, { projectIds: [PROJECT] }, { now: NOW })).toBe(true);
    expect(db.tables.file_references).toEqual([{
      storage_path: `projects/${PROJECT}/${IMAGE}`, origin: "inline", mime_type: null,
      object_project_id: PROJECT, object_owner_id: null,
      source_kind: "issue", source_id: ticket.id, source_project_id: PROJECT,
    }]);
  });

  it("gives one object a line per element that cites it", async () => {
    const image = src(`projects/${PROJECT}/${IMAGE}`);
    const db = database({ issues: [issue(image), issue(image)] });
    await indexFileReferences(db.client, { projectIds: [PROJECT] }, { now: NOW });
    expect(db.tables.file_references).toHaveLength(2);
  });

  it("drops a reference once the text no longer cites the object", async () => {
    const ticket = issue(`${src(`projects/${PROJECT}/${IMAGE}`)} ${src(`projects/${PROJECT}/${SECOND}`)}`);
    const db = database({ issues: [ticket] });
    await indexFileReferences(db.client, { projectIds: [PROJECT] }, { now: NOW });
    expect(db.tables.file_references).toHaveLength(2);

    ticket.description = src(`projects/${PROJECT}/${SECOND}`);
    ticket.updated_at = "2026-11-30T12:30:00+00:00";
    await indexFileReferences(db.client, { projectIds: [PROJECT] },
      { now: new Date("2026-11-30T13:00:00.000Z") });
    expect(references(db)).toEqual([`issue:projects/${PROJECT}/${SECOND}`]);
  });

  it("does not read again what a previous pass covered", async () => {
    const db = database({ issues: [issue(src(`projects/${PROJECT}/${IMAGE}`))] });
    await indexFileReferences(db.client, { projectIds: [PROJECT] }, { now: NOW });
    // Removed behind the indexer's back: an unchanged row is not reread.
    db.tables.file_references = [];
    await indexFileReferences(db.client, { projectIds: [PROJECT] },
      { now: new Date("2026-11-30T13:00:00.000Z") });
    expect(db.tables.file_references).toEqual([]);
  });

  it("reads a project it never read from the start, beside projects already read", async () => {
    const db = database({ issues: [issue(src(`projects/${PROJECT}/${IMAGE}`))] });
    await indexFileReferences(db.client, { projectIds: [PROJECT] }, { now: NOW });
    db.tables.issues.push(issue(src(`projects/${OTHER_PROJECT}/${SECOND}`), { project_id: OTHER_PROJECT }));
    await indexFileReferences(db.client, { projectIds: [PROJECT, OTHER_PROJECT] },
      { now: new Date("2026-11-30T13:00:00.000Z") });
    expect(references(db)).toEqual([
      `issue:projects/${PROJECT}/${IMAGE}`, `issue:projects/${OTHER_PROJECT}/${SECOND}`,
    ]);
  });

  it("stops at the row budget and resumes without losing rows that share a timestamp", async () => {
    // A bulk import stamps every row with the same time.
    const rows = Array.from({ length: INDEX_ROW_BUDGET + 50 }, (_, index) =>
      issue(src(`projects/${PROJECT}/${crypto.randomUUID()}`), { title: `Ticket ${index}` }));
    const late = issue(src(`projects/${PROJECT}/${IMAGE}`), { updated_at: "2026-11-02T09:00:00+00:00" });
    const db = database({ issues: [...rows, late] });

    expect(await indexFileReferences(db.client, { projectIds: [PROJECT] }, { now: NOW })).toBe(false);
    expect(db.tables.file_references).toHaveLength(INDEX_ROW_BUDGET + 50);
    expect(await indexFileReferences(db.client, { projectIds: [PROJECT] }, { now: NOW })).toBe(true);
    expect(db.tables.file_references).toHaveLength(INDEX_ROW_BUDGET + 51);
  });

  it("indexes the notebook under its owner", async () => {
    const db = database({
      user_scratchpad: [{ user_id: OWNER, content: `![n](${src(`chat/${OWNER}/${CHAT}`)})`, updated_at: EARLIER }],
    });
    await indexFileReferences(db.client, { projectIds: [], userId: OWNER }, { now: NOW });
    expect(db.tables.file_references).toEqual([{
      storage_path: `chat/${OWNER}/${CHAT}`, origin: "inline", mime_type: null,
      object_project_id: null, object_owner_id: OWNER,
      source_kind: "scratchpad", source_id: OWNER, source_project_id: null,
    }]);
  });

  it("indexes the files sent to Numo and written by it, but not pasted text", async () => {
    const written = JSON.stringify({ attachment_id: `numo:${WRITTEN}`, file_name: "plan.md",
      format: "md", mime_type: "text/markdown", size_bytes: 12, storage_path: `chat/${OWNER}/${WRITTEN}` });
    const db = database({
      conversations: [{ id: "c1", user_id: OWNER }],
      assistant_messages: [
        { id: "9c4f7a10-0000-4000-8000-000000000001", conversation_id: "c1", role: "user",
          content: "look", created_at: EARLIER, metadata: { attachments: [
            { storage_path: `chat/${OWNER}/${CHAT}`, file_name: "shot.png", mime_type: "image/png", size_bytes: 3 },
            { storage_path: `chat/${OWNER}/${PASTED}`, file_name: "pasted.txt", mime_type: "text/plain",
              size_bytes: 9, pasted: true },
          ] } },
        { id: "9c4f7a10-0000-4000-8000-000000000002", conversation_id: "c1", role: "tool",
          tool_name: "create_file", content: written, tool_calls: null, context: null,
          metadata: {}, created_at: EARLIER },
        // Another tool's result naming an object is not a file of the conversation.
        { id: "9c4f7a10-0000-4000-8000-000000000003", conversation_id: "c1", role: "tool",
          tool_name: "get_issue", content: written.replace(WRITTEN, PASTED), tool_calls: null,
          context: null, metadata: {}, created_at: EARLIER },
      ],
    });
    await indexFileReferences(db.client, { projectIds: [], userId: OWNER }, { now: NOW });
    expect((db.tables.file_references ?? []).map((row) => [row.storage_path, row.origin, row.mime_type]).sort())
      .toEqual([
        [`chat/${OWNER}/${CHAT}`, "numo_upload", "image/png"],
        [`chat/${OWNER}/${WRITTEN}`, "numo_generated", "text/markdown"],
      ]);
  });

  it("does not index a chat file under another account's prefix", async () => {
    const stranger = "9a429df6-36a4-479a-8643-b0a881b81087";
    const db = database({
      conversations: [{ id: "c1", user_id: OWNER }],
      assistant_messages: [{ id: "9c4f7a10-0000-4000-8000-000000000004", conversation_id: "c1",
        role: "user", content: "x", created_at: EARLIER,
        metadata: { attachments: [{ storage_path: `chat/${stranger}/${CHAT}`, mime_type: "image/png" }] } }],
    });
    await indexFileReferences(db.client, { projectIds: [], userId: OWNER }, { now: NOW });
    expect(db.tables.file_references ?? []).toEqual([]);
  });

  it("reads nothing outside the given projects and account", async () => {
    const db = database({
      issues: [issue(src(`projects/${OTHER_PROJECT}/${IMAGE}`), { project_id: OTHER_PROJECT })],
      user_scratchpad: [{ user_id: OWNER, content: src(`chat/${OWNER}/${CHAT}`), updated_at: EARLIER }],
    });
    await indexFileReferences(db.client, { projectIds: [PROJECT] }, { now: NOW });
    expect(db.tables.file_references ?? []).toEqual([]);
    expect(db.reads).not.toContain("user_scratchpad");
    expect(db.reads).not.toContain("conversations");
  });

  it("throws when a source cannot be read and leaves its cursor in place", async () => {
    const db = database({ issues: [issue(src(`projects/${PROJECT}/${IMAGE}`))] }, "objectives");
    await expect(indexFileReferences(db.client, { projectIds: [PROJECT] }, { now: NOW })).rejects.toThrow(/boom/);
    expect((db.tables.file_reference_cursors ?? []).map((row) => row.source_kind)).toEqual(["issue"]);
  });
});
