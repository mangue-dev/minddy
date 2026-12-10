import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { resolveCyclePrefs } from "../cycle-prefs";
import { ensureCycles, fillCycleForUser, getCycleOverview, runCycleBlockerPull } from "./cycles";

const mocks = vi.hoisted(() => ({ getServiceClient: vi.fn() }));
vi.mock("@/lib/supabase-service", () => mocks);
vi.mock("@/lib/server/issue-events", () => ({ insertEvents: vi.fn() }));

type Row = Record<string, unknown>;

function database(tables: Record<string, Row[]>) {
  // The user owns the default project, so cycle writes there are allowed
  // (MIN-693 filters them by write access).
  tables.projects ??= [{ id: "project", owner_id: "user" }];
  tables.project_members ??= [];
  const writes: Array<{ table: string; ids: unknown[]; values: Row }> = [];
  const service = {
    from(table: string) {
      let columns = "*";
      let values: Row | undefined;
      let single = false;
      const filters: Array<(row: Row) => boolean> = [];
      const valueAt = (row: Row, key: string): unknown =>
        key.split(".").reduce<unknown>((value, part) => (value as Row)?.[part], row);
      const query = {
        select(value: string) { columns = value; return query; },
        eq(key: string, value: unknown) {
          filters.push((row) => valueAt(row, key) === value);
          return query;
        },
        is(key: string, value: unknown) { return query.eq(key, value); },
        in(key: string, values: unknown[]) {
          expect(values.length).toBeGreaterThan(0);
          filters.push((row) => values.includes(valueAt(row, key)));
          return query;
        },
        order() { return query; },
        limit() { return query; },
        update(value: Row) { values = value; return query; },
        maybeSingle() { single = true; return query; },
        then(resolve: (result: { data: Row[] | Row | null; error: null }) => unknown) {
          const rows = (tables[table] ?? []).filter((row) => filters.every((filter) => filter(row)));
          if (values) {
            writes.push({ table, ids: rows.map((row) => row.id), values });
            for (const row of rows) Object.assign(row, values);
          }
          const data = rows.map((row) => columns === "*" || columns.startsWith("*,") ? { ...row } : Object.fromEntries(
            columns.split(/,(?![^()]*\))/).map((column) => {
              const key = column.trim().split(/[!(]/)[0];
              return [key, row[key]];
            })
          ));
          return Promise.resolve({ data: single ? data[0] ?? null : data, error: null }).then(resolve);
        },
      };
      return query;
    },
  } as unknown as SupabaseClient;
  mocks.getServiceClient.mockReturnValue(service);
  return { service, writes };
}

const cycle = (target = 80) => ({
  id: "cycle", user_id: "user", start_date: "2026-09-14", end_date: "2026-09-21",
  intensity: "medium" as const, target_points: target, completed_points: null,
  filled_at: "2026-09-14T00:00:00Z",
});

const issue = (id: string, fields: Row = {}): Row => ({
  id, project_id: "project", number: 1, title: id, status: "todo", priority: "medium",
  effort: "m", objective_id: null, assignee_id: "user", cycle_id: null,
  deleted_at: null, issue_categories: [], projects: { key: "MIN", deleted_at: null },
  ...fields,
});

const cases = [
  { name: "planned blocker", status: "planned", deleted: false, targetDeleted: false, blocked: true },
  { name: "in-progress blocker", status: "in_progress", deleted: false, targetDeleted: false, blocked: true },
  { name: "done blocker", status: "done", deleted: false, targetDeleted: false, blocked: false },
  { name: "canceled blocker", status: "canceled", deleted: false, targetDeleted: false, blocked: false },
  { name: "trashed blocker", status: "planned", deleted: true, targetDeleted: false, blocked: false },
  { name: "trashed target objective", status: "planned", deleted: false, targetDeleted: true, blocked: false },
];

function dependency(source: "issue" | "objective", target: "issue" | "objective", scenario: typeof cases[number]) {
  return {
    issues: source === "issue" ? [issue("external", {
      status: scenario.status === "planned" ? "todo" : scenario.status,
      assignee_id: "other-user", cycle_id: "other-cycle",
      deleted_at: scenario.deleted ? "2026-09-15" : null,
    })] : [],
    objectives: [
      { id: "goal", status: "planned", deleted_at: scenario.targetDeleted ? "2026-09-15" : null },
      ...(source === "objective" ? [{ id: "external", status: scenario.status, deleted_at: scenario.deleted ? "2026-09-15" : null }] : []),
    ],
    issue_relations: [{
      id: "edge", source_id: "external", source_type: source,
      target_id: target === "objective" ? "goal" : "a", target_type: target, type: "blocks",
    }],
  };
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-09-17T12:00:00Z"));
});
afterEach(() => vi.useRealTimers());

describe.each([
  { source: "issue", target: "issue" },
  { source: "issue", target: "objective" },
  { source: "objective", target: "issue" },
  { source: "objective", target: "objective" },
] as const)("cycle $source-to-$target blocking", ({ source, target }) => {
  const scenarios = cases.filter((scenario) => target === "objective" || !scenario.targetDeleted);

  it.each(scenarios)("overview and fill agree for $name", async (scenario) => {
    const dependencies = dependency(source, target, scenario);
    const { service } = database({
      ...dependencies,
      cycles: [cycle()],
      issues: [issue("a", { objective_id: "goal" }), issue("z"), ...dependencies.issues],
    });
    const result = await getCycleOverview({
      service, userId: "user", prefs: { ...resolveCyclePrefs(null), upcomingCount: 0 }, today: "2026-09-17",
    });
    expect(result.ok).toBe(true);
    if (!result.ok) throw new Error(result.error);
    expect(result.overview.candidates.find((candidate) => candidate.id === "a")?.blocked).toBe(scenario.blocked);
    expect(result.overview.candidates.map((candidate) => candidate.id)).toEqual(scenario.blocked ? ["z", "a"] : ["a", "z"]);
    const fill = await fillCycleForUser({ service, userId: "user", actorId: null, cycle: cycle() });
    expect(fill.pickedIds).toEqual(scenario.blocked ? ["z"] : ["a", "z"]);
  });

  it.each(scenarios)("rebalance ranks $name without pulling objectives", async (scenario) => {
    const dependencies = dependency(source, target, scenario);
    const tables = {
      ...dependencies,
      cycles: [cycle(12)],
      issues: [
        issue("blocked", { cycle_id: "cycle" }), issue("pull"),
        issue("a", { cycle_id: "cycle", objective_id: "goal" }),
        issue("z", { cycle_id: "cycle" }),
        issue("started", { cycle_id: "cycle", status: "in_progress", priority: "none" }),
        ...dependencies.issues,
      ],
    };
    const { writes } = database(tables);
    await runCycleBlockerPull({ blockerId: "pull", blockedId: "blocked", actorId: "user" });
    expect(writes.filter((write) => write.table === "issues")).toEqual([
      { table: "issues", ids: ["pull"], values: { cycle_id: "cycle", assignee_id: "user" } },
      { table: "issues", ids: [scenario.blocked ? "a" : "z"], values: { cycle_id: null } },
    ]);
    expect(tables.objectives).toEqual(dependencies.objectives);
  });
});

it("does not pull an objective passed as the blocker", async () => {
  const { writes } = database({
    cycles: [cycle()], issues: [issue("blocked", { cycle_id: "cycle" })],
    objectives: [{ id: "goal", status: "planned", deleted_at: null }],
  });
  await runCycleBlockerPull({ blockerId: "goal", blockedId: "blocked", actorId: "user" });
  expect(writes).toEqual([]);
});

describe("hidden projects (MIN-751)", () => {
  it("never fills the cycle from a project the user hid", async () => {
    const { service, writes } = database({
      cycles: [cycle()],
      projects: [{ id: "project", owner_id: "user" }, { id: "hidden", owner_id: "user" }],
      hidden_projects: [{ user_id: "user", project_id: "hidden" }],
      issues: [issue("visible-work"), issue("hidden-work", { project_id: "hidden" })],
    });
    const fill = await fillCycleForUser({ service, userId: "user", actorId: null, cycle: cycle() });
    expect(fill.pickedIds).toEqual(["visible-work"]);
    expect(writes.filter((write) => write.table === "issues")).toEqual([
      { table: "issues", ids: ["visible-work"], values: { cycle_id: "cycle" } },
    ]);
  });
});

describe("project roles (MIN-693)", () => {
  const roleTables = () => ({
    cycles: [cycle()],
    projects: [
      { id: "project", owner_id: "owner" },
      { id: "read-only", owner_id: "owner" },
    ],
    project_members: [
      { project_id: "project", user_id: "user", role: "member" },
      { project_id: "read-only", user_id: "user", role: "reader" },
    ],
    issues: [
      issue("member-work"),
      issue("reader-leftover", { project_id: "read-only" }),
    ],
  });

  it("fills a member's work but skips projects where the user only reads", async () => {
    const { service, writes } = database(roleTables());
    const fill = await fillCycleForUser({ service, userId: "user", actorId: null, cycle: cycle() });
    expect(fill.pickedIds).toEqual(["member-work"]);
    expect(writes.filter((write) => write.table === "issues")).toEqual([
      { table: "issues", ids: ["member-work"], values: { cycle_id: "cycle" } },
    ]);
  });

  it("does not pull a blocker into the cycle of a reader of its project", async () => {
    const tables = roleTables();
    tables.issues = [
      issue("blocked", { cycle_id: "cycle" }),
      issue("pull", { project_id: "read-only", assignee_id: null }),
    ];
    const { writes } = database(tables);
    await runCycleBlockerPull({ blockerId: "pull", blockedId: "blocked", actorId: "user" });
    expect(writes).toEqual([]);
  });
});

describe("ensureCycles reports moved issues", () => {
  const prefs = { ...resolveCyclePrefs(null), upcomingCount: 0 };
  const closed = {
    ...cycle(), id: "old", start_date: "2026-09-07", end_date: "2026-09-14", completed_points: 5,
  };

  it("moves nothing on a current timeline, so reads started beside it stay valid", async () => {
    const { service, writes } = database({ cycles: [cycle(), closed], issues: [issue("done", { cycle_id: "old", status: "done" })] });
    const ensured = await ensureCycles({ service, userId: "user", prefs, today: "2026-09-17" });
    expect(ensured.current?.id).toBe("cycle");
    expect(ensured.issuesMoved).toBe(false);
    expect(writes.filter((write) => write.table === "issues")).toEqual([]);
  });

  it("flags the rollover of an unfinished issue into the current cycle", async () => {
    const { service, writes } = database({ cycles: [cycle(), closed], issues: [issue("left", { cycle_id: "old" })] });
    const ensured = await ensureCycles({ service, userId: "user", prefs, today: "2026-09-17" });
    expect(ensured.issuesMoved).toBe(true);
    expect(writes.filter((write) => write.table === "issues")).toEqual([
      { table: "issues", ids: ["left"], values: { cycle_id: "cycle" } },
    ]);
  });
});

describe("former members (MIN-1106)", () => {
  it("leaves out the issues of a project the user no longer belongs to", async () => {
    const { service } = database({
      cycles: [cycle()],
      projects: [{ id: "project", owner_id: "user" }, { id: "left", owner_id: "someone" }],
      issues: [
        issue("mine", { cycle_id: "cycle" }),
        issue("left-in-cycle", { project_id: "left", cycle_id: "cycle" }),
        issue("candidate"),
        issue("left-candidate", { project_id: "left" }),
      ],
    });
    const result = await getCycleOverview({
      service, userId: "user", prefs: { ...resolveCyclePrefs(null), upcomingCount: 0 }, today: "2026-09-17",
    });
    if (!result.ok) throw new Error(result.error);
    expect(result.overview.issues.map((row) => row.id)).toEqual(["mine"]);
    expect(result.overview.candidates.map((row) => row.id)).toEqual(["candidate"]);
  });
});
