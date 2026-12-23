import { describe, expect, it, vi } from "vitest";
import { createRunningAgentStore, shownCodeStatus, type RunningCodeAgent } from "./running-agents";

const agent = (sessionId: string, issueIds: string[], change: Partial<RunningCodeAgent> = {}): RunningCodeAgent => ({
  sessionId, issueIds, status: "running", cli: "claude", deviceId: "d1", model: "opus", effort: null, turnKind: null,
  owner: { id: "u1", name: "Camille", avatarSeed: null }, ...change,
});

describe("createRunningAgentStore", () => {
  it("tells only the issues whose agents changed", () => {
    const store = createRunningAgentStore();
    store.update([agent("a", ["i1"]), agent("b", ["i2", "i3"])]);
    const heard = { i1: vi.fn(), i2: vi.fn(), i3: vi.fn() };
    for (const [id, listener] of Object.entries(heard)) store.subscribe(id, listener);
    const first = store.get("i1");

    // The same answer read again, as a poll brings it.
    store.update([agent("a", ["i1"]), agent("b", ["i2", "i3"])]);
    expect(store.get("i1")).toBe(first);
    store.update([agent("a", ["i1"]), agent("b", ["i2"], { status: "waiting_input" })]);

    expect(heard.i1).not.toHaveBeenCalled();
    expect(heard.i2).toHaveBeenCalledTimes(1);
    expect(heard.i3).toHaveBeenCalledTimes(1);
    expect(store.get("i2")).toMatchObject([{ status: "waiting_input" }]);
    expect(store.get("i3")).toEqual([]);
  });
});

describe("shownCodeStatus", () => {
  it("shows a working session its computer stopped reporting as idle, and keeps a failure", () => {
    const now = Date.parse("2026-12-17T10:10:00Z");
    const old = { heartbeatAt: "2026-12-17T10:01:00Z", updatedAt: "2026-12-17T10:01:00Z" };
    expect(shownCodeStatus({ ...old, status: "running" }, now)).toBe("idle");
    expect(shownCodeStatus({ ...old, heartbeatAt: "2026-12-17T10:09:00Z", status: "waiting_input" }, now)).toBe("waiting_input");
    expect(shownCodeStatus({ ...old, status: "error" }, now)).toBe("error");
  });
});
