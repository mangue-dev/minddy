import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * MIN-1106: a malformed id or a failed read emptied the post's categories,
 * and a failure between delete and insert lost them.
 */

const CAT_A = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const CAT_B = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";

const db = vi.hoisted(() => ({
  links: [] as string[],
  categories: [] as string[],
  readError: null as unknown,
  calls: [] as string[],
}));

function fakeService() {
  return {
    from(table: string) {
      if (table === "categories") {
        let ids: string[] = [];
        const query = {
          select: () => query,
          eq: () => query,
          in: (_column: string, values: string[]) => {
            ids = values;
            return query;
          },
          then: (resolve: (value: unknown) => void) => resolve(db.readError
            ? { data: null, error: db.readError }
            : { data: db.categories.filter((id) => ids.includes(id)).map((id) => ({ id })), error: null }),
        };
        return query;
      }
      let keep: string[] | null = null;
      const removal = {
        eq: () => removal,
        not: (_column: string, _op: string, list: string) => {
          keep = list.slice(1, -1).split(",");
          return removal;
        },
        then: (resolve: (value: unknown) => void) => {
          db.calls.push("delete");
          db.links = keep ? db.links.filter((id) => keep!.includes(id)) : [];
          resolve({ error: null });
        },
      };
      return {
        delete: () => removal,
        upsert: async (rows: Array<{ category_id: string }>) => {
          db.calls.push("upsert");
          for (const row of rows) if (!db.links.includes(row.category_id)) db.links.push(row.category_id);
          return { error: null };
        },
      };
    },
  };
}

vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase-service", () => ({ getServiceClient: fakeService }));

const { setFeedbackPostCategories } = await import("./set-post-categories");
const set = (categoryIds: string[]) => setFeedbackPostCategories({ projectId: "p", postId: "post", categoryIds });

beforeEach(() => {
  db.links = [CAT_A];
  db.categories = [CAT_A, CAT_B];
  db.readError = null;
  db.calls = [];
});

describe("setFeedbackPostCategories", () => {
  it("keeps the categories when the read fails", async () => {
    db.readError = { code: "22P02" };
    expect(await set([CAT_B])).toMatchObject({ ok: false, status: 500 });
    expect(db.links).toEqual([CAT_A]);
  });

  it("ignores a malformed id instead of failing the read", async () => {
    expect(await set(["not-a-uuid", CAT_B])).toEqual({ ok: true, categoryIds: [CAT_B] });
    expect(db.links).toEqual([CAT_B]);
  });

  it("adds the new set before removing the old one", async () => {
    await set([CAT_B]);
    expect(db.calls).toEqual(["upsert", "delete"]);
  });

  it("clears the set when asked for none", async () => {
    expect(await set([])).toEqual({ ok: true, categoryIds: [] });
    expect(db.links).toEqual([]);
  });
});
