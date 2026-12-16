import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
// The run status mapping is the Routines tab's own (`routineRunStatus`).
vi.mock("@/lib/server/routine-runs", () => ({
  routineRunStatus: (status: string | null, admissionError: string | null) =>
    status === "completed" ? "completed" : status === "failed" ? "failed"
      : status ? "running" : admissionError ? "failed" : "queued",
}));

const { routineLatestRuns } = await import("./routine-latest-runs");

type Row = Record<string, unknown>;

/** A service client over two tables, recording the columns asked for. */
function fakeService(tables: { occurrences: Row[]; turns: Row[] }, failOn?: string) {
  const selected: string[] = [];
  return {
    selected,
    client: {
      from(table: string) {
        let rows = table === "numo_routine_occurrences" ? tables.occurrences : tables.turns;
        const query = {
          select(columns: string) { selected.push(`${table}: ${columns}`); return query; },
          eq(column: string, value: unknown) { rows = rows.filter((row) => row[column] === value); return query; },
          in(column: string, values: unknown[]) { rows = rows.filter((row) => values.includes(row[column])); return query; },
          order(column: string) {
            rows = [...rows].sort((a, b) => String(b[column]).localeCompare(String(a[column])));
            return query;
          },
          limit(count: number) { rows = rows.slice(0, count); return query; },
          then(resolve: (value: unknown) => void) {
            resolve(failOn === table ? { data: null, error: { message: "down" } } : { data: rows, error: null });
          },
        };
        return query;
      },
    },
  };
}

describe("routineLatestRuns (MIN-1156)", () => {
  const occurrences = [
    // Older failures, then a success that created issues.
    { routine_id: "r1", conversation_id: "c1", scheduled_for: "2026-11-30T07:00:00Z", created_at: "2026-11-30T07:00:01Z", error_code: null },
    { routine_id: "r1", conversation_id: "c2", scheduled_for: "2026-12-07T07:00:00Z", created_at: "2026-12-07T07:00:01Z", error_code: null },
    // Admission failed: no turn.
    { routine_id: "r2", conversation_id: "c3", scheduled_for: null, created_at: "2026-12-06T09:00:00Z", error_code: "usage_budget_exceeded" },
  ];
  const turns = [
    { conversation_id: "c1", status: "failed", created_at: "2026-11-30T07:00:02Z" },
    { conversation_id: "c2", status: "failed", created_at: "2026-12-07T07:00:02Z" },
    // A retry of the same occurrence succeeded: the newest turn is the truth.
    { conversation_id: "c2", status: "completed", created_at: "2026-12-07T07:10:00Z" },
  ];

  it("reads each routine's latest run, not its older failures", async () => {
    const service = fakeService({ occurrences, turns });
    const runs = await routineLatestRuns(service.client as never, ["r1", "r2", "r3"]);
    expect(runs).toEqual(new Map([
      ["r1", { status: "completed", day: "2026-12-07" }],
      ["r2", { status: "failed", day: "2026-12-06" }],
      ["r3", { status: "none", day: null }],
    ]));
  });

  it("reads status columns only, never a transcript or an error text", async () => {
    const service = fakeService({ occurrences, turns });
    await routineLatestRuns(service.client as never, ["r1"]);
    expect(service.selected.join("\n")).not.toMatch(/error_message|outcome|content/);
  });

  it("reports nothing it could not read", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await routineLatestRuns(fakeService({ occurrences, turns }, "numo_assistant_turns").client as never, ["r1"]))
      .toBeNull();
    expect(await routineLatestRuns(fakeService({ occurrences, turns }, "numo_routine_occurrences").client as never, ["r1"]))
      .toBeNull();
    expect(await routineLatestRuns(fakeService({ occurrences, turns }).client as never, [])).toEqual(new Map());
  });
});
