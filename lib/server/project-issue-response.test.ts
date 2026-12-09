import { describe, expect, it } from "vitest";
import { buildProjectIssueResponse, parseCountMap } from "./project-issue-response";

describe("buildProjectIssueResponse", () => {
  it("flattens categories and adds the issue-level resource counts", () => {
    const rows = [
      {
        id: "issue-1",
        title: "First",
        issue_categories: [{ category_id: "category-1" }],
      },
      { id: "issue-2", title: "Second", issue_categories: null },
    ];
    const result = buildProjectIssueResponse(rows, new Map([["issue-1", 2], ["another-issue", 1]]));

    expect(result).toEqual([
      {
        id: "issue-1",
        title: "First",
        category_ids: ["category-1"],
        resource_count: 2,
      },
      {
        id: "issue-2",
        title: "Second",
        category_ids: [],
        resource_count: 0,
      },
    ]);
  });
});

describe("parseCountMap", () => {
  it("reads a grouping function's object and rejects anything else whole", () => {
    expect(parseCountMap({ a: 2, b: 0 })).toEqual(new Map([["a", 2], ["b", 0]]));
    expect(parseCountMap({})).toEqual(new Map());
    for (const value of [null, [], "x", { a: -1 }, { a: 1.5 }, { a: "2" }]) {
      expect(parseCountMap(value)).toBeNull();
    }
  });
});
