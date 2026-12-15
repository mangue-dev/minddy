import { describe, expect, it } from "vitest";
import { orderWaitingIssues, recentProjects } from "./home-without-ai";
import type { HomeSummaryIssue } from "./types";

function issue(id: string, overrides: Partial<HomeSummaryIssue> = {}): HomeSummaryIssue {
  return {
    id,
    project_id: "p1",
    number: 1,
    title: id,
    status: "todo",
    priority: "none",
    effort: null,
    due_date: null,
    cycle_id: null,
    category_ids: [],
    created_at: "2026-12-01T00:00:00Z",
    updated_at: "2026-12-01T00:00:00Z",
    ...overrides,
  };
}

describe("orderWaitingIssues", () => {
  it("puts close deadlines first, the earliest first", () => {
    const ordered = orderWaitingIssues(
      [
        issue("started", { status: "in_progress" }),
        issue("later", { due_date: "2026-12-20" }),
        issue("sooner", { due_date: "2026-12-16" }),
      ],
      new Set(["later", "sooner"]),
    );
    expect(ordered.map((i) => i.id)).toEqual(["sooner", "later", "started"]);
  });

  it("treats a far deadline like any other issue", () => {
    const ordered = orderWaitingIssues(
      [issue("far", { due_date: "2027-03-01" }), issue("started", { status: "in_progress" })],
      new Set(),
    );
    expect(ordered.map((i) => i.id)).toEqual(["started", "far"]);
  });

  it("orders started work before ready work, then by priority and last move", () => {
    const ordered = orderWaitingIssues(
      [
        issue("backlog", { status: "backlog", priority: "urgent" }),
        issue("todo-low", { priority: "low" }),
        issue("todo-high-old", { priority: "high", updated_at: "2026-12-01T00:00:00Z" }),
        issue("todo-high-new", { priority: "high", updated_at: "2026-12-10T00:00:00Z" }),
        issue("review", { status: "in_review" }),
        issue("progress", { status: "in_progress" }),
      ],
      new Set(),
    );
    expect(ordered.map((i) => i.id)).toEqual([
      "review",
      "progress",
      "todo-high-new",
      "todo-high-old",
      "todo-low",
      "backlog",
    ]);
  });
});

describe("recentProjects", () => {
  const listed = [{ id: "a" }, { id: "b" }, { id: "c" }, { id: "d" }];

  it("leads with the projects where issues moved last, then the sidebar order", () => {
    expect(recentProjects(listed, ["c", "a"], 3).map((p) => p.id)).toEqual(["c", "a", "b"]);
  });

  it("skips projects the reader does not list (hidden or gone)", () => {
    expect(recentProjects(listed, ["hidden", "d"], 2).map((p) => p.id)).toEqual(["d", "a"]);
  });

  it("offers nothing without projects", () => {
    expect(recentProjects([], ["a"])).toEqual([]);
  });
});
