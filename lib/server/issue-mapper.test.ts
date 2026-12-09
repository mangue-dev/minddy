import { describe, expect, it } from "vitest";
import { mapIssueRow } from "./issue-mapper";

describe("mapIssueRow", () => {
  it("flattens categories and leaves out fields no client reads", () => {
    expect(mapIssueRow({ id: "issue-1", title: "First", description: "Body", plan: "- [ ] Task",
      issue_categories: [{ category_id: "category-1" }], automation_override: null,
      encryption_attempted_at: "2026-12-01T00:00:00Z" })).toEqual({ id: "issue-1", title: "First",
      description: "Body", plan: "- [ ] Task", category_ids: ["category-1"] });
  });
});
