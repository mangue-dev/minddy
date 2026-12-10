import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { PlanLimitError } from "./plan-limit-error";

const ensureIssueLimit = vi.fn();
const importIssuesIntoProject = vi.fn();
const createObjective = vi.fn();

vi.mock("@/lib/server/api-auth", () => ({
  getAuthedUser: async () => ({ ok: true, user: { id: "owner-1" } }),
}));
vi.mock("@/lib/server/project-access", () => ({
  getProjectAccess: async () => ({ isOwner: true, canWrite: true }),
}));
vi.mock("@/lib/server/entitlements", () => ({
  ensureIssueLimit: (...args: unknown[]) => ensureIssueLimit(...args),
}));
vi.mock("@/lib/server/import-issues", () => ({
  importIssuesIntoProject: (...args: unknown[]) => importIssuesIntoProject(...args),
}));
vi.mock("@/lib/server/import-context", () => ({
  loadImportContext: async () => ({ members: [], categories: [] }),
}));
vi.mock("@/lib/server/objectives", () => ({
  createObjective: (...args: unknown[]) => createObjective(...args),
}));
vi.mock("next-intl/server", () => ({ getTranslations: async () => (key: string) => key }));

const csvRoute = await import("@/app/api/projects/[id]/import/route");
const briefRoute = await import("@/app/api/projects/[id]/brief/apply/route");

const params = Promise.resolve({ id: "p1" });
const post = (url: string, body: unknown) =>
  new NextRequest(`https://www.minddy.app${url}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });

beforeEach(() => {
  ensureIssueLimit.mockReset().mockRejectedValue(new PlanLimitError("issue_limit_reached", { limit: 300 }));
  importIssuesIntoProject.mockReset();
  createObjective.mockReset();
});

// A bulk import must fit in the owner's plan as a single issue must (MIN-1106).
describe("bulk imports check the issue limit for the whole batch", () => {
  it("refuses a CSV import past the limit before inserting anything", async () => {
    const csv = "Title,Status\nFirst,Todo\nSecond,Done\n";
    const response = await csvRoute.POST(post("/api/projects/p1/import", { csv }), { params });
    expect(response.status).toBe(403);
    expect(ensureIssueLimit).toHaveBeenCalledWith("p1", 2);
    expect(importIssuesIntoProject).not.toHaveBeenCalled();
  });

  it("refuses a brief past the limit before creating its objectives", async () => {
    const proposal = {
      objectives: [{ key: "o1", name: "Launch", summary: "" }],
      issues: [{ key: "a", title: "First" }, { key: "b", title: "Second" }, { key: "c", title: "Third" }],
    };
    const response = await briefRoute.POST(post("/api/projects/p1/brief/apply", { proposal }), { params });
    expect(response.status).toBe(403);
    expect(ensureIssueLimit).toHaveBeenCalledWith("p1", 3);
    expect(createObjective).not.toHaveBeenCalled();
    expect(importIssuesIntoProject).not.toHaveBeenCalled();
  });
});
