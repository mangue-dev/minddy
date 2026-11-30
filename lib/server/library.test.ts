import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import type { SupabaseClient } from "@supabase/supabase-js";
import type { MentionRef } from "./mention-access";

/**
 * MIN-1044: the library merges ticket resources, page files and the indexed
 * objects without a row, and shows each file only with the locations its
 * reader may open. These tests run the reader against an in-memory database.
 * Two neighbors are replaced: the indexer (covered by file-references.test.ts)
 * and mention resolution (covered by mention-access.test.ts), whose answer is
 * driven here by the `visible` set.
 */

const visible = new Set<string>();
const indexed = vi.fn(async () => true);

vi.mock("./file-references", () => ({ indexFileReferences: indexed }));
vi.mock("./mention-access", () => ({
  MAX_MENTION_REFS: 200,
  mentionKey: (ref: MentionRef) => `${ref.type}:${ref.id}`,
  resolvedMentionsForReader: async (_user: string, refs: MentionRef[]) => refs.map((ref) => ({
    ...ref,
    label: visible.has(`${ref.type}:${ref.id}`) ? `${ref.type} ${ref.id.slice(0, 4)}` : null,
    ...(visible.has(`${ref.type}:${ref.id}`) ? { projectId: PROJECT } : {}),
  })),
}));

const { listLibrary } = await import("./library");

const READER = "5ad9b962-93e7-4a7c-a44b-f4925484ba93";
const STRANGER = "9a429df6-36a4-479a-8643-b0a881b81087";
const PROJECT = "07b14964-0def-4941-8ddf-686572d6345d";
const FOREIGN = "1c0f0a52-7c8f-4d55-9b0e-2f6a2f1f6f10";
const TRASHED = "2d1f1b63-8d90-4e66-8c1f-3a7b3a2a7a21";
const ISSUE = "aaaaaaaa-0000-4000-8000-000000000001";
const OTHER_ISSUE = "aaaaaaaa-0000-4000-8000-000000000002";
const OBJECTIVE = "bbbbbbbb-0000-4000-8000-000000000001";
const PAGE = "cccccccc-0000-4000-8000-000000000001";
const COMMENT = "dddddddd-0000-4000-8000-000000000001";
const CONVERSATION = "eeeeeeee-0000-4000-8000-000000000001";
const MESSAGE = "ffffffff-0000-4000-8000-000000000001";

type Row = Record<string, unknown>;

function micros(value: string): number {
  const fraction = /\.(\d+)/.exec(value)?.[1] ?? "";
  return Date.parse(value) * 1000 + Number(fraction.padEnd(6, "0").slice(3, 6));
}

function database(tables: Record<string, Row[]>, objects: Row[] = []) {
  const table = (name: string) => tables[name] ?? [];
  const client = {
    from: (name: string) => {
      const filters: ((row: Row) => boolean)[] = [];
      const orders: Array<{ column: string; ascending: boolean }> = [];
      let window: [number, number] = [0, Infinity];
      const query = {
        select: () => query,
        eq: (column: string, value: unknown) => { filters.push((row) => row[column] === value); return query; },
        in: (column: string, values: unknown[]) => { filters.push((row) => values.includes(row[column])); return query; },
        is: (column: string, value: unknown) => { filters.push((row) => (row[column] ?? null) === value); return query; },
        lte: (column: string, value: string) => {
          filters.push((row) => micros(row[column] as string) <= micros(value));
          return query;
        },
        // Only the project listing uses a disjunction: owner, or a member's projects.
        or: (expression: string) => {
          const owner = /owner_id\.eq\.([0-9a-f-]+)/.exec(expression)?.[1];
          const ids = /id\.in\.\(([^)]*)\)/.exec(expression)?.[1].split(",") ?? [];
          filters.push((row) => row.owner_id === owner || ids.includes(row.id as string));
          return query;
        },
        order: (column: string, options?: { ascending?: boolean }) => {
          orders.push({ column, ascending: options?.ascending !== false });
          return query;
        },
        range: (from: number, to: number) => { window = [from, to]; return query; },
        limit: (count: number) => { window = [0, count - 1]; return query; },
        then: (resolve: (value: unknown) => void) => {
          const rows = table(name).filter((row) => filters.every((filter) => filter(row))).sort((a, b) => {
            for (const { column, ascending } of orders) {
              const [x, y] = [a[column] as string, b[column] as string];
              const order = column === "created_at" ? micros(x) - micros(y) : x < y ? -1 : x > y ? 1 : 0;
              if (order !== 0) return ascending ? order : -order;
            }
            return 0;
          });
          resolve({ data: rows.slice(window[0], window[1] + 1), error: null });
        },
      };
      return query;
    },
    rpc: async (name: string, args: Row) => {
      if (name !== "library_indexed_objects") throw new Error(`unexpected rpc ${name}`);
      const projects = args.p_projects as string[];
      const origins = args.p_origins as string[];
      const paths = new Set(table("file_references").filter((reference) =>
        origins.includes(reference.origin as string) &&
        (projects.includes(reference.object_project_id as string) ||
          (args.p_owner !== null && reference.object_owner_id === args.p_owner)))
        .map((reference) => reference.storage_path));
      const attached = new Set(table("attachments").map((row) => row.storage_path));
      const rows = objects.filter((object) => paths.has(object.storage_path) && !attached.has(object.storage_path) &&
        (!args.p_before || micros(object.created_at as string) <= micros(args.p_before as string)))
        .sort((a, b) => micros(b.created_at as string) - micros(a.created_at as string) ||
          ((a.storage_path as string) < (b.storage_path as string) ? 1 : -1));
      const offset = (args.p_offset as number) ?? 0;
      return { data: rows.slice(offset, offset + (args.p_limit as number)), error: null };
    },
  } as unknown as SupabaseClient;
  return client;
}

const at = (minute: number, second = 0) =>
  `2026-11-30T10:${String(minute).padStart(2, "0")}:${String(second).padStart(2, "0")}.000000+00:00`;

const projects = [
  { id: PROJECT, owner_id: READER, deleted_at: null },
  { id: FOREIGN, owner_id: STRANGER, deleted_at: null },
  { id: TRASHED, owner_id: READER, deleted_at: "2026-11-01T00:00:00+00:00" },
];

let nextId = 0;
const uuid = () => `99999999-0000-4000-8000-${String(++nextId).padStart(12, "0")}`;

const resource = (extra: Row = {}): Row => {
  const id = uuid();
  return { id, kind: "file", project_id: PROJECT, issue_id: ISSUE, objective_id: null,
    feedback_post_id: null, comment_id: null, storage_path: `projects/${PROJECT}/${id}`,
    file_name: "report.pdf", mime_type: "application/pdf", size_bytes: 1200, created_by: READER,
    created_at: at(10), ...extra };
};

const pageFile = (extra: Row = {}): Row => {
  const id = uuid();
  return { id, page_id: PAGE, project_id: PROJECT, storage_path: `projects/${PROJECT}/pages/${PAGE}/${id}`,
    file_name: "diagram.png", mime_type: "image/png", size_bytes: 800, created_by: READER,
    created_at: at(20), ...extra };
};

const reference = (path: string, kind: string, source: string, extra: Row = {}): Row => ({
  storage_path: path, source_kind: kind, source_id: source, origin: "inline", mime_type: null,
  object_project_id: path.startsWith("projects/") ? path.split("/")[1] : null,
  object_owner_id: path.startsWith("chat/") ? path.split("/")[1] : null, ...extra,
});

beforeEach(() => {
  visible.clear();
  for (const key of [`issue:${ISSUE}`, `issue:${OTHER_ISSUE}`, `objective:${OBJECTIVE}`, `page:${PAGE}`]) {
    visible.add(key);
  }
  indexed.mockClear();
  indexed.mockResolvedValue(true);
});

describe("listLibrary", () => {
  it("lists resources, page files and indexed images together, newest first", async () => {
    const image = `projects/${PROJECT}/${uuid()}`;
    const db = database({
      projects,
      attachments: [resource()],
      page_files: [pageFile()],
      file_references: [reference(image, "issue", ISSUE)],
    }, [{ storage_path: image, created_at: at(30), size_bytes: 500 }]);

    const page = await listLibrary(READER, {}, db);
    expect(page.items.map((item) => [item.source, item.name, item.type, item.sizeBytes])).toEqual([
      ["inline", null, "image", 500],
      ["page", "diagram.png", "image", 800],
      ["resource", "report.pdf", "pdf", 1200],
    ]);
    expect(page.items.map((item) => item.locations.map((location) => `${location.kind}:${location.id}`)))
      .toEqual([[`issue:${ISSUE}`], [`page:${PAGE}`], [`issue:${ISSUE}`]]);
    expect(page.nextCursor).toBeNull();
    expect(page.indexing).toBe(false);
  });

  it("reads nothing from a project the reader is not in, nor from a trashed one", async () => {
    const db = database({
      projects,
      attachments: [resource({ project_id: FOREIGN }), resource({ project_id: TRASHED })],
      page_files: [pageFile({ project_id: FOREIGN })],
    });
    expect((await listLibrary(READER, {}, db)).items).toEqual([]);
    // Asking for the foreign project by name changes nothing.
    expect((await listLibrary(READER, { projectId: FOREIGN }, db)).items).toEqual([]);
  });

  it("hides a file whose only location the reader cannot open", async () => {
    // The ticket is in the trash: mention resolution gives it no label.
    visible.delete(`issue:${ISSUE}`);
    const db = database({ projects, attachments: [resource()] });
    expect((await listLibrary(READER, {}, db)).items).toEqual([]);
  });

  it("gives an image cited by two tickets one item with two locations", async () => {
    const image = `projects/${PROJECT}/${uuid()}`;
    const db = database({
      projects,
      file_references: [reference(image, "issue", ISSUE), reference(image, "issue", OTHER_ISSUE)],
    }, [{ storage_path: image, created_at: at(5), size_bytes: 10 }]);
    const { items } = await listLibrary(READER, {}, db);
    expect(items).toHaveLength(1);
    expect(items[0].locations.map((location) => location.id).sort()).toEqual([ISSUE, OTHER_ISSUE]);
  });

  it("places a comment's file on the comment's ticket", async () => {
    const image = `projects/${PROJECT}/${uuid()}`;
    const db = database({
      projects,
      comments: [{ id: COMMENT, project_id: PROJECT, issue_id: ISSUE, objective_id: null,
        feedback_post_id: null, body: "see image" }],
      attachments: [resource({ comment_id: COMMENT })],
      file_references: [reference(image, "comment", COMMENT)],
    }, [{ storage_path: image, created_at: at(40), size_bytes: 10 }]);
    const { items } = await listLibrary(READER, {}, db);
    expect(items.map((item) => item.locations)).toEqual([
      [expect.objectContaining({ kind: "issue", id: ISSUE, inComment: true })],
      [expect.objectContaining({ kind: "issue", id: ISSUE, inComment: true })],
    ]);
  });

  it("shows a personal file to its owner only, under the notebook or the conversation", async () => {
    const note = `chat/${READER}/${uuid()}`;
    const sent = `chat/${READER}/${uuid()}`;
    const tables = {
      projects,
      conversations: [{ id: CONVERSATION, user_id: READER }],
      assistant_messages: [{ id: MESSAGE, conversation_id: CONVERSATION, role: "user", content: "look",
        metadata: { attachments: [{ storage_path: sent, file_name: "budget.csv", mime_type: "text/csv" }] } }],
      file_references: [
        reference(note, "scratchpad", READER),
        reference(sent, "numo_message", MESSAGE, { origin: "numo_upload", mime_type: "text/csv" }),
      ],
    };
    const objects = [
      { storage_path: note, created_at: at(1), size_bytes: 5 },
      { storage_path: sent, created_at: at(2), size_bytes: 6 },
    ];

    const own = await listLibrary(READER, {}, database(tables, objects));
    expect(own.items.map((item) => [item.source, item.name, item.type, item.locations[0].kind])).toEqual([
      ["numo", "budget.csv", "document", "conversation"],
      ["inline", null, "image", "scratchpad"],
    ]);
    expect(own.items[0].locations[0].id).toBe(CONVERSATION);

    expect((await listLibrary(STRANGER, {}, database(tables, objects))).items).toEqual([]);
  });

  it("leaves personal files out of a project filter", async () => {
    const note = `chat/${READER}/${uuid()}`;
    const db = database({ projects, attachments: [resource()],
      file_references: [reference(note, "scratchpad", READER)] },
    [{ storage_path: note, created_at: at(50), size_bytes: 5 }]);
    const { items } = await listLibrary(READER, { projectId: PROJECT }, db);
    expect(items.map((item) => item.source)).toEqual(["resource"]);
  });

  it("filters by type, by source and by name", async () => {
    const db = database({
      projects,
      attachments: [resource(), resource({ file_name: "Roadmap.png", mime_type: "image/png", created_at: at(11) })],
      page_files: [pageFile()],
    });
    const names = async (filters: Parameters<typeof listLibrary>[1]) =>
      (await listLibrary(READER, filters, db)).items.map((item) => item.name);
    expect(await names({ type: "image" })).toEqual(["diagram.png", "Roadmap.png"]);
    expect(await names({ source: "resource" })).toEqual(["Roadmap.png", "report.pdf"]);
    expect(await names({ search: "ROAD" })).toEqual(["Roadmap.png"]);
  });

  it("does not run the index when only stored rows are asked for", async () => {
    const db = database({ projects, attachments: [resource()] });
    await listLibrary(READER, { source: "resource" }, db);
    expect(indexed).not.toHaveBeenCalled();
  });

  it("still lists stored rows, and says so, when the index is behind or fails", async () => {
    const db = database({ projects, attachments: [resource()] });
    indexed.mockResolvedValueOnce(false);
    expect((await listLibrary(READER, {}, db)).indexing).toBe(true);
    indexed.mockRejectedValueOnce(new Error("boom"));
    const page = await listLibrary(READER, {}, db);
    expect(page.indexing).toBe(true);
    expect(page.items).toHaveLength(1);
  });

  it("pages through every file once, across stores and identical timestamps", async () => {
    // An import writes hundreds of rows in one transaction: one timestamp.
    const bulk = Array.from({ length: 320 }, () => resource({ created_at: at(15) }));
    const spread = Array.from({ length: 40 }, (_, index) => pageFile({ created_at: at(index) }));
    const db = database({ projects, attachments: bulk, page_files: spread });

    const seen: string[] = [];
    let cursor: string | null = null;
    for (let guard = 0; guard < 50; guard++) {
      const page = await listLibrary(READER, { cursor, limit: 50 }, db);
      seen.push(...page.items.map((item) => item.id));
      cursor = page.nextCursor;
      if (!cursor) break;
    }
    expect(cursor).toBeNull();
    expect(seen).toHaveLength(360);
    expect(new Set(seen).size).toBe(360);
  });

  it("ignores a cursor it did not issue", async () => {
    const db = database({ projects, attachments: [resource()] });
    expect((await listLibrary(READER, { cursor: "not-a-cursor" }, db)).items).toHaveLength(1);
  });
});
