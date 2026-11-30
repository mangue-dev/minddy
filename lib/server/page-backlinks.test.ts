import { describe, expect, it } from "vitest";

import { pageBacklinks, type BacklinkQueryable } from "./page-backlinks";

/**
 * MIN-279 — READ trackbacks, over four tables in memory.
 *
 * `page-links.test.ts` covers derivation; here it is the other half, that
 * which combines the two origins into a list. Three rules hold everything there, and
 * none are seen in the return type:
 *
 * - a source which cites the page in BOTH ways (a resource pill AND
 * a mention in its text) is ONE line, dated the first of the two
 * gestures — attach the resource of a ticket which already mentioned the page ne
 * should not bring it to the top as something new;
 * - a source that can no longer be named — trashed, or purged leaving its
 * line behind it, `source_id` not carrying a foreign key — exits as
 * silence ;
 * - order is gender first (ticket, goal, page), date second.
 *
 * The client is described by hand: `pageBacklinks` only requests four single-filter
 * `select`, that's exactly what the false table render.
 */

interface Tables {
  page_links: Record<string, unknown>[];
  attachments: Record<string, unknown>[];
  issues: Record<string, unknown>[];
  objectives: Record<string, unknown>[];
  pages: Record<string, unknown>[];
  projects: Record<string, unknown>[];
}

function queryable(tables: Partial<Tables>): BacklinkQueryable {
  return {
    from: (table: string) => {
      const rows = (tables as Record<string, Record<string, unknown>[]>)[table] ?? [];
      return {
        select: () => ({
          eq: (column: string, value: unknown) =>
            Promise.resolve({
              data: rows.filter((row) => row[column] === value),
              error: null,
            }),
          in: (column: string, values: unknown[]) =>
            Promise.resolve({
              data: rows.filter((row) => values.includes(row[column])),
              error: null,
            }),
        }),
      };
    },
  };
}

const read = (tables: Partial<Tables>, readable?: string[]) =>
  pageBacklinks(queryable(tables), {
    pageId: "spec",
    projectId: "p1",
    projectKey: "MIN",
    ...(readable ? { readableProjects: async () => new Set(readable) } : {}),
  });

describe("pageBacklinks", () => {
  it("merges both origins of one source into one line, at the earlier date", async () => {
    const found = await read({
      page_links: [
        {
          page_id: "spec",
          source_kind: "issue",
          source_id: "i1",
          created_at: "2026-08-01T00:00:00Z",
        },
      ],
      attachments: [
        { page_id: "spec", issue_id: "i1", created_at: "2026-08-09T00:00:00Z" },
      ],
      issues: [{ id: "i1", project_id: "p1", number: 42, title: "The issue", deleted_at: null }],
    });

    expect(found).toEqual([
      {
        kind: "issue",
        id: "i1",
        projectId: "p1",
        identifier: "MIN-42",
        title: "The issue",
        icon: null,
        color: null,
        at: "2026-08-01T00:00:00Z",
      },
    ]);
  });

  it("drops what it can no longer name: trashed or purged", async () => {
    const found = await read({
      page_links: [
        {
          page_id: "spec",
          source_kind: "issue",
          source_id: "trashed",
          created_at: "2026-08-01T00:00:00Z",
        },
        {
          page_id: "spec",
          source_kind: "objective",
          source_id: "gone",
          created_at: "2026-08-02T00:00:00Z",
        },
      ],
      issues: [
        {
          id: "trashed",
          project_id: "p1",
          number: 7,
          title: "In the trash",
          deleted_at: "2026-08-03T00:00:00Z",
        },
      ],
      // `gone` no longer has a line: the source has been purged, the trackback has
      // survived, and this is where it ceases to exist.
      objectives: [],
    });

    expect(found).toEqual([]);
  });

  it("orders by kind, then by date, most recent first", async () => {
    const at = (day: string) => `2026-08-${day}T00:00:00Z`;
    const found = await read({
      page_links: [
        { page_id: "spec", source_kind: "page", source_id: "pg", created_at: at("01") },
        { page_id: "spec", source_kind: "issue", source_id: "i1", created_at: at("02") },
        { page_id: "spec", source_kind: "objective", source_id: "o1", created_at: at("03") },
        { page_id: "spec", source_kind: "issue", source_id: "i2", created_at: at("04") },
      ],
      issues: [
        { id: "i1", project_id: "p1", number: 1, status: "in_review", title: "One", deleted_at: null },
        { id: "i2", project_id: "p1", number: 2, title: "Two", deleted_at: null },
      ],
      objectives: [{ id: "o1", project_id: "p1", name: "The objective", description: null, color: "amber", status: "in_progress", deleted_at: null }],
      pages: [{ id: "pg", project_id: "p1", title: "The other page", icon: "📘", deleted_at: null }],
    });

    expect(found.map((row) => row.id)).toEqual(["i2", "i1", "o1", "pg"]);
    // Each kind is named the way it is everywhere else: an identifier and a
    // status for a ticket, a color and a status for a goal, an emoji for a page.
    expect(found[1]).toMatchObject({ identifier: "MIN-1", issueStatus: "in_review" });
    expect(found[0].issueStatus).toBeUndefined();
    expect(found[2]).toMatchObject({ title: "The objective", color: "amber", status: "in_progress" });
    expect(found[3]).toMatchObject({ title: "The other page", icon: "📘" });
  });

  it("names a source from another project with that project's key (MIN-1041)", async () => {
    const found = await read({
      page_links: [
        { page_id: "spec", source_kind: "issue", source_id: "i9", created_at: "2026-08-01T00:00:00Z" },
        { page_id: "spec", source_kind: "page", source_id: "pg9", created_at: "2026-08-02T00:00:00Z" },
      ],
      issues: [{ id: "i9", project_id: "p2", number: 9, title: "Elsewhere", deleted_at: null }],
      pages: [{ id: "pg9", project_id: "p2", title: "Runbook", icon: null, deleted_at: null }],
      projects: [{ id: "p2", key: "OPS" }],
    });
    expect(found.map((row) => [row.id, row.projectId, row.identifier])).toEqual([
      ["i9", "p2", "OPS-9"],
      ["pg9", "p2", null],
    ]);
  });

  it("leaves out the sources of projects the reader cannot open", async () => {
    const tables = {
      page_links: [
        { page_id: "spec", source_kind: "issue", source_id: "i1", created_at: "2026-08-01T00:00:00Z" },
        { page_id: "spec", source_kind: "objective", source_id: "o9", created_at: "2026-08-02T00:00:00Z" },
      ],
      issues: [{ id: "i1", project_id: "p1", number: 1, title: "Here", deleted_at: null }],
      objectives: [{ id: "o9", project_id: "secret", name: "Hidden goal", description: null, color: null, status: "in_progress", deleted_at: null }],
    };
    expect((await read(tables, ["p1"])).map((row) => row.id)).toEqual(["i1"]);
    expect((await read(tables, ["p1", "secret"])).map((row) => row.id)).toEqual(["i1", "o9"]);
  });

  it("returns nothing when no one cites the page", async () => {
    expect(await read({})).toEqual([]);
  });
});
