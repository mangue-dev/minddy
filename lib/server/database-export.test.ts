import { beforeEach, expect, it, vi } from "vitest";
import { strFromU8, strToU8 } from "fflate";
import Papa from "papaparse";
import type { ImportPage } from "@/lib/database-import/types";

const fixtures = vi.hoisted(() => ({
  files: [] as Array<{
    id: string;
    page_id: string;
    file_name: string;
    mime_type: string;
    storage_path: string;
  }>,
  downloadError: false,
  ranges: [] as number[],
}));
vi.mock("@/lib/supabase-service", () => ({
  getServiceClient: () => ({
    from: (table: string) => table === "attachment_object_encrypted"
      ? { select: () => ({ eq: () => ({ maybeSingle: async () =>
        ({ data: null, error: null }) }) }) }
      : ({
      select: () => ({
        eq: () => ({
          in: () => ({
            order: () => ({
              range: async (start: number, end: number) => {
                fixtures.ranges.push(start);
                return {
                  data: fixtures.files.slice(start, end + 1),
                  error: null,
                };
              },
            }),
          }),
        }),
      }),
    }),
    storage: {
      from: () => ({
        download: async () => ({
          data: fixtures.downloadError
            ? null
            : new Blob(["Exact attachment bytes"]),
          error: fixtures.downloadError ? new Error("Download failed") : null,
        }),
      }),
    },
  }),
}));

const { databaseArchiveFiles, databaseCsv } = await import("./database-export");
const page: ImportPage = {
  id: "db",
  parent_id: null,
  title: "Journal",
  icon: null,
  database_schema: [],
  database_title_name: "Entry",
  property_values: {},
  position: "a0",
};
const paths = new Map([["db", "Journal/index.md"]]);
beforeEach(() => {
  fixtures.files = [
    {
      id: "file",
      page_id: "db",
      file_name: "notes.txt",
      mime_type: "text/plain",
      storage_path: "stored/file",
    },
  ];
  fixtures.downloadError = false;
  fixtures.ranges = [];
});

it("keeps attachment bytes and rewrites both absolute and relative file links for offline reading", async () => {
  const entries = await databaseArchiveFiles(
    [page],
    paths,
    new Map(),
    {
      "Journal/index.md": strToU8(
        "[Relative](/api/projects/proj/pages/files/file)\n[Absolute](https://minddy.app/api/projects/proj/pages/files/file)",
      ),
    },
    "proj",
  );
  expect(strFromU8(entries["__minddy_files__/file/notes.txt"])).toBe(
    "Exact attachment bytes",
  );
  const markdown = strFromU8(entries["Journal/index.md"]);
  expect(markdown).toBe(
    "[Relative](../__minddy_files__/file/notes.txt)\n[Absolute](../__minddy_files__/file/notes.txt)",
  );
  const manifest = JSON.parse(strFromU8(entries["minddy-database.json"]));
  expect(manifest.pages).toEqual([page]);
  expect(manifest.files[0]).toMatchObject({
    id: "file",
    page_id: "db",
    path: "__minddy_files__/file/notes.txt",
  });
});

it("includes attachments beyond the first metadata batch", async () => {
  const file = fixtures.files[0];
  fixtures.files = Array.from({ length: 501 }, (_, index) => ({
    ...file,
    id: `file-${index}`,
  }));
  const entries = await databaseArchiveFiles(
    [page],
    paths,
    new Map(),
    {},
    "proj",
  );
  expect(fixtures.ranges).toEqual([0, 500]);
  expect(
    JSON.parse(strFromU8(entries["minddy-database.json"])).files,
  ).toHaveLength(501);
  expect(entries["__minddy_files__/file-500/notes.txt"]).toBeDefined();
});

it.each(["=", "+", "-", "@", "\t", "\r"])(
  "neutralizes CSV formulas starting with %j while preserving exact manifest data",
  async (prefix) => {
    fixtures.files = [];
    const value = `${prefix}SUM(1,2)`;
    const multiline = `${value}\nSecond line with "quotes"`;
    const database: ImportPage = {
      ...page,
      database_title_name: value,
      database_schema: [{ id: "notes", name: multiline, type: "text" }],
    };
    const rows: ImportPage[] = [value, multiline, "Ordinary text"].map(
      (text, index) => ({
        ...page,
        id: `entry-${index}`,
        parent_id: page.id,
        title: text,
        database_schema: null,
        property_values: { notes: text },
      }),
    );
    const pages = [database, ...rows];
    const entries = await databaseArchiveFiles(pages, paths, new Map(), {}, "proj");
    const csv = Papa.parse<string[]>(strFromU8(entries["Journal/index.csv"]));
    expect(csv.errors).toEqual([]);
    expect(csv.data).toEqual([
      [`'${value}`, `'${multiline}`],
      [`'${value}`, `'${value}`],
      [`'${multiline}`, `'${multiline}`],
      ["Ordinary text", "Ordinary text"],
    ]);
    expect(JSON.parse(strFromU8(entries["minddy-database.json"])).pages).toEqual(pages);
  },
);

it("fails the export if an attachment cannot be downloaded instead of producing an incomplete archive", async () => {
  fixtures.downloadError = true;
  await expect(
    databaseArchiveFiles([page], paths, new Map(), {}, "proj"),
  ).rejects.toThrow("Could not export database file");
});

it("writes the standalone CSV exactly as the archive's, with people named and options labeled", async () => {
  fixtures.files = [];
  const database: ImportPage = {
    ...page,
    database_schema: [
      { id: "owner", name: "Owner", type: "people" },
      {
        id: "stage",
        name: "Stage",
        type: "select",
        options: [{ id: "opt-1", name: "Draft", color: "gray" }],
      },
    ],
  };
  const rows: ImportPage[] = [
    { ...page, id: "a", parent_id: "db", title: "Café", database_schema: null,
      property_values: { owner: ["user-1"], stage: "opt-1" } },
    { ...page, id: "b", parent_id: "db", title: "=HYPERLINK()", database_schema: null,
      property_values: {} },
  ];
  const names = new Map([["user-1", "Camille Roy"]]);
  const csv = databaseCsv(database, rows, names);
  expect(Papa.parse<string[]>(csv).data).toEqual([
    ["Entry", "Owner", "Stage"],
    ["Café", "Camille Roy", "Draft"],
    ["'=HYPERLINK()", "", ""],
  ]);
  const entries = await databaseArchiveFiles([database, ...rows], paths, names, {}, "proj");
  expect(strFromU8(entries["Journal/index.csv"])).toBe(csv);
});
