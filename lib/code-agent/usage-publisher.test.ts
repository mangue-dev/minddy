import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { CodeAgentCli } from "./capabilities";
import type { CodeCliStatus, CodeEventMessage } from "./desktop";
import type { CodeCliUsage } from "./usage";
import { CodeUsagePublisher } from "./usage-publisher";

const plan = (cli: CodeAgentCli, percent: number): CodeCliUsage =>
  ({ cli, windows: [{ period: "session", model: null, percent, resetsAt: null }] });
const WORK = "aaaaaaaaaaaa";

function setup() {
  const listeners = new Set<(message: CodeEventMessage) => void>();
  const bridge = {
    clis: vi.fn(async () => [
      { cli: "claude", installed: true, signedIn: true, accounts: [{ id: WORK, name: "Work", signedIn: true }] },
      { cli: "codex", installed: true, signedIn: false },
      { cli: "opencode", installed: false, signedIn: null },
    ] as unknown as CodeCliStatus[]),
    usage: vi.fn(async (cli: CodeAgentCli, accountId?: string | null): Promise<CodeCliUsage | null> => plan(cli, accountId ? 80 : 10)),
    onEvent: (handler: (message: CodeEventMessage) => void) => {
      listeners.add(handler);
      return () => void listeners.delete(handler);
    },
  };
  const send = vi.fn(async (_plans: Record<string, CodeCliUsage>) => {});
  const emit = (type: string) => listeners.forEach((listener) =>
    listener({ sessionId: "s1", events: [{ type }] } as unknown as CodeEventMessage));
  return { bridge, send, emit, publisher: new CodeUsagePublisher({ bridge, send }) };
}

describe("sending this computer's plans to the other devices (MIN-1431)", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("sends the plan of every account signed in, and reads nothing on its own", async () => {
    const { bridge, send, publisher } = setup();
    publisher.start();
    await vi.advanceTimersByTimeAsync(60 * 60_000);
    expect(bridge.usage).not.toHaveBeenCalled();
    await publisher.publish();
    expect(send).toHaveBeenCalledExactlyOnceWith({ claude: plan("claude", 10), [`claude:${WORK}`]: plan("claude", 80) });
  });

  it("sends them once for turns that end together, and no longer once stopped", async () => {
    const { send, emit, publisher } = setup();
    const stop = publisher.start();
    emit("turn_started");
    await vi.advanceTimersByTimeAsync(5_000);
    expect(send).not.toHaveBeenCalled();
    emit("turn_finished");
    emit("turn_finished");
    await vi.advanceTimersByTimeAsync(1_500);
    expect(send).toHaveBeenCalledOnce();
    emit("turn_finished");
    stop();
    await vi.advanceTimersByTimeAsync(5_000);
    expect(send).toHaveBeenCalledOnce();
  });

  it("shares one read between the devices that ask at once", async () => {
    const { bridge, send, publisher } = setup();
    await Promise.all([publisher.publish(), publisher.publish()]);
    expect(bridge.usage).toHaveBeenCalledTimes(2);
    expect(send).toHaveBeenCalledOnce();
  });

  it("keeps the last figures of a plan it fails to read, for a quarter of an hour", async () => {
    const { bridge, send, publisher } = setup();
    await publisher.publish();
    bridge.usage.mockImplementation(async (cli, accountId) => accountId ? plan(cli, 81) : null);
    await vi.advanceTimersByTimeAsync(10 * 60_000);
    await publisher.publish();
    expect(send).toHaveBeenLastCalledWith({ claude: plan("claude", 10), [`claude:${WORK}`]: plan("claude", 81) });
    await vi.advanceTimersByTimeAsync(6 * 60_000);
    await publisher.publish();
    expect(send).toHaveBeenLastCalledWith({ [`claude:${WORK}`]: plan("claude", 81) });
  });
});
