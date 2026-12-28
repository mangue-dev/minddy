import { beforeEach, describe, expect, it, vi } from "vitest";

import type { ViewShareGuest } from "@/lib/server/view-share-actor";
import type { IssueEvent } from "@/lib/types";

/**
 * MIN-1060: what the guest of a shared view reads. Only the issues the view
 * shows exist for them, and each one leaves as a closed list of fields.
 */

vi.mock("server-only", () => ({}));

const PROJECT = "11111111-1111-4111-8111-111111111111";

type Row = Record<string, unknown>;
const tables: Record<string, Row[]> = {};

function query(table: string) {
  const filters: [string, unknown][] = [];
  const result = () => Promise.resolve({
    data: (tables[table] ?? []).filter((row) => filters.every(([column, value]) => row[column] === value)),
    error: null,
  });
  const chain = {
    select: () => chain,
    eq: (column: string, value: unknown) => { filters.push([column, value]); return chain; },
    is: (column: string, value: unknown) => { filters.push([column, value]); return chain; },
    order: () => chain,
    gt: () => chain,
    limit: () => chain,
    range: () => result(),
    maybeSingle: () => result().then(({ data }) => ({ data: data[0] ?? null, error: null })),
    then: (resolve: (value: unknown) => unknown, reject?: (reason: unknown) => unknown) =>
      result().then(resolve, reject),
  };
  return chain;
}

const client = { from: (table: string) => query(table) };
vi.mock("@/lib/supabase-service", () => ({ getServiceClient: () => client }));
vi.mock("@/lib/server/issue-store", () => ({ issueStore: () => query("issues") }));
vi.mock("@/lib/server/category-store", () => ({ categoryStore: () => query("categories") }));
vi.mock("@/lib/server/objective-store", () => ({ objectiveStore: () => query("objectives") }));

vi.mock("@/lib/server/share-members", () => ({
  projectMembersForGuest: async () => ({
    members: [{ user_id: "member-1", full_name: "Ada Lovelace", avatar_seed: "seed-1" }],
  }),
}));

const {
  getGuestIssue, guestSeesIssue, listGuestCategories, listGuestIssues, listGuestObjectives,
  listGuestRelations, resolvedMentionsForViewGuest,
  toGuestEvent,
} = await import("@/lib/server/view-share-board");

function issue(id: string, overrides: Row = {}): Row {
  return {
    id, project_id: PROJECT, number: Number(id.replace(/\D/g, "")) || 1, title: `Issue ${id}`,
    description: `About ${id}`, plan: "- [ ] secret step", status: "todo", priority: "high",
    effort: null, assignee_id: "member-1", objective_id: null, parent_id: null,
    duplicate_of_id: "dup-1", due_date: null, recurrence: null, recurrence_series_id: "series-1",
    position: 1, created_by: "author-1", integration_id: "integration-1", cycle_id: "cycle-1",
    created_at: "2026-12-01T00:00:00Z", updated_at: "2026-12-02T00:00:00Z", completed_at: null,
    deleted_at: null, issue_categories: [], ...overrides,
  };
}

function guest(filters: Record<string, unknown> = { priority: ["high"] }): ViewShareGuest {
  return {
    kind: "view-guest", id: "share:s1", shareId: "s1", token: "t", projectId: PROJECT, viewId: "v1",
    config: { filters, sort: "manual", display: {} } as ViewShareGuest["config"],
    myUserId: "member-1", generation: 1, rateKey: "share:s1:ip",
  };
}

describe("view share board", () => {
  beforeEach(() => {
    tables.issues = [
      issue("i1", { position: 2, objective_id: "o1", issue_categories: [{ category_id: "c1" }] }),
      issue("i2", { position: 1, parent_id: "i1" }),
      issue("i3", { priority: "low", objective_id: "o2", issue_categories: [{ category_id: "c2" }] }),
      issue("i4", { status: "triage" }),
      issue("i5", { parent_id: "i3" }),
      issue("i6", { project_id: "another-project" }),
    ];
    tables.projects = [{ id: PROJECT, key: "OSS" }];
    tables.issue_relations = [
      { id: "r1", project_id: PROJECT, source_id: "i1", target_id: "i2", type: "blocks" },
      { id: "r2", project_id: PROJECT, source_id: "i1", target_id: "i3", type: "blocks" },
      { id: "r3", project_id: PROJECT, source_id: "i1", target_id: "o1", target_type: "objective", type: "related" },
    ];
    tables.categories = [
      { id: "c1", project_id: PROJECT, name: "Good first issue", color: "green", position: 0, created_at: "x" },
      { id: "c2", project_id: PROJECT, name: "Internal", color: "red", position: 1, created_at: "x" },
    ];
    tables.objectives = [
      { id: "o1", project_id: PROJECT, name: "Open source", description: "private notes", status: "active",
        lead_user_id: "member-1", target_date: "2027-01-01", color: "blue", created_at: "a", updated_at: "b",
        deleted_at: null },
      { id: "o2", project_id: PROJECT, name: "Hidden", description: null, status: "active",
        lead_user_id: null, target_date: null, color: null, created_at: "a", updated_at: "b", deleted_at: null },
    ];
  });

  it("lists the issues the view's filters keep, in board order, without triage", async () => {
    const issues = await listGuestIssues(guest());
    expect(issues.map((item) => item.id)).toEqual(["i2", "i5", "i1"]);
  });

  it("orders a column like the view's board, counting blockers the view hides", async () => {
    // i1 blocks i3, which the view filters out: the smart sort still lifts i1.
    tables.issue_relations = [
      { id: "r2", project_id: PROJECT, source_id: "i1", target_id: "i3", type: "blocks" },
    ];
    const smart = { ...guest(), config: { filters: { priority: ["high"] }, sort: "smart", display: {} } };
    const issues = await listGuestIssues(smart as ViewShareGuest);
    expect(issues.map((item) => item.id)).toEqual(["i1", "i2", "i5"]);
  });

  it("follows the view's sort direction", async () => {
    tables.issues = [
      issue("i1", { created_at: "2026-12-01T00:00:00Z" }),
      issue("i2", { created_at: "2026-12-03T00:00:00Z" }),
      issue("i3", { created_at: "2026-12-02T00:00:00Z" }),
    ];
    const config = (sortDirection?: string) =>
      ({ ...guest({}), config: { filters: {}, sort: "created", display: { sortDirection } } }) as ViewShareGuest;
    expect((await listGuestIssues(config())).map((item) => item.id)).toEqual(["i2", "i3", "i1"]);
    expect((await listGuestIssues(config("desc"))).map((item) => item.id)).toEqual(["i1", "i3", "i2"]);
  });

  it("sends no label an old mention stored, in the list or the open issue", async () => {
    // Mentions written before MIN-872 kept the name their author saw. The
    // guest's app never shows it, so it must not travel either.
    tables.issues = [issue("i1", {
      description: "See [@Acquisition plan](mention:page/22222222-2222-4222-8222-222222222222) first",
    })];
    const expected = "See [@](mention:page/22222222-2222-4222-8222-222222222222) first";
    expect((await listGuestIssues(guest()))[0].description).toBe(expected);
    expect((await getGuestIssue(guest(), "i1"))?.description).toBe(expected);
  });

  it("never lists a triage issue, even when the view filters on that status", async () => {
    const issues = await listGuestIssues(guest({ status: ["triage", "todo"] }));
    expect(issues.map((item) => item.id)).not.toContain("i4");
  });

  it("withholds the plan, the cycle and the other internal fields, and names the people", async () => {
    const [first] = await listGuestIssues(guest());
    expect(first).toMatchObject({
      id: "i2", title: "Issue i2", description: "About i2", status: "todo",
      assignee_id: "member-1", created_by: "author-1",
      plan: null, cycle_id: null, integration_id: null, duplicate_of_id: null,
      recurrence_series_id: null, resource_count: 0,
    });
    expect(JSON.stringify(await listGuestIssues(guest()))).not.toContain("secret step");
  });

  it("keeps a parent link only when the parent is in the view", async () => {
    const issues = await listGuestIssues(guest());
    expect(issues.find((item) => item.id === "i2")?.parent_id).toBe("i1");
    expect(issues.find((item) => item.id === "i5")?.parent_id).toBeNull();
  });

  it("serves one issue only when the view shows it", async () => {
    expect(await getGuestIssue(guest(), "i1")).toMatchObject({ id: "i1", plan: null });
    expect(await getGuestIssue(guest(), "i3")).toBeNull();
    expect(await getGuestIssue(guest(), "i4")).toBeNull();
    expect(await getGuestIssue(guest(), "i6")).toBeNull();
    expect(await guestSeesIssue(guest(), "i1")).toBe(true);
    expect(await guestSeesIssue(guest(), "i3")).toBe(false);
  });

  it("lists only the relations between two visible issues", async () => {
    expect((await listGuestRelations(guest())).map((relation) => relation.id)).toEqual(["r1"]);
  });

  it("lists only the categories and objectives a visible issue carries, reduced", async () => {
    expect(await listGuestCategories(guest())).toEqual([
      { id: "c1", project_id: PROJECT, name: "Good first issue", color: "green", position: 0, created_at: "x" },
    ]);
    expect(await listGuestObjectives(guest())).toEqual([{
      id: "o1", project_id: PROJECT, name: "Open source", description: null, status: "active",
      lead_user_id: null, target_date: null, color: "blue", created_at: "a", updated_at: "b",
    }]);
  });

  it("resolves a mention only when the view shows its target", async () => {
    const mentions = await resolvedMentionsForViewGuest(guest(), [
      { type: "issue", id: "i1" },
      { type: "issue", id: "i3" },
      { type: "issue", id: "i4" },
      { type: "objective", id: "o1" },
      { type: "objective", id: "o2" },
      { type: "member", id: "member-1" },
      { type: "member", id: "someone-else" },
      { type: "page", id: "p1" },
    ]);
    expect(mentions).toEqual([
      { type: "issue", id: "i1", label: "OSS-1", issueStatus: "todo", projectId: PROJECT },
      { type: "issue", id: "i3", label: null },
      { type: "issue", id: "i4", label: null },
      { type: "objective", id: "o1", label: "Open source", status: "active", projectId: PROJECT },
      { type: "objective", id: "o2", label: null },
      { type: "member", id: "member-1", label: "Ada Lovelace", seed: "seed-1" },
      { type: "member", id: "someone-else", label: null },
      { type: "page", id: "p1", label: null },
    ]);
  });
});

describe("toGuestEvent", () => {
  const event = (over: Partial<IssueEvent>): IssueEvent => ({
    id: "e1", issue_id: "i1", actor_id: "member-1", type: "updated", field: "status",
    from_value: "todo", to_value: "done", created_at: "2026-12-01T10:00:00Z", ...over,
  });

  it("keeps who changed a field the guest sees, with both values", () => {
    expect(toGuestEvent(event({}))).toMatchObject({
      actor_id: "member-1", field: "status", from_value: "todo", to_value: "done",
    });
    expect(toGuestEvent(event({ field: "assignee_id", from_value: null, to_value: "member-2" })))
      .toMatchObject({ actor_id: "member-1", to_value: "member-2" });
    expect(toGuestEvent(event({ type: "created", field: null }))).toMatchObject({ type: "created" });
  });

  it("tells a change of text without the text", () => {
    expect(toGuestEvent(event({ field: "description", from_value: "old secret", to_value: "new" })))
      .toMatchObject({ field: "description", from_value: null, to_value: null });
  });

  it("drops the plan, the cycle, relations, pull requests and unknown types", () => {
    for (const over of [
      { field: "plan" }, { field: "cycle_id" }, { field: "parent_id" }, { field: "objective_id" },
      { type: "pr_linked", field: null }, { type: "agent_started", field: null },
      { type: "something_new", field: null },
    ]) {
      expect(toGuestEvent(event(over))).toBeNull();
    }
  });

  it("copies no field it does not name", () => {
    const leaked = toGuestEvent({ ...event({}), api_key_id: "key-1", guest_id: "g1" } as IssueEvent);
    expect(leaked).not.toHaveProperty("api_key_id");
    expect(leaked).not.toHaveProperty("guest_id");
  });
});
