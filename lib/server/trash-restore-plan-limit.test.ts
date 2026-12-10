import { beforeEach, describe, expect, it, vi } from "vitest";
import { PlanLimitError } from "./plan-limit-error";

const update = vi.fn();
const ensureProjectLimit = vi.fn();
const ensureIssueLimit = vi.fn();

/** A trashed project owned by `owner-1`, and an issue of project `p1`. */
function query(table: string) {
  const single = async () =>
    table === "projects" ? { data: { owner_id: "owner-1" }, error: null } : { data: { project_id: "p1" }, error: null };
  const chain: Record<string, unknown> = {};
  for (const name of ["select", "eq", "not", "is"]) chain[name] = () => chain;
  chain.maybeSingle = single;
  chain.update = (values: unknown) => {
    update(table, values);
    const done: Record<string, unknown> = {};
    for (const name of ["eq", "not", "select"]) done[name] = () => done;
    done.maybeSingle = async () => ({ data: { id: "x" }, error: null });
    return done;
  };
  return chain;
}

vi.mock("@/lib/supabase-service", () => ({ getServiceClient: () => ({ from: query }) }));
vi.mock("@/lib/server/pages", () => ({ restorePage: vi.fn(), trashPage: vi.fn() }));
vi.mock("@/lib/server/project-access", () => ({
  getProjectAccess: async () => ({ isOwner: true, canWrite: true }),
  writableProjectIds: vi.fn(),
}));
vi.mock("@/lib/server/entitlements", () => ({
  ensureProjectLimit: (...args: unknown[]) => ensureProjectLimit(...args),
  ensureIssueLimit: (...args: unknown[]) => ensureIssueLimit(...args),
}));

const { restoreItem } = await import("./trash");

beforeEach(() => {
  update.mockReset();
  ensureProjectLimit.mockReset().mockResolvedValue(undefined);
  ensureIssueLimit.mockReset().mockResolvedValue(undefined);
});

// The plan counts live rows only: a restore must fit as a creation does (MIN-1106).
describe("restoring from the trash respects the plan", () => {
  it("refuses a project past the owner's project limit, without restoring it", async () => {
    ensureProjectLimit.mockRejectedValue(new PlanLimitError("project_limit_reached", { limit: 3 }));
    const result = await restoreItem("project", "proj-1", "owner-1");
    expect(result).toMatchObject({ ok: false, status: 403, errorKey: "projectLimitReached" });
    expect(ensureProjectLimit).toHaveBeenCalledWith("owner-1");
    expect(update).not.toHaveBeenCalled();
  });

  it("refuses an issue past its project's issue limit", async () => {
    ensureIssueLimit.mockRejectedValue(new PlanLimitError("issue_limit_reached", { limit: 300 }));
    const result = await restoreItem("issue", "issue-1", "member-1");
    expect(result).toMatchObject({ ok: false, status: 403, errorKey: "issueLimitReached" });
    expect(ensureIssueLimit).toHaveBeenCalledWith("p1");
    expect(update).not.toHaveBeenCalled();
  });

  it("restores when the plan has room", async () => {
    expect(await restoreItem("issue", "issue-1", "member-1")).toEqual({ ok: true });
    expect(update).toHaveBeenCalledWith("issues", { deleted_at: null, deleted_by: null });
  });
});
