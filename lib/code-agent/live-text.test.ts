import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { CodeEvent } from "./events";
import {
  applyCodeLiveItems, CODE_LIVE_INTERVAL_MS, parseCodeLiveEnvelope, parseCodeLiveItems, CODE_LIVE_SNAPSHOT_MS, codeLiveDraftEvents, CodeLiveTextPublisher,
  pruneCodeLiveDrafts, type CodeLiveDrafts, type CodeLiveItem,
} from "./live-text";
import { CODE_TEXT_BATCH_MS, CodeSessionRecorder } from "./session-recorder";
import type { CodeSession } from "./sessions";
import { mergeCodeEvents } from "./session-state";
import { codeEventsToAssistantMessages } from "./to-assistant-messages";

/** MIN-1213: the text being written, sent in short batches and shown on the owner's other devices. */

const AT = "2026-12-18T10:00:00.000Z";
const delta = (seq: number, text: string, messageId = "m1"): CodeEvent =>
  ({ type: "text_delta", seq, at: AT, messageId, delta: text });

describe("CodeLiveTextPublisher", () => {
  let now = 0;
  let sent: CodeLiveItem[][];
  let answer: "sent" | "off" | Error;
  let publisher: CodeLiveTextPublisher;

  beforeEach(() => {
    vi.useFakeTimers();
    now = 0;
    sent = [];
    answer = "sent";
    publisher = new CodeLiveTextPublisher({
      now: () => now,
      publish: async (items) => {
        sent.push(items);
        if (answer instanceof Error) throw answer;
        return answer;
      },
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const tick = async (ms = CODE_LIVE_INTERVAL_MS) => {
    now += ms;
    await vi.advanceTimersByTimeAsync(ms);
  };

  it("sends a message whole first, then only what was added, then whole again for late pages", async () => {
    publisher.add([delta(3, "Hel"), delta(4, "lo")]);
    await tick();
    expect(sent).toEqual([[{ messageId: "m1", seq: 3, at: AT, start: 0, text: "Hello" }]]);

    publisher.add([delta(5, " world")]);
    await tick();
    expect(sent[1]).toEqual([{ messageId: "m1", seq: 3, at: AT, start: 5, text: " world" }]);

    now += CODE_LIVE_SNAPSHOT_MS;
    publisher.add([delta(6, "!")]);
    await tick();
    expect(sent[2]).toEqual([{ messageId: "m1", seq: 3, at: AT, start: 0, text: "Hello world!" }]);
  });

  it("sends nothing for a message whose final text arrived, nor after the turn ended", async () => {
    publisher.add([delta(3, "Hi"), { type: "text", seq: 4, at: AT, messageId: "m1", text: "Hi" }]);
    await tick();
    publisher.add([delta(5, "More", "m2"),
      { type: "turn_finished", seq: 6, at: AT, turnId: "t1", reason: "done" }]);
    await tick();
    expect(sent).toEqual([]);
  });

  it("stops for good when the instance says live text is off", async () => {
    answer = "off";
    publisher.add([delta(3, "Hi")]);
    await tick();
    publisher.add([delta(4, " there")]);
    await tick(CODE_LIVE_SNAPSHOT_MS);
    expect(sent).toHaveLength(1);
  });

  it("keeps going after a failed send", async () => {
    answer = new Error("offline");
    publisher.add([delta(3, "Hi")]);
    await tick();
    answer = "sent";
    publisher.add([delta(4, " there")]);
    await tick();
    expect(sent).toHaveLength(2);
  });
});

describe("following the text on another device", () => {
  const item = (start: number, text: string, messageId = "m1"): CodeLiveItem =>
    ({ messageId, seq: 3, at: AT, start, text });

  it("extends the text, and waits for a snapshot after a gap", () => {
    let drafts: CodeLiveDrafts = new Map();
    drafts = applyCodeLiveItems(drafts, [item(0, "Hello")]);
    drafts = applyCodeLiveItems(drafts, [item(5, " world")]);
    expect(drafts.get("m1")?.text).toBe("Hello world");

    // A page that joined late, or lost a batch, keeps what it has.
    const late = applyCodeLiveItems(new Map(), [item(11, "!")]);
    expect(late.size).toBe(0);
    const gap = applyCodeLiveItems(drafts, [item(40, "?")]);
    expect(gap).toBe(drafts);

    drafts = applyCodeLiveItems(drafts, [item(0, "Hello world!")]);
    expect(drafts.get("m1")?.text).toBe("Hello world!");
  });

  it("shows the draft where the message goes, until the saved text replaces it", () => {
    const saved: CodeEvent[] = [
      { type: "user_message", seq: 0, at: AT, text: "Explain" },
      { type: "turn_started", seq: 1, at: AT, turnId: "t1" },
    ];
    const drafts = applyCodeLiveItems(new Map(), [item(0, "It works")]);
    const live = codeLiveDraftEvents(pruneCodeLiveDrafts(drafts, saved));
    const shown = codeEventsToAssistantMessages(mergeCodeEvents(saved, live), { conversationId: "c1" });
    expect(shown.map((message) => message.content)).toEqual(["Explain", "It works"]);

    const final: CodeEvent[] = [...saved, { type: "text", seq: 9, at: AT, messageId: "m1", text: "It works well." }];
    const after = pruneCodeLiveDrafts(drafts, final);
    expect(after.size).toBe(0);
    // A late batch merged with the saved text never shows twice.
    const merged = codeEventsToAssistantMessages(mergeCodeEvents(final, codeLiveDraftEvents(drafts)), { conversationId: "c1" });
    expect(merged.map((message) => message.content)).toEqual(["Explain", "It works well."]);
  });

  it("drops a draft its turn ended without", () => {
    const drafts = applyCodeLiveItems(new Map(), [item(0, "Half a sen")]);
    const saved: CodeEvent[] = [{ type: "turn_finished", seq: 7, at: AT, turnId: "t1", reason: "interrupted" }];
    expect(pruneCodeLiveDrafts(drafts, saved).size).toBe(0);
  });
});

describe("the machine that runs the session", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("publishes the text being written next to the events it saves", async () => {
    const publishLive = vi.fn(async () => "sent" as const);
    const session = { id: "s1", status: "running", heartbeatAt: null } as unknown as CodeSession;
    const recorder = new CodeSessionRecorder({
      bridge: { attach: async () => null, onEvent: () => () => {} },
      append: async () => 0,
      update: async () => session,
      publishLive,
    }, { session, events: [] });

    recorder.receive({ sessionId: "s1", events: [delta(0, "Look"), delta(1, "ing")], ended: false });
    await vi.advanceTimersByTimeAsync(CODE_TEXT_BATCH_MS + CODE_LIVE_INTERVAL_MS);
    expect(publishLive).toHaveBeenCalledWith("s1", [{ messageId: "m1", seq: 0, at: AT, start: 0, text: "Looking" }]);

    // The CLI stopped: what it had not finished is not sent.
    recorder.receive({ sessionId: "s1", events: [delta(2, " more")], ended: true });
    await vi.advanceTimersByTimeAsync(CODE_LIVE_INTERVAL_MS);
    expect(publishLive).toHaveBeenCalledOnce();
    await recorder.dispose();
  });
});

describe("reading a batch or an envelope", () => {
  const valid = { messageId: "m1", seq: 3, at: AT, start: 0, text: "Hi" };

  it("keeps a well-formed batch and refuses any malformed item", () => {
    expect(parseCodeLiveItems({ items: [valid] })).toEqual([valid]);
    expect(parseCodeLiveItems({ items: [] })).toBeNull();
    expect(parseCodeLiveItems({ items: [{ ...valid, seq: -1 }] })).toBeNull();
    expect(parseCodeLiveItems({ items: [{ ...valid, at: "yesterday" }] })).toBeNull();
    expect(parseCodeLiveItems({ items: [{ ...valid, text: "x".repeat(32_001) }] })).toBeNull();
    expect(parseCodeLiveItems({ items: [valid, { ...valid, messageId: "" }] })).toBeNull();
    expect(parseCodeLiveItems({ items: Array.from({ length: 21 }, () => valid) })).toBeNull();
  });

  it("drops the fields Realtime adds to an envelope, and refuses a foreign one", () => {
    const envelope = { v: 1, sessionId: "s1", keyVersion: 1, iv: "A".repeat(16), data: "B".repeat(40) };
    expect(parseCodeLiveEnvelope({ ...envelope, id: "realtime-id" })).toEqual(envelope);
    expect(parseCodeLiveEnvelope({ ...envelope, v: 2 })).toBeNull();
    expect(parseCodeLiveEnvelope({ ...envelope, iv: "short" })).toBeNull();
    expect(parseCodeLiveEnvelope({ ...envelope, keyVersion: 0 })).toBeNull();
    expect(parseCodeLiveEnvelope("changed")).toBeNull();
  });
});
