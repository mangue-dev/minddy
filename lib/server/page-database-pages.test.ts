import { beforeEach, expect, it, vi } from "vitest";

const resolveTargets = vi.hoisted(() => vi.fn());
vi.mock("@/lib/server/mention-access", () => ({ resolveMentionTargets: resolveTargets }));
import { linkedPagesReadable } from "./page-database-pages";

const related = { id: "10000000-0000-4000-8000-000000000001", name: "Related", type: "pages" as const };
const notes = { id: "10000000-0000-4000-8000-000000000002", name: "Notes", type: "text" as const };
const kept = "20000000-0000-4000-8000-000000000001";
const open = "20000000-0000-4000-8000-000000000002";
const hidden = "20000000-0000-4000-8000-000000000003";

/** Mention resolution as the reader sees it: a label, or null. */
function readable(labels: Record<string, string | null>) {
  resolveTargets.mockImplementation(async (_user: string, refs: { id: string }[]) =>
    new Map(refs.map((ref) => [`page:${ref.id}`, labels[ref.id] ?? null])));
}

/** The pages of the project a guest writes in. */
function projectPages(ids: string[]) {
  const chain = {
    select: () => chain, eq: () => chain, is: () => chain,
    in: async (_column: string, wanted: string[]) =>
      ({ data: wanted.filter((id) => ids.includes(id)).map((id) => ({ id })), error: null }),
  };
  return { from: () => chain } as never;
}

beforeEach(() => {
  resolveTargets.mockReset();
});

it("checks only the pages a write adds, so someone else's link survives", async () => {
  readable({ [open]: "Roadmap" });
  const allowed = await linkedPagesReadable({} as never, {
    actorId: "user", projectId: "project", schema: [related, notes],
    changes: [
      { propertyId: related.id, value: [hidden, open], expected: [hidden] },
      { propertyId: notes.id, value: hidden, expected: null },
    ],
  });
  expect(allowed).toBe(true);
  expect(resolveTargets.mock.calls[0][1]).toEqual([{ type: "page", id: open }]);
});

it("refuses a page the writer cannot read", async () => {
  readable({ [open]: "Roadmap" });
  expect(await linkedPagesReadable({} as never, {
    actorId: "user", projectId: "project", schema: [related],
    changes: [{ propertyId: related.id, value: [open, hidden], expected: null }],
  })).toBe(false);
});

it("asks nothing when a write removes links or keeps them", async () => {
  expect(await linkedPagesReadable({} as never, {
    actorId: "user", projectId: "project", schema: [related],
    changes: [{ propertyId: related.id, value: [kept], expected: [kept, hidden] }],
  })).toBe(true);
  expect(resolveTargets).not.toHaveBeenCalled();
});

it("lets a share guest link only pages of this project", async () => {
  const guest = "guest:session";
  const service = projectPages([kept, open]);
  expect(await linkedPagesReadable(service, {
    actorId: guest, projectId: "project", schema: [related],
    changes: [{ propertyId: related.id, value: [kept, open], expected: null }],
  })).toBe(true);
  expect(await linkedPagesReadable(service, {
    actorId: guest, projectId: "project", schema: [related],
    changes: [{ propertyId: related.id, value: [kept, hidden], expected: null }],
  })).toBe(false);
  expect(resolveTargets).not.toHaveBeenCalled();
});
