import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CodeEventPersister } from "./event-persister";
import type { CodeEvent } from "./events";

const at = "2026-12-17T10:00:00.000Z";
const text = (seq: number): CodeEvent => ({ seq, at, type: "text", messageId: `m${seq}`, text: "hi" });
const delta = (seq: number): CodeEvent => ({ seq, at, type: "text_delta", messageId: "m", delta: "h" });

describe("CodeEventPersister", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("saves new events every few seconds, live deltas and saved events left out", async () => {
    const append = vi.fn(async () => 1);
    const persister = new CodeEventPersister({ append, persistedSeq: 1 });
    persister.add([text(0), text(1), delta(2), text(3)]);
    expect(append).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(5_000);
    expect(append).toHaveBeenCalledWith([text(3)]);
    expect(persister.persistedSeq).toBe(3);
    expect(persister.hasPending).toBe(false);
  });

  it("saves at once when asked, and keeps a failed batch for the next attempt", async () => {
    const append = vi.fn<(events: CodeEvent[]) => Promise<number>>()
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValue(2);
    const onError = vi.fn();
    const persister = new CodeEventPersister({ append, persistedSeq: -1, onError });
    persister.add([text(0), text(1)]);
    await persister.flush();
    expect(onError).toHaveBeenCalledOnce();
    expect(persister.hasPending).toBe(true);
    await vi.advanceTimersByTimeAsync(5_000);
    expect(append).toHaveBeenLastCalledWith([text(0), text(1)]);
    expect(persister.persistedSeq).toBe(1);
  });

  it("leaves out an event the API would refuse, so the ones after it are saved", async () => {
    const append = vi.fn(async () => 1);
    const persister = new CodeEventPersister({ append, persistedSeq: -1 });
    persister.add([{ ...text(0), messageId: "" } as CodeEvent, text(1)]);
    await persister.flush();
    expect(append).toHaveBeenCalledWith([text(1)]);
  });

  it.each(["message_read", "message_failed"] as const)("goes on without `%s` when an older instance refuses it (MIN-1406)", async (type) => {
    const read = (seq: number): CodeEvent => ({ seq, at, type, messageId: "m" });
    const append = vi.fn(async (events: CodeEvent[]) => {
      if (events.some((event) => event.type === type)) throw Object.assign(new Error("HTTP 400: invalid"), { status: 400 });
      return events.length;
    });
    const persister = new CodeEventPersister({ append, persistedSeq: -1 });
    persister.add([text(0), read(1), text(2)]);
    await persister.flush();
    expect(append).toHaveBeenLastCalledWith([text(0), text(2)]);
    expect(persister.hasPending).toBe(false);
    persister.add([read(3), text(4)]);
    await persister.flush();
    expect(append.mock.calls.slice(2)).toEqual([[[text(4)]]]);
  });

  it("sends what arrives during a save right after it, and saves the rest when disposed", async () => {
    let release: () => void = () => {};
    const append = vi.fn((events: CodeEvent[]) => new Promise<number>((resolve) => {
      release = () => resolve(events.length);
    }));
    const persister = new CodeEventPersister({ append, persistedSeq: -1 });
    persister.add([text(0)]);
    const first = persister.flush();
    persister.add([text(1)]);
    const second = persister.flush();
    release();
    await vi.waitFor(() => expect(append).toHaveBeenCalledTimes(2));
    release();
    await Promise.all([first, second]);
    expect(append.mock.calls.map(([events]) => events.map((event) => event.seq))).toEqual([[0], [1]]);

    persister.add([text(2)]);
    const disposed = persister.dispose();
    release();
    await disposed;
    expect(persister.persistedSeq).toBe(2);
    persister.add([text(3)]);
    await vi.advanceTimersByTimeAsync(10_000);
    expect(append).toHaveBeenCalledTimes(3);
  });
});
