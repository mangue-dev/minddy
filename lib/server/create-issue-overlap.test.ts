import { beforeEach, describe, expect, it, vi } from "vitest";
import { PlanLimitError } from "@/lib/server/plan-limit-error";

/**
 * Creation overlaps its independent reads (MIN-910): the database checks run
 * side by side, and the issue number is drawn while Smart Fill's model
 * writes. A refusal must not depend on which read answered first, and the
 * model must still run only once every check has passed.
 */

const log: string[] = [];
const control = vi.hoisted(() => ({
  limitError: null as Error | null,
  objectiveExists: true,
  parentObjective: null as string | null,
  payer: { userId: "member-1", scope: "created" as const, title: false } as unknown,
  /** Settles the model pass; the test decides when. */
  releaseModel: () => {},
  mentionsWithinProject: undefined as boolean | undefined,
}));

vi.mock("next/server", () => ({ after: () => {} }));
vi.mock("@/lib/server/entitlements", () => ({
  ensureIssueLimit: async () => {
    log.push("limit");
    if (control.limitError) throw control.limitError;
  },
  canUseSmartAssign: async () => false,
}));
vi.mock("@/lib/server/tenancy", () => ({
  userCanBeAssigned: async () => true,
  objectiveInProject: async () => {
    log.push("objective");
    return control.objectiveExists;
  },
}));
vi.mock("@/lib/server/smart-fill", () => ({
  resolveSmartFillPayer: async () => {
    log.push("payer");
    return control.payer;
  },
  runSmartFill: (input: { mentionsWithinProject?: boolean }) => {
    control.mentionsWithinProject = input.mentionsWithinProject;
    log.push("model:start");
    return new Promise((resolve) => {
      control.releaseModel = () => {
        log.push("model:end");
        resolve({ effort: "m" });
      };
    });
  },
}));
vi.mock("@/lib/server/smart-fill-title", () => ({
  generateIssueTitle: async () => null,
  fallbackIssueTitle: () => null,
}));
vi.mock("@/lib/server/smart-fill-ownership", () => ({ recordSmartFillOwnership: async () => {} }));
vi.mock("@/lib/server/attachments", () => ({
  parseResourcesInput: () => [],
  copyResourcesToProject: async () => [],
  insertAttachments: async () => {},
}));
vi.mock("@/lib/server/issue-event-store", async (original) => ({
  ...(await original<object>()),
  insertEvents: async () => {},
}));
vi.mock("@/lib/server/smart-assign", () => ({
  isSmartAssignEligibleStatus: () => false,
  applySmartAssign: async () => null,
}));
vi.mock("@/lib/server/issue-ai-pass", () => ({ scheduleIssueAiPass: () => {} }));
vi.mock("@/lib/server/posthog", () => ({ captureServerEventAfter: () => {}, captureServerEvent: () => {} }));

function table(name: string) {
  let inserted: Record<string, unknown> | null = null;
  const query: Record<string, unknown> = {};
  for (const method of ["select", "eq", "is", "in", "order"]) query[method] = () => query;
  query.insert = (row: Record<string, unknown>) => {
    inserted = { id: "issue-1", created_at: "2026-12-09T00:00:00Z", status: "backlog", priority: "none", ...row };
    log.push(`insert:${name}`);
    return query;
  };
  query.single = async () => ({ data: inserted, error: null });
  query.maybeSingle = async () => ({
    data: name === "issues" ? { id: "parent-1", project_id: "project-1", parent_id: null, objective_id: control.parentObjective } : null,
    error: null,
  });
  query.then = (resolve: (value: unknown) => unknown) => Promise.resolve({ data: [], error: null }).then(resolve);
  return query;
}

vi.mock("@/lib/supabase-service", () => ({
  getServiceClient: () => ({
    from: (name: string) => table(name),
    rpc: (fn: string) => ({
      then: (resolve: (value: unknown) => unknown) => {
        log.push(`rpc:${fn}`);
        return Promise.resolve({ data: 7, error: null }).then(resolve);
      },
    }),
  }),
}));

const { createIssueForProject } = await import("@/lib/server/create-issue");
const create = (input: Record<string, unknown>) =>
  createIssueForProject({ projectId: "project-1", actorId: "member-1", input: { title: "A ticket", ...input } });
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

beforeEach(() => {
  log.length = 0;
  control.limitError = null;
  control.objectiveExists = true;
  control.parentObjective = null;
  control.payer = { userId: "member-1", scope: "created", title: false };
  control.releaseModel = () => {};
});

describe("creation overlaps its independent reads", () => {
  it("refuses on the plan limit first, whatever else fails beside it", async () => {
    control.limitError = new PlanLimitError("issue_limit_reached", { limit: 50 });
    control.objectiveExists = false;
    const result = await create({ objective_id: "objective-elsewhere" });
    expect(result).toMatchObject({ ok: false, errorKey: "issueLimitReached", params: { limit: 50 } });
    expect(log).not.toContain("model:start");
    expect(log).not.toContain("rpc:next_issue_number");
  });

  it("starts the payer read with the checks but never the model on a refused creation", async () => {
    control.objectiveExists = false;
    const result = await create({ objective_id: "objective-elsewhere" });
    expect(result).toMatchObject({ ok: false, errorKey: "objectiveNotFound" });
    expect(log.slice(0, 3).sort()).toEqual(["limit", "objective", "payer"]);
    expect(log).not.toContain("model:start");
  });

  it("draws the issue number while the model writes", async () => {
    const pending = create({});
    await settle();
    expect(log).toContain("model:start");
    expect(log).toContain("rpc:next_issue_number");
    expect(log).not.toContain("insert:issues");
    control.releaseModel();
    const result = await pending;
    expect(result.ok).toBe(true);
    expect(log.indexOf("insert:issues")).toBeGreaterThan(log.indexOf("model:end"));
    if (result.ok) expect(result.issue).toMatchObject({ number: 7, effort: "m" });
  });

  it("ignores the payer once a parent's objective leaves nothing to fill", async () => {
    control.parentObjective = "objective-1";
    const result = await create({ parent_id: "parent-1", priority: "high", effort: "s", category_ids: ["category-1"] });
    expect(result.ok).toBe(true);
    expect(log).toContain("payer");
    expect(log).not.toContain("model:start");
  });
});

describe("the mentions Smart Fill may read (MIN-1350)", () => {
  const scopeOf = async (extra: Record<string, unknown>) => {
    const pending = createIssueForProject({
      projectId: "project-1", actorId: "member-1", input: { title: "A ticket" }, ...extra,
    });
    await settle();
    control.releaseModel();
    await pending;
    return control.mentionsWithinProject;
  };

  it("reaches the author's other projects only for a text they wrote themselves", async () => {
    expect(await scopeOf({})).toBe(false);
    expect(await scopeOf({ mcpKeyId: "key-1" })).toBe(true);
    expect(await scopeOf({ integrationId: "integration-1" })).toBe(true);
    expect(await scopeOf({ smartFillOwnerTriage: true })).toBe(true);
    expect(await scopeOf({ actorId: "member-2" })).toBe(true);
  });
});
