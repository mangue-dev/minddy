import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const { isDoneByCodeWork, updateIssueFields } = vi.hoisted(() => ({
  isDoneByCodeWork: vi.fn(),
  updateIssueFields: vi.fn(),
}));
vi.mock("@/lib/server/agent/issue-status-sync", () => ({ isDoneByCodeWork }));
vi.mock("@/lib/server/update-issue", async (original) => ({
  ...await original<typeof import("@/lib/server/update-issue")>(), updateIssueFields,
}));
const cycleRow = vi.hoisted(() => ({ current: null as { cycle_id: string | null } | null }));
vi.mock("@/lib/server/issue-store", () => ({
  issueStore: () => {
    const query: Record<string, unknown> = {};
    query.select = () => query;
    query.is = () => query;
    query.eq = () => query;
    query.maybeSingle = async () => ({ data: cycleRow.current });
    return query;
  },
}));

const {
  appendBlockToIssueText, applyPlanTaskChanges, setIssueCycleForAgent, updateIssueForAgent,
} = await import("./issue-operations");

beforeEach(() => {
  vi.clearAllMocks();
  updateIssueFields.mockResolvedValue({ ok: true });
  isDoneByCodeWork.mockResolvedValue(false);
});

const update = (input: Record<string, unknown>, reopen?: boolean) =>
  updateIssueForAgent({ issueId: "issue-1", actorId: "user-1", input, reopen });

describe("updateIssueForAgent", () => {
  it("leaves out a status other than done on an issue that code work completed", async () => {
    isDoneByCodeWork.mockResolvedValue(true);
    const outcome = await update({ status: "in_review", priority: "high" });
    expect(outcome.statusKept).toEqual({ requested: "in_review" });
    expect(updateIssueFields).toHaveBeenCalledWith(expect.objectContaining({ input: { priority: "high" } }));
  });

  it("writes nothing when the kept status was the only field", async () => {
    isDoneByCodeWork.mockResolvedValue(true);
    expect(await update({ status: "todo" })).toEqual({ result: null, statusKept: { requested: "todo" } });
    expect(updateIssueFields).not.toHaveBeenCalled();
  });

  it("does not ask when the status is done or the reopen flag is set", async () => {
    await update({ status: "done" });
    await update({ status: "todo" }, true);
    expect(isDoneByCodeWork).not.toHaveBeenCalled();
    expect(updateIssueFields).toHaveBeenCalledTimes(2);
  });

  it("lets the write through when the code work read fails", async () => {
    isDoneByCodeWork.mockRejectedValue(new Error("down"));
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const outcome = await update({ status: "todo" });
    expect(outcome.statusKept).toBeNull();
    expect(updateIssueFields).toHaveBeenCalledWith(expect.objectContaining({ input: { status: "todo" } }));
    log.mockRestore();
  });
});

describe("applyPlanTaskChanges", () => {
  const plan = "- [ ] first\n- [ ] second\n";

  it("flips the tasks named", () => {
    expect(applyPlanTaskChanges(plan, [{ index: 1, state: "completed" }])).toEqual({
      ok: true, plan: "- [ ] first\n- [x] second\n",
    });
  });

  it("refuses the whole batch when one index is stale", () => {
    expect(applyPlanTaskChanges(plan, [{ index: 0, state: "completed" }, { index: 5, state: "completed" }, { index: 5, state: "pending" }]))
      .toEqual({ ok: false, invalid: [5], taskCount: 2 });
  });
});

describe("appendBlockToIssueText", () => {
  it("reports an unknown section and a text that outgrows its cap", () => {
    expect(appendBlockToIssueText("- [ ] a\n", "plan", "- [ ] b", "Missing")).toEqual({ ok: false, reason: "sectionNotFound" });
    expect(appendBlockToIssueText("x".repeat(70_000), "description", "more", null))
      .toMatchObject({ ok: false, reason: "tooLong", cap: 65_536 });
  });

  it("keeps new checkboxes above the questions of a plan", () => {
    const next = appendBlockToIssueText("- [ ] a\n\n## Questions\n- [ ] why?\n", "plan", "- [ ] b", null);
    expect(next).toMatchObject({ ok: true });
    if (next.ok) expect(next.text.indexOf("- [ ] b")).toBeLessThan(next.text.indexOf("## Questions"));
  });
});

describe("setIssueCycleForAgent", () => {
  const base = { service: {} as never, issueId: "issue-1", actorId: "user-1", currentCycleId: "cycle-1" };

  it("never takes an issue out of a cycle that is not the user's current one", async () => {
    cycleRow.current = { cycle_id: "someone-elses" };
    expect(await setIssueCycleForAgent({ ...base, remove: true })).toEqual({ ok: false, notInCurrentCycle: true });
    expect(updateIssueFields).not.toHaveBeenCalled();
  });

  it("removes from the current cycle and adds without reading it", async () => {
    cycleRow.current = { cycle_id: "cycle-1" };
    expect(await setIssueCycleForAgent({ ...base, remove: true })).toEqual({ ok: true });
    expect(updateIssueFields).toHaveBeenLastCalledWith(expect.objectContaining({ input: { cycle_id: null } }));
    cycleRow.current = null;
    expect(await setIssueCycleForAgent({ ...base, remove: false })).toEqual({ ok: true });
    expect(updateIssueFields).toHaveBeenLastCalledWith(expect.objectContaining({ input: { cycle_id: "cycle-1" } }));
  });
});
