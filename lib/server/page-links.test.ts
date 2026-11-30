import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * MIN-279 — the derivation of trackbacks, over two tables in memory.
 *
 * We ONLY mock what comes out of the process (`pages` and `page_links`): the real
 * `lib/server/page-links.ts` runs above, common scanner included. It is he
 * that we want to see rewrite an ENTIRE source, and refuse the two traps which
 * make a derived table lie:
 *
 * - the REMOVED quote which remains (the incremental diff which we refused);
 * - the page WITHOUT TITLE, whose empty label enters the alternation of
 * scan as a branch which matches the empty string — and then makes of
 * EACH “@” in the text a quote from the page that has just been opened.
 */

interface LinkRow {
  page_id: string;
  source_kind: string;
  source_id: string;
  project_id: string;
}

const h = vi.hoisted(() => ({
  pages: [] as Record<string, unknown>[],
  links: [] as Record<string, unknown>[],
}));

vi.mock("@/lib/supabase-service", () => {
  type Filter = (row: Record<string, unknown>) => boolean;

  const from = (table: string) => {
    const rows = () => (table === "pages" ? h.pages : h.links);
    const filters: Filter[] = [];
    let mode: "select" | "insert" | "delete" = "select";
    let payload: Record<string, unknown>[] = [];

    const matching = () => rows().filter((row) => filters.every((f) => f(row)));

    const run = () => {
      if (mode === "delete") {
        for (const row of matching()) {
          rows().splice(rows().indexOf(row), 1);
        }
        return { data: null, error: null };
      }
      if (mode === "insert") {
        rows().push(...payload);
        return { data: payload, error: null };
      }
      return { data: matching(), error: null };
    };

    const api = {
      select: () => api,
      insert: (values: Record<string, unknown> | Record<string, unknown>[]) => {
        mode = "insert";
        payload = Array.isArray(values) ? values : [values];
        return api;
      },
      delete: () => {
        mode = "delete";
        return api;
      },
      eq: (column: string, value: unknown) => {
        filters.push((row) => row[column] === value);
        return api;
      },
      in: (column: string, values: unknown[]) => {
        filters.push((row) => values.includes(row[column]));
        return api;
      },
      then: (
        resolve: (r: { data: unknown; error: null }) => unknown,
        reject?: (e: unknown) => unknown
      ) => Promise.resolve(run()).then(resolve, reject),
    };
    return api;
  };

  return { getServiceClient: () => ({ from }) };
});

import { getServiceClient } from "@/lib/supabase-service";
import { citedPageIds, sourceText, syncPageBodyLinks, syncPageLinks } from "./page-links";

const service = getServiceClient();

const OTHER_PAGE = "22222222-2222-4222-8222-222222222222";

/** A single paragraph ProseMirror document, as the editor writes it. */
const doc = (text: string) => ({
  type: "doc",
  content: [
    {
      type: "paragraph",
      attrs: { blockId: "b1" },
      content: [{ type: "text", text }],
    },
  ],
});

beforeEach(() => {
  h.pages.length = 0;
  h.links.length = 0;
  h.pages.push(
    { id: "spec", project_id: "p1", title: "Spec API", icon: "📘", content: null },
    { id: "guide", project_id: "p1", title: "Guide", icon: null, content: null },
    // A NEW page, still without title: it cannot be cited, and above all it
    // should not be cited by anything bearing an at sign.
    { id: "draft", project_id: "p1", title: "", icon: null, content: null },
    // ANOTHER project: its titles do not enter p1's scanner.
    { id: "other", project_id: "p2", title: "Spec API", icon: null, content: null },
    { id: OTHER_PAGE, project_id: "p2", title: "Runbook", icon: null, content: null }
  );
});

const linksOf = (kind: string, id: string) =>
  (h.links as unknown as LinkRow[])
    .filter((row) => row.source_kind === kind && row.source_id === id)
    .map((row) => row.page_id)
    .sort();

describe("citedPageIds", () => {
  it("keeps only the pages the text names", () => {
    const pages = [
      { id: "spec", project_id: "p1", title: "Spec API", icon: null },
      { id: "guide", project_id: "p1", title: "Guide", icon: null },
    ];
    expect(citedPageIds("see @Spec API and @Guide", pages).sort()).toEqual([
      "guide",
      "spec",
    ]);
    // Twice the same page = only one link: it's a state, not a counter.
    expect(citedPageIds("@Guide then @Guide", pages)).toEqual(["guide"]);
    expect(citedPageIds("no citation here", pages)).toEqual([]);
  });
});

describe("sourceText", () => {
  it("flattens a page body, including a mention placed from the picker", () => {
    const withNode = {
      type: "doc",
      content: [
        {
          type: "paragraph",
          attrs: { blockId: "b1" },
          content: [
            { type: "text", text: "see " },
            { type: "mention", attrs: { mentionLabel: "Spec API" } },
          ],
        },
      ],
    };
    expect(sourceText({ doc: withNode })).toContain("@Spec API");
  });

  it("keeps a typed page mention's reference, so a renamed page stays cited (MIN-734)", () => {
    const pages = [{ id: "11111111-1111-4111-8111-111111111111", project_id: "p1", title: "Spec API v2", icon: null }];
    const doc = {
      type: "doc",
      content: [{
        type: "paragraph",
        attrs: { blockId: "b1" },
        content: [{
          type: "mention",
          attrs: { mentionType: "page", mentionId: pages[0].id, mentionLabel: "Spec API" },
        }],
      }],
    };
    expect(citedPageIds(sourceText({ doc }), pages)).toEqual([pages[0].id]);
  });
});

describe("syncPageLinks", () => {
  it("writes the pages an issue description cites", async () => {
    await syncPageLinks(
      service,
      { kind: "issue", id: "i1", projectId: "p1" },
      "this builds on @Spec API and on @Guide"
    );
    expect(linksOf("issue", "i1")).toEqual(["guide", "spec"]);
  });

  it("rewrites the WHOLE source: a removed citation disappears", async () => {
    const source = { kind: "issue", id: "i1", projectId: "p1" } as const;
    await syncPageLinks(service, source, "@Spec API and @Guide");
    await syncPageLinks(service, source, "only @Guide now");
    expect(linksOf("issue", "i1")).toEqual(["guide"]);

    await syncPageLinks(service, source, "and now nothing");
    expect(linksOf("issue", "i1")).toEqual([]);
  });

  it("leaves the links of OTHER sources alone", async () => {
    await syncPageLinks(service, { kind: "issue", id: "i1", projectId: "p1" }, "@Guide");
    await syncPageLinks(
      service,
      { kind: "objective", id: "o1", projectId: "p1" },
      "@Spec API"
    );
    await syncPageLinks(service, { kind: "issue", id: "i1", projectId: "p1" }, "");
    expect(linksOf("objective", "o1")).toEqual(["spec"]);
  });

  it("does not make an untitled page the target of every at sign", async () => {
    await syncPageLinks(
      service,
      { kind: "issue", id: "i1", projectId: "p1" },
      "thanks @Clément for looking, see @Guide"
    );
    expect(linksOf("issue", "i1")).toEqual(["guide"]);
  });

  it("matches titles only within its own project", async () => {
    await syncPageLinks(
      service,
      { kind: "issue", id: "i2", projectId: "p2" },
      "see @Spec API"
    );
    // The title exists on both sides: it is the page of p2 which must come out.
    expect(linksOf("issue", "i2")).toEqual(["other"]);
  });

  it("cites a page of another project by typed mention, under the source's project (MIN-1041)", async () => {
    const missing = "33333333-3333-4333-8333-333333333333";
    await syncPageLinks(
      service,
      { kind: "issue", id: "i3", projectId: "p1" },
      `see [@](mention:page/${OTHER_PAGE}), [@](mention:page/${missing}) and @Runbook`
    );
    // The typed mention crosses projects; the bare title does not, and an id
    // that names no page is dropped rather than failing the insert.
    expect(linksOf("issue", "i3")).toEqual([OTHER_PAGE]);
    expect((h.links as unknown as LinkRow[]).find((row) => row.source_id === "i3")?.project_id).toBe("p1");
  });

  it("does not let a page cite itself", async () => {
    await syncPageLinks(
      service,
      { kind: "page", id: "spec", projectId: "p1" },
      "this page (@Spec API) is about @Guide"
    );
    expect(linksOf("page", "spec")).toEqual(["guide"]);
  });
});

describe("syncPageBodyLinks", () => {
  it("rereads the body FROM THE DATABASE rather than trusting the caller", async () => {
    const page = h.pages.find((row) => row.id === "guide")!;
    page.content = doc("everything starts from @Spec API");

    await syncPageBodyLinks(service, ["guide"]);
    expect(linksOf("page", "guide")).toEqual(["spec"]);

    // Idempotent: replaying the derivation cannot make it diverge — it is
    // what makes a catch-up safe to replay.
    await syncPageBodyLinks(service, ["guide"]);
    expect(linksOf("page", "guide")).toEqual(["spec"]);
  });
});
