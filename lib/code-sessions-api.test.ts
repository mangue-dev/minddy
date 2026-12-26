import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const read = vi.hoisted(() => vi.fn<() => Promise<Response>>());
vi.mock("./client-read", () => ({ fetchClientRead: read }));

const { waitForCodeCommandApi } = await import("./code-sessions-api");

const answer = (state: Record<string, unknown>) => async () => Response.json({ command: { id: "c1", reason: null, ...state } });
const unreachable = async () => { throw new TypeError("Failed to fetch"); };

describe("waiting for a command another computer runs (MIN-1344)", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  function wait() {
    const onCloning = vi.fn();
    const outcome = vi.fn();
    void waitForCodeCommandApi("c1", { onCloning }).then(outcome);
    return { onCloning, outcome };
  }

  it("counts a command still running after a minute and a half as started", async () => {
    read.mockImplementation(answer({ status: "taken" }));
    const { onCloning, outcome } = wait();
    await vi.advanceTimersByTimeAsync(95_000);
    expect(outcome).toHaveBeenCalledWith(expect.objectContaining({ status: "taken" }));
    expect(onCloning).not.toHaveBeenCalled();
  });

  it("waits for as long as the repository is cloned, and hears a clone that fails at its end", async () => {
    read.mockImplementation(answer({ status: "taken", cloning: true }));
    const { onCloning, outcome } = wait();
    await vi.advanceTimersByTimeAsync(20 * 60_000);
    expect(outcome).not.toHaveBeenCalled();
    expect(onCloning.mock.calls).toEqual([[true]]);

    read.mockImplementation(answer({ status: "failed", reason: "clone_failed" }));
    await vi.advanceTimersByTimeAsync(1_000);
    expect(outcome).toHaveBeenCalledWith(expect.objectContaining({ status: "failed", reason: "clone_failed" }));
  });

  it("gives the CLI its own time to start once the clone is over", async () => {
    read.mockImplementation(answer({ status: "taken", cloning: true }));
    const { onCloning, outcome } = wait();
    await vi.advanceTimersByTimeAsync(5 * 60_000);
    read.mockImplementation(answer({ status: "taken" }));
    await vi.advanceTimersByTimeAsync(60_000);
    expect(onCloning.mock.calls).toEqual([[true], [false]]);
    expect(outcome).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(35_000);
    expect(outcome).toHaveBeenCalledWith(expect.objectContaining({ status: "taken" }));
  });

  it("reads again after a sleep during the clone, rather than calling the start failed", async () => {
    read.mockImplementation(answer({ status: "taken", cloning: true }));
    const { outcome } = wait();
    await vi.advanceTimersByTimeAsync(10_000);
    // A phone that wakes up: minutes went by, and its first reads find no network.
    vi.setSystemTime(Date.now() + 10 * 60_000);
    read.mockImplementation(unreachable);
    await vi.advanceTimersByTimeAsync(5_000);
    expect(outcome).not.toHaveBeenCalled();
    read.mockImplementation(answer({ status: "done" }));
    await vi.advanceTimersByTimeAsync(1_000);
    expect(outcome).toHaveBeenCalledWith(expect.objectContaining({ status: "done" }));
  });
});
