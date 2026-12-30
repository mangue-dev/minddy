import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { CodeEvent } from "./events";
import { CODE_TEXT_BATCH_MS, CodeSessionRecorder } from "./session-recorder";
import type { CodeSession } from "./sessions";

const AT = "2026-12-18T10:00:00.000Z";
const delta = (seq: number, text: string): CodeEvent => ({ type: "text_delta", seq, at: AT, messageId: "m1", delta: text });

let held: CodeEvent[];
let recorder: CodeSessionRecorder;
const changes = vi.fn();
const update = vi.fn();

beforeEach(() => {
  vi.useFakeTimers();
  changes.mockClear();
  update.mockClear();
  held = [];
  const session = { id: "s1", status: "running", heartbeatAt: null } as unknown as CodeSession;
  recorder = new CodeSessionRecorder({
    bridge: { attach: async () => ({ running: true, events: held }) as never, onEvent: () => () => {} },
    append: async () => 0,
    update: async (_id, change) => {
      update(change);
      return session;
    },
  }, { session, events: [] });
  recorder.started();
  recorder.watch(changes);
});
afterEach(async () => {
  await recorder.dispose();
  vi.useRealTimers();
});

const receive = (...events: CodeEvent[]) => recorder.receive({ sessionId: "s1", events, ended: false });
const seqs = () => recorder.state().events.map((event) => event.seq);

it("takes live text in batches, so a fast answer redraws the chat a few times a second", () => {
  for (let seq = 0; seq < 30; seq += 1) receive(delta(seq, "word "));
  expect(changes).not.toHaveBeenCalled();
  vi.advanceTimersByTime(CODE_TEXT_BATCH_MS);
  expect(changes).toHaveBeenCalledOnce();
  expect(seqs()).toHaveLength(30);
});

it("shows anything else at once, after the text before it", () => {
  receive(delta(0, "Reading"));
  receive({ type: "tool_started", seq: 1, at: AT, callId: "c1", tool: "Read", kind: "read" } as unknown as CodeEvent);
  expect(seqs()).toEqual([0, 1]);
});

it("keeps the text waiting when the CLI ends, is attached again or starts anew", async () => {
  receive(delta(0, "a"));
  expect(recorder.nextSeq).toBe(1);
  receive(delta(1, "b"));
  held = [delta(1, "b"), delta(2, "c")];
  await recorder.attach();
  expect(seqs()).toEqual([0, 1, 2]);
  receive(delta(3, "d"));
  recorder.receive({ sessionId: "s1", events: [], ended: true });
  expect(seqs()).toEqual([0, 1, 2, 3]);
});

it("keeps the heartbeat while a background command outlives the turn, the session idle (MIN-1334)", async () => {
  const beats = async () => {
    update.mockClear();
    await vi.advanceTimersByTimeAsync(3 * 60_000);
    return update.mock.calls.filter(([change]) => change.heartbeat).length;
  };
  receive({ type: "turn_started", seq: 0, at: AT, turnId: "t1" },
    { type: "background_command", seq: 1, at: AT, toolId: "dev", state: "running" },
    { type: "turn_finished", seq: 2, at: AT, turnId: "t1", reason: "done" });
  expect(recorder.status).toBe("idle");
  expect(await beats()).toBeGreaterThan(0);
  receive({ type: "background_command", seq: 3, at: AT, toolId: "dev", state: "done" });
  expect(await beats()).toBe(0);
});

it("keeps an account picked while an earlier change is saved, and takes the server's word once it is (MIN-1280)", async () => {
  const saves: Array<{ answer: (session: CodeSession) => void }> = [];
  const session = { id: "s1", status: "idle", heartbeatAt: null, accountId: "aaaaaaaaaaaa", model: "opus" } as unknown as CodeSession;
  const slow = new CodeSessionRecorder({
    bridge: { attach: async () => null, onEvent: () => () => {} } as never,
    append: async () => 0,
    update: () => new Promise((resolve) => saves.push({ answer: resolve })),
  }, { session, events: [] });
  void slow.patch({ title: "Form" });
  slow.preview({ accountId: null });
  void slow.patch({ accountId: null });
  await vi.waitFor(() => expect(saves).toHaveLength(1));

  // Answered from before the pick: the next message still leaves with the new account.
  saves[0].answer({ ...session, model: "sonnet" });
  await vi.waitFor(() => expect(saves).toHaveLength(2));
  expect(slow.state().session).toMatchObject({ accountId: null, model: "sonnet" });

  saves[1].answer({ ...session, accountId: "bbbbbbbbbbbb" });
  await vi.waitFor(() => expect(slow.state().session.accountId).toBe("bbbbbbbbbbbb"));
  await slow.dispose();
});
