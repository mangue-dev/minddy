import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * THE BIRTH OF A TICKET IS WRITTEN BEFORE THE RESPONSE.
 *
 * This file only has one rule, and it cost two symptoms in production:
 *
 * - “created the ticket” came AFTER “assigned” or “ linked" in the
 * timeline — because these writes are done before the response;
 * - and sometimes did not happen at all: a write after the response is
 * best-effort, and when it falls, the ticket no longer has ANY activity.
 *
 * Both are correct in the same place: the `created` event is written on the
 * synchronous path. Hence the form of the assertions — we NEVER execute the
 * callbacks of `after()` here. Everything that the test sees in `issue_events` has therefore,
 * by construction, been written before the function returns.
 */

interface Row extends Record<string, unknown> {}

let eventRows: Row[] = [];
let categoryLinkRows: Row[] = [];
/** Rows recorded in `issue_smart_fill` (MIN-750). */
let ownershipRows: Row[] = [];
let knownCategoryRows: Row[] = [];
let categoryLookupErrors: Record<string, { message: string }> = {};
let categoryLinkError: { message: string } | null = null;
/** The order of writes, as they end up in the timeline. */
let writeLog: string[] = [];
/** Reminders scheduled by `after()` — captured, never played. */
let afterCallbacks: (() => unknown)[] = [];

vi.mock("next/server", () => ({
  after: (cb: () => unknown) => {
    afterCallbacks.push(cb);
  },
}));

const insertedIssue = (row: Row): Row => ({
  ...row,
  id: (row.id as string) ?? "issue-1",
  created_at: "2026-08-10T10:00:00+00:00",
  status: row.status ?? "backlog",
  priority: row.priority ?? "none",
  assignee_id: row.assignee_id ?? null,
  parent_id: row.parent_id ?? null,
});

function table(name: string) {
  const query: Record<string, unknown> = {};
  let inserted: Row[] = [];
  let categoryFilter = "";
  query.select = () => query;
  query.order = () => query;
  query.eq = () => query;
  query.is = () => query;
  query.in = (column: string) => {
    categoryFilter = column;
    return query;
  };
  query.insert = (rows: Row | Row[]) => {
    inserted = Array.isArray(rows) ? rows : [rows];
    if (name === "issues") {
      inserted = inserted.map(insertedIssue);
    } else if (name === "issue_events") {
      writeLog.push(...inserted.map((r) => `event:${r.type}${r.field ? `/${r.field}` : ""}`));
      eventRows.push(...inserted);
    } else if (name === "issue_smart_fill") {
      ownershipRows.push(...inserted);
    } else if (name === "issue_categories" && !categoryLinkError) {
      categoryLinkRows.push(...inserted);
    }
    return query;
  };
  // The parent of a subticket: the only reading of `issues` of the tested path.
  query.maybeSingle = async () => ({
    data:
      name === "issues"
        ? { id: "parent-1", project_id: "project-1", parent_id: null, objective_id: null }
        : null,
    error: null,
  });
  query.single = async () => ({ data: inserted[0] ?? null, error: null });
  query.then = (onFulfilled: (value: unknown) => unknown) =>
    Promise.resolve({
      data: name === "categories" ? knownCategoryRows : [],
      error: name === "categories"
        ? categoryLookupErrors[categoryFilter] ?? null
        : name === "issue_categories" ? categoryLinkError : null,
    }).then(
      onFulfilled,
    );
  return query;
}

vi.mock("@/lib/supabase-service", () => ({
  getServiceClient: () => ({
    from: (name: string) => table(name),
    rpc: async () => ({ data: 42, error: null }),
  }),
}));

vi.mock("@/lib/server/entitlements", () => ({
  ensureIssueLimit: async () => {},
  canUseSmartAssign: async () => false,
}));
vi.mock("@/lib/server/project-access", () => ({ getProjectAccess: async () => null }));
vi.mock("@/lib/server/attachments", () => ({
  parseResourcesInput: () => [],
  copyResourcesToProject: async () => [],
  insertAttachments: async () => {},
}));
/** What Smart-fill responds to, when a test calls it. */
let smartFillPatch: Record<string, unknown> = {};
let smartFillPayer: { userId: string; scope: "created" | "triage"; title?: boolean } | null = null;
let generatedTitle: string | null = null;
vi.mock("@/lib/server/smart-fill-title", () => ({
  generateIssueTitle: async () => generatedTitle,
  fallbackIssueTitle: (description: string | null) => description?.split("\n")[0]?.trim() || null,
}));
vi.mock("@/lib/server/smart-fill", () => ({
  resolveSmartFillPayer: async () => smartFillPayer,
  runSmartFill: async () => smartFillPatch,
}));
vi.mock("@/lib/server/notifications", () => ({ insertNotifications: async () => {} }));
vi.mock("@/lib/server/stat-events", () => ({ insertStatEvents: async () => {} }));
vi.mock("@/lib/server/description-mentions", () => ({
  notifyDescriptionMentions: async () => {},
}));
vi.mock("@/lib/server/posthog", () => ({ captureServerEventAfter: () => {}, captureServerEvent: () => {} }));
// Webhooks go into their own `after()` — off topic here.
vi.mock("@/lib/server/webhooks", () => ({ dispatchWebhooksForEvents: () => {} }));

// Smart Assign writes BEFORE the response (deterministic case): it is against him that
// order is measured. It only runs on a ticket born without an assignee, excluding
// sorting — what the nominal case below does.
vi.mock("@/lib/server/smart-assign", () => ({
  isSmartAssignEligibleStatus: () => true,
  applySmartAssign: async () => {
    writeLog.push("smart-assign");
    return "member-2";
  },
}));

const { createIssueForProject } = await import("@/lib/server/create-issue");

const create = (input: Record<string, unknown> = {}) =>
  createIssueForProject({
    projectId: "project-1",
    actorId: "member-1",
    input: { title: "A ticket", ...input },
  });

beforeEach(() => {
  eventRows = [];
  categoryLinkRows = [];
  ownershipRows = [];
  knownCategoryRows = [];
  categoryLookupErrors = {};
  categoryLinkError = null;
  writeLog = [];
  afterCallbacks = [];
  smartFillPatch = {};
  smartFillPayer = null;
  generatedTitle = null;
});

afterEach(() => vi.restoreAllMocks());

describe("createIssueForProject birth activity", () => {
  it("writes the created event before returning", async () => {
    const result = await create();

    expect(result.ok).toBe(true);
    // Nothing post-response has turned out yet: what is there was written in time.
    expect(afterCallbacks.length).toBeGreaterThan(0);
    expect(eventRows).toHaveLength(1);
    expect(eventRows[0]).toMatchObject({
      issue_id: "issue-1",
      actor_id: "member-1",
      type: "created",
    });
  });

  it("writes the created event before Smart Assign runs", async () => {
    await create();

    expect(writeLog).toEqual(["event:created", "smart-assign"]);
  });

  it("records the child creation and parent activity together", async () => {
    await create({ parent_id: "parent-1" });

    expect(eventRows.map((r) => [r.issue_id, r.type])).toEqual([
      ["issue-1", "created"],
      ["parent-1", "sub_issue_added"],
    ]);
  });

  it("records Smart-fill changes after the creation event", async () => {
    // Smart-fill fills a field left empty — the event follows the `created`.
    smartFillPatch = { priority: "high" };

    smartFillPayer = { userId: "member-1", scope: "created" };
    await create();

    expect(eventRows.map((r) => [r.type, r.field, r.via_smart_fill ?? false])).toEqual([
      ["created", undefined, false],
      ["updated", "smart_fill", true],
    ]);
  });

  it("preserves supplied values and reports only fields it actually filled", async () => {
    smartFillPayer = { userId: "member-1", scope: "created" };
    smartFillPatch = {
      priority: "high",
      effort: "m",
      objective_id: "objective-1",
      category_ids: ["category-smart"],
    };

    await create({ priority: "urgent", category_ids: ["category-manual"] });

    expect(eventRows[1]).toMatchObject({
      field: "smart_fill",
      to_value: "effort,objective_id",
      via_smart_fill: true,
    });
  });

  it("gives Smart Fill ownership of every field the author left empty", async () => {
    smartFillPayer = { userId: "member-1", scope: "created" };
    // Effort is left empty by the author AND by the model: still Smart Fill's.
    smartFillPatch = { priority: "high" };

    await create({ category_ids: ["category-manual"] });

    expect(ownershipRows).toEqual([
      { issue_id: "issue-1", project_id: "project-1", fields: ["priority", "effort", "objective_id"] },
    ]);
  });

  it("writes the title of an issue its author only described (MIN-798)", async () => {
    smartFillPayer = { userId: "member-1", scope: "created", title: true };
    generatedTitle = "PDF export leaves pages blank";

    const result = await create({ title: "  ", description: "When I export a report\nMore" });

    expect(result).toMatchObject({ ok: true, issue: { title: "PDF export leaves pages blank" } });
    expect(eventRows.find((row) => row.field === "smart_fill")?.to_value).toBe("title");
    expect(ownershipRows[0]?.fields).toContain("title");
  });

  it("falls back to the description's first line when no title is written", async () => {
    smartFillPayer = { userId: "member-1", scope: "created", title: true };

    const result = await create({ title: "", description: "When I export a report\nMore" });

    expect(result).toMatchObject({ ok: true, issue: { title: "When I export a report" } });
    expect(eventRows.find((row) => row.field === "smart_fill")).toBeUndefined();
    expect(ownershipRows[0]?.fields).toContain("title");
  });

  it("still requires a title from an author who did not opt in", async () => {
    smartFillPayer = { userId: "member-1", scope: "created", title: false };
    await expect(create({ title: "", description: "Something" })).resolves.toMatchObject({
      ok: false,
      errorKey: "titleRequired",
    });
    smartFillPayer = { userId: "member-1", scope: "created", title: true };
    await expect(create({ title: "", description: null })).resolves.toMatchObject({
      ok: false,
      errorKey: "titleRequired",
    });
    expect(eventRows).toEqual([]);
  });

  it("never owns a title the author wrote", async () => {
    smartFillPayer = { userId: "member-1", scope: "created", title: true };
    await create();
    expect(ownershipRows[0]?.fields).not.toContain("title");
  });

  it("records no ownership when Smart Fill was not armed for the creation", async () => {
    smartFillPatch = { priority: "high" };

    await create();

    expect(ownershipRows).toEqual([]);
  });

  it("never infers an objective during feedback promotion while filling other fields", async () => {
    smartFillPayer = { userId: "member-1", scope: "created" };
    smartFillPatch = { objective_id: "objective-1", priority: "high", effort: "m" };
    const result = await createIssueForProject({ projectId: "project-1", actorId: "member-1",
      inferObjective: false, input: { title: "Feedback", objective_id: null } });
    expect(result).toMatchObject({ ok: true, issue: { objective_id: null, priority: "high", effort: "m" } });
    expect(eventRows.find((row) => row.field === "smart_fill")?.to_value).toBe("priority,effort");
    expect(ownershipRows[0]?.fields).toEqual(["priority", "effort", "category_ids"]);
  });

  it("reports Smart Fill categories only when they were actually linked", async () => {
    smartFillPayer = { userId: "member-1", scope: "created" };
    smartFillPatch = { category_ids: ["category-smart"] };
    knownCategoryRows = [{ id: "category-smart" }];

    const result = await create();

    expect(categoryLinkRows).toEqual([
      { issue_id: "issue-1", category_id: "category-smart" },
    ]);
    // Callers tell their user which categories nobody chose (MIN-1095).
    expect(result).toMatchObject({ ok: true, smartFilled: ["category_ids"] });
    expect(eventRows[1]).toMatchObject({
      field: "smart_fill",
      to_value: "category_ids",
      via_smart_fill: true,
    });
  });

  it.each([{}, { priority: "high" }])("does not claim failed category links were applied with scalar changes %j", async (scalars) => {
    smartFillPayer = { userId: "member-1", scope: "created" };
    smartFillPatch = { ...scalars, category_ids: ["category-smart"] };
    knownCategoryRows = [{ id: "category-smart" }];
    categoryLinkError = { message: "category link constraint failed" };
    const log = vi.spyOn(console, "error").mockImplementation(() => {});

    const result = await create();

    expect(result).toMatchObject({ ok: true, issue: { category_ids: [] } });
    expect(result.ok && result.smartFilled).not.toContain("category_ids");
    expect(categoryLinkRows).toEqual([]);
    expect(eventRows[0]).toMatchObject({ type: "created" });
    expect(eventRows.filter((row) => row.field === "smart_fill").map((row) => row.to_value))
      .toEqual("priority" in scalars ? ["priority"] : []);
    expect(log).toHaveBeenCalledWith("[create-issue] category links failed:", "category link constraint failed");
  });

  it.each([
    ["id", "category_ids", "ID"],
    ["name", "category_names", "name"],
  ])("reports failed category %s lookups without claiming associations", async (column, inputKey, label) => {
    categoryLookupErrors[column] = { message: "category lookup failed" };
    knownCategoryRows = [{ id: "category-stale" }];
    const log = vi.spyOn(console, "error").mockImplementation(() => {});

    const result = await create({ [inputKey]: ["category-request"] });

    expect(result).toMatchObject({ ok: true, issue: { category_ids: [] } });
    expect(categoryLinkRows).toEqual([]);
    expect(eventRows).toHaveLength(1);
    expect(log).toHaveBeenCalledWith(`[create-issue] category ${label} lookup failed:`,
      column === "name" ? "Unable to access category content" : "category lookup failed");
  });

  it("retains successfully resolved names when the independent ID lookup fails", async () => {
    categoryLookupErrors.id = { message: "invalid category ID" };
    knownCategoryRows = [{ id: "category-by-name", project_id: "project-1", name: "Bug" }];
    vi.spyOn(console, "error").mockImplementation(() => {});

    const result = await create({ category_ids: ["undefined"], category_names: ["Bug"] });

    expect(result).toMatchObject({ ok: true, issue: { category_ids: ["category-by-name"] } });
    expect(categoryLinkRows).toEqual([{ issue_id: "issue-1", category_id: "category-by-name" }]);
  });
});
