import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

/**
 * What page routes send back to the guest of a share link: neither where the
 * shared page hangs in the project, nor the name of a page the link excludes.
 */

const PROJECT = "11111111-1111-4111-8111-111111111111";
const ROOT = "22222222-2222-4222-8222-222222222222";
const PARENT = "33333333-3333-4333-8333-333333333333";

const guest = {
  kind: "guest", id: "guest:g1", guestId: "g1", shareId: "s1", projectId: PROJECT,
  rootPageId: ROOT, includeChildren: true, access: "edit", canComment: true, canWrite: true,
  rateKey: "guest:g1",
};
const member = { kind: "member", id: "u1", rateKey: "u1" };
let actor: Record<string, unknown> = guest;
let comments: Record<string, unknown>[] = [];
const updatePageDatabase = vi.fn();

vi.mock("next-intl/server", () => ({
  getTranslations: async () => (key: string) => key,
  getLocale: async () => "en",
}));
vi.mock("@/lib/server/page-actor", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/server/page-actor")>()),
  resolvePageActor: async () => ({ ok: true, actor }),
  shareGuestOfRequest: async () => ({ guest: actor }),
}));
const snapshot = vi.fn();
const catchUp = vi.fn();
const submit = vi.fn();
const listPages = vi.fn();
const getPage = vi.fn();
vi.mock("@/lib/server/pages", () => ({
  readPageCollaborationSnapshot: snapshot, readPageCollaborationSteps: catchUp,
  submitPageCollaboration: submit, listPages, getPage, createPage: vi.fn(),
  updatePage: vi.fn(), trashPage: vi.fn(), discardPage: vi.fn(),
}));
vi.mock("@/lib/server/page-databases", () => ({ updatePageDatabase, convertPageDatabase: vi.fn() }));
vi.mock("@/lib/supabase-service", () => ({ getServiceClient: () => ({}) }));
vi.mock("@/lib/server/share-guests", () => ({
  nameRowAuthors: async (_project: string, rows: unknown[]) => rows,
  nameLastGuestWriters: async (_project: string, rows: unknown[]) => rows,
}));
vi.mock("@/lib/server/comment-store", () => ({
  commentStore: () => {
    const query = {
      select: () => query,
      eq: () => query,
      order: async () => ({ data: comments, error: null }),
    };
    return query;
  },
}));

const database = await import("@/app/api/projects/[id]/pages/[pageId]/database/route");
const thread = await import("@/app/api/projects/[id]/pages/[pageId]/comments/route");

const collaboration = await import("@/app/api/projects/[id]/pages/[pageId]/collaboration/route");
const page = await import("@/app/api/projects/[id]/pages/[pageId]/route");
const list = await import("@/app/api/projects/[id]/pages/route");

const context = { params: Promise.resolve({ id: PROJECT, pageId: ROOT }) };
const editSchema = async () => (await database.PATCH(new NextRequest("https://app.test/api", {
  method: "PATCH", body: JSON.stringify({ operation: "schema" }),
}), context)).json();

beforeEach(() => {
  actor = guest;
  comments = [];
  submit.mockReset();
  updatePageDatabase.mockResolvedValue({ ok: true, page: {
    id: ROOT, parent_id: PARENT, favorite: true, deleted_root_id: null, title: "Leads",
  } });
});

describe("answers to a share guest", () => {
  it("hides the shared database's parent after an edit, as when reading it", async () => {
    expect(await editSchema()).toEqual({ id: ROOT, parent_id: null, favorite: false, title: "Leads" });
  });

  it("leaves a member's answer whole", async () => {
    actor = member;
    expect(await editSchema()).toMatchObject({ parent_id: PARENT, favorite: true });
  });

  it("sends comments without the labels old mentions stored", async () => {
    comments = [{ id: "c1", body: `Compare [@Acquisition plan](mention:page/${PARENT})` }];
    const response = await thread.GET(new NextRequest("https://app.test/api"), context);
    expect((await response.json())[0].body).toBe(`Compare [@](mention:page/${PARENT})`);
  });

  describe("page bodies, live or not", () => {
    const NAME = "Acquisition plan";
    const body = { type: "doc", content: [{ type: "paragraph", content: [{ type: "mention", attrs: {
      mentionType: "page", mentionId: PARENT, mentionLabel: NAME, icon: "🚀", legacy: null,
    } }] }] };
    const row = { id: ROOT, parent_id: PARENT, title: "Leads",
      property_values: { note: `See [@${NAME}](mention:page/${PARENT})` } };
    const live = { pageId: ROOT, body: { revision: 3, doc: body }, title: { revision: 0, text: "Leads" } };
    const steps = [{ stepType: "replace", from: 1, to: 1, slice: { content: body.content[0].content } }];
    const get = (query = "") => new NextRequest(`https://app.test/api${query}`);
    const reads: [string, () => Promise<Response>][] = [
      ["the page", () => page.GET(get(), context)],
      ["the page list", () => list.GET(get(), context)],
      ["the live snapshot", () => collaboration.GET(get(), context)],
      ["live steps", () => collaboration.GET(get("?field=body&since=2"), context)],
      ["a live reset", () => {
        catchUp.mockResolvedValue({ ok: true, token: "t", catchUp: { kind: "reset", reason: "gap", snapshot: live } });
        return collaboration.GET(get("?field=body&since=2"), context);
      }],
    ];

    beforeEach(() => {
      getPage.mockResolvedValue({ ok: true, page: { ...row, content: body } });
      listPages.mockResolvedValue({ ok: true, pages: [row] });
      snapshot.mockResolvedValue({ ok: true, token: "t", snapshot: live });
      catchUp.mockResolvedValue({ ok: true, token: "t",
        catchUp: { kind: "steps", field: "body", from: 2, to: 3, head: 3, steps, clientIds: ["c"] } });
    });

    it.each(reads)("sends %s without the name an old mention stored", async (_what, read) => {
      const served = await (await read()).text();
      expect(served).not.toContain(NAME);
      expect(served).toContain(PARENT);
    });

    it.each(["legacy", "mentionType"])("refuses a guest's step on a mention's %s, which would unmask its name", async (attr) => {
      submit.mockResolvedValue({ ok: true, token: "t", result: { status: "accepted", revision: 4 } });
      const send = (name: string) => collaboration.POST(new NextRequest("https://app.test/api", {
        method: "POST", body: JSON.stringify({ field: "body", base: 3, clientId: "browser-session-1",
          batchId: "44444444-4444-4444-8444-444444444444", steps: [{ stepType: "attr", pos: 1, attr: name, value: "x" }] }),
      }), context);
      const refused = await send(attr);
      expect(refused.status).toBe(422);
      expect(await refused.json()).toMatchObject({ status: "refused", reason: "content-refused" });
      expect(submit).not.toHaveBeenCalled();
      expect((await send("align")).status).toBe(200);
      actor = member;
      expect((await send(attr)).status).toBe(200);
    });

    it.each(reads)("sends a member %s as it is stored", async (_what, read) => {
      actor = member;
      expect(await (await read()).text()).toContain(NAME);
    });
  });
});
