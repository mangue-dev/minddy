import { describe, expect, it } from "vitest";
import {
  buildAssistantBlocks,
  copyableMessageIds,
  type AssistantTurn,
} from "./assistant-turns";
import type { AssistantMessage, AssistantToolCall } from "./assistant-types";

/**
 * Numo's thread in turns. What these tests hold is the promise to the
 * reader: while Numo works they see the work, and at the end they see the
 * answer, never the whole turn as one block and never text that jumps from
 * place to place as the stream goes on.
 */

function msg(
  id: string,
  role: AssistantMessage["role"],
  content: string | null,
  extra: Partial<AssistantMessage> = {},
): AssistantMessage {
  return {
    id,
    conversation_id: "c1",
    role,
    content,
    tool_calls: null,
    tool_call_id: null,
    tool_name: null,
    metadata: {},
    created_at: "2026-07-26T10:00:00.000Z",
    ...extra,
  };
}

function call(name: string, id = name): AssistantToolCall {
  return { id, type: "function", function: { name, arguments: "{}" } };
}

const turns = (blocks: ReturnType<typeof buildAssistantBlocks>) =>
  blocks.filter((b): b is AssistantTurn => b.kind === "turn");

describe("buildAssistantBlocks", () => {
  it("leaves a direct answer as it is (no accordion to open)", () => {
    const blocks = buildAssistantBlocks([
      msg("u1", "user", "hi"),
      msg("a1", "assistant", "Hello!"),
    ]);
    expect(blocks.map((b) => b.kind)).toEqual(["message", "message"]);
  });

  it("keeps the turn of a direct answer of several lines, whose time still shows (MIN-1326)", () => {
    const [turn] = turns(buildAssistantBlocks([
      msg("u1", "user", "compare them"),
      msg("a1", "assistant", "The first is faster.\n\nThe second is simpler."),
      msg("u2", "user", "thanks"),
      msg("a2", "assistant", "Any time."),
    ]));
    expect(turn).toMatchObject({ work: [], active: false });
    expect(turn.summary?.id).toBe("a1");
  });

  it("keeps the last direct answer in its turn for a host that draws live turns", () => {
    const history = [
      msg("u1", "user", "hi"), msg("a1", "assistant", "Hello!"),
      msg("u2", "user", "thanks"), msg("a2", "assistant", "Any time."),
    ];
    const running = turns(buildAssistantBlocks(history, { active: true, keepLastTurn: true })).at(-1)!;
    const blocks = buildAssistantBlocks(history, { keepLastTurn: true });
    expect(blocks.map((b) => b.kind)).toEqual(["message", "message", "message", "turn"]);
    const [last] = turns(blocks);
    expect(last).toMatchObject({ key: running.key, work: [], active: false });
    expect(last.summary?.id).toBe("a2");
    expect([...copyableMessageIds(blocks)]).toEqual(["a1", "a2"]);
  });

  it("keeps text that comes with tool calls in the work while the turn runs", () => {
    // Between the call and what follows nothing is pending: the text must not
    // leave the accordion for that moment.
    const history = [
      msg("u1", "user", "go ahead"),
      msg("a1", "assistant", "Looking at the tickets…", { tool_calls: [call("list_issues")] }),
    ];
    const [turn] = turns(buildAssistantBlocks(history, { active: true }));
    expect(turn.work.map((m) => m.id)).toEqual(["a1"]);
    expect(turn.summary).toBeNull();
  });

  it("keeps reasoning as work while leaving the direct answer outside", () => {
    const blocks = buildAssistantBlocks([
      msg("u1", "user", "explain this"),
      msg("a1", "assistant", "Here is the answer.", {
        metadata: {
          reasoning: { text: "I checked the context.", durationMs: 900 },
        },
      }),
    ]);
    const [turn] = turns(blocks);

    expect(blocks.map((block) => block.kind)).toEqual(["message", "turn"]);
    expect(turn.work).toEqual([]);
    expect(turn.summary?.id).toBe("a1");
  });

  it("folds the turn's work and keeps the final answer outside", () => {
    const blocks = buildAssistantBlocks([
      msg("u1", "user", "create a ticket"),
      msg("a1", "assistant", "On it.", { tool_calls: [call("create_issue")] }),
      msg("t1", "tool", "{}", { tool_call_id: "create_issue" }),
      msg("a2", "assistant", "Created: MIN-42."),
    ]);
    const [turn] = turns(blocks);
    expect(turn.work.map((m) => m.id)).toEqual(["a1"]);
    expect(turn.summary?.id).toBe("a2");
    expect(turn.active).toBe(false);
  });

  it("keeps user messages visible and separates turns", () => {
    const blocks = buildAssistantBlocks([
      msg("u1", "user", "one"),
      msg("a1", "assistant", null, { tool_calls: [call("list_issues")] }),
      msg("a2", "assistant", "Here you go."),
      msg("u2", "user", "two"),
      msg("a3", "assistant", null, { tool_calls: [call("list_issues", "c2")] }),
      msg("a4", "assistant", "Here you go too."),
    ]);
    expect(blocks.map((b) => (b.kind === "message" ? b.message.id : "turn"))).toEqual([
      "u1",
      "turn",
      "u2",
      "turn",
    ]);
  });

  it("times the turn from the user's send to the answer", () => {
    const blocks = buildAssistantBlocks([
      msg("u1", "user", "go ahead", { created_at: "2026-07-26T10:00:00.000Z" }),
      msg("a1", "assistant", null, {
        tool_calls: [call("list_issues")],
        created_at: "2026-07-26T10:00:04.000Z",
      }),
      msg("a2", "assistant", "Done.", { created_at: "2026-07-26T10:00:09.000Z" }),
    ]);
    const [turn] = turns(blocks);
    expect(turn.startedAt).toBe("2026-07-26T10:00:00.000Z");
    expect(turn.endedAt).toBe("2026-07-26T10:00:09.000Z");
  });

  it("keeps the timer running on the active turn, with the answer in progress already outside", () => {
    // The final text has arrived but the loop is still running: it stays
    // under the accordion, where it streamed, instead of jumping into the work
    // and back out at the end of the turn.
    const blocks = buildAssistantBlocks(
      [
        msg("u1", "user", "go ahead"),
        msg("a1", "assistant", null, { tool_calls: [call("list_issues")] }),
        msg("a2", "assistant", "Here is the result."),
      ],
      { active: true },
    );
    const [turn] = turns(blocks);
    expect(turn.active).toBe(true);
    expect(turn.endedAt).toBeNull();
    expect(turn.work.map((m) => m.id)).toEqual(["a1"]);
    expect(turn.summary?.id).toBe("a2");
  });

  it("sends the narration back into the work as soon as the turn moves on", () => {
    // The turn moved on (a tool call, or new text being written): the text
    // received just before is no longer the turn's answer, and cannot stay
    // under work newer than itself.
    const blocks = buildAssistantBlocks(
      [
        msg("u1", "user", "go ahead"),
        msg("a1", "assistant", "Looking at the tickets…", {
          tool_calls: [call("list_issues")],
        }),
      ],
      { active: true, pendingWork: true },
    );
    const [turn] = turns(blocks);
    expect(turn.work.map((m) => m.id)).toEqual(["a1"]);
    expect(turn.summary).toBeNull();
  });

  it("opens an active turn before anything is produced (timer of the work in progress)", () => {
    const blocks = buildAssistantBlocks([msg("u1", "user", "go ahead")], {
      active: true,
    });
    const [turn] = turns(blocks);
    expect(turn.work).toEqual([]);
    expect(turn.summary).toBeNull();
  });

  it("does not reuse the opening message's id as the turn key", () => {
    // The user message renders as a sibling block of the turn: two React
    // children with the same key make React duplicate or drop nodes.
    const blocks = buildAssistantBlocks(
      [msg("u1", "user", "go ahead"), msg("a1", "assistant", "Here you go.")],
      { active: true, pendingWork: true },
    );
    const keys = blocks.map((b) => (b.kind === "message" ? b.message.id : b.key));
    expect(new Set(keys).size).toBe(keys.length);
  });

  it("keeps the same key from the active turn to the finished one (animated close)", () => {
    const history = [
      msg("u1", "user", "go ahead"),
      msg("a1", "assistant", null, { tool_calls: [call("list_issues")] }),
    ];
    const during = turns(buildAssistantBlocks(history, { active: true }))[0];
    const after = turns(
      buildAssistantBlocks([...history, msg("a2", "assistant", "Done.")]),
    )[0];
    expect(during.key).toBe(after.key);
  });

  it("keeps an ask_user round going: the answer rides inside the same turn", () => {
    // The question is a pause mid-work, not its end: no second accordion, the
    // round keeps its key (hence its WorkAccordion instance) across the pause.
    const blocks = buildAssistantBlocks([
      msg("u1", "user", "sort my tickets"),
      msg("a1", "assistant", null, { tool_calls: [call("list_issues")] }),
      msg("a2", "assistant", null, { tool_calls: [call("ask_user")] }),
      msg("u2", "user", "ok for the duplicates"),
      msg("a3", "assistant", "All sorted."),
    ]);
    expect(blocks.map((b) => (b.kind === "message" ? b.message.id : "turn"))).toEqual([
      "u1",
      "turn",
    ]);
    const [turn] = turns(blocks);
    expect(turn.key).toBe("turn-u1");
    expect(turn.work.map((m) => m.id)).toEqual(["a1", "a2"]);
    expect(turn.summary?.id).toBe("a3");
  });

  it("keeps the pending question in the work of the open round", () => {
    // While Numo waits for the answers (active), the ask_user message stays
    // folded IN the accordion instead of surfacing as a pseudo-response.
    const blocks = buildAssistantBlocks(
      [
        msg("u1", "user", "sort my tickets"),
        msg("a1", "assistant", null, { tool_calls: [call("list_issues")] }),
        msg("a2", "assistant", null, { tool_calls: [call("ask_user")] }),
      ],
      { active: true },
    );
    const [turn] = turns(blocks);
    expect(turn.active).toBe(true);
    expect(turn.work.map((m) => m.id)).toEqual(["a1", "a2"]);
    expect(turn.summary).toBeNull();
  });

  it("opens a fresh turn for a message that is not an ask_user answer", () => {
    const blocks = buildAssistantBlocks([
      msg("u1", "user", "one"),
      msg("a1", "assistant", null, { tool_calls: [call("ask_user")] }),
      msg("u2", "user", "here is my answer"),
      msg("a2", "assistant", "Thanks!"),
      msg("u3", "user", "something else"),
    ]);
    expect(blocks.map((b) => (b.kind === "message" ? b.message.id : "turn"))).toEqual([
      "u1",
      "turn",
      "u3",
    ]);
    const [first] = turns(blocks);
    expect(first.summary?.id).toBe("a2");
  });

  it("treats a seed proposal as the end of the turn", () => {
    // MIN-173: the review card lives on this message. Folded into the work,
    // it would hide behind a closed accordion, yet it is what the user must
    // act on, and nothing is created until they do.
    const blocks = buildAssistantBlocks([
      msg("u1", "user", "help me start this project"),
      msg("a1", "assistant", null, { tool_calls: [call("list_issues")] }),
      msg("a2", "assistant", null, { tool_calls: [call("propose_backlog")] }),
    ]);
    const [turn] = turns(blocks);
    expect(turn.work.map((m) => m.id)).toEqual(["a1"]);
    expect(turn.summary?.id).toBe("a2");
  });

  it("shows a turn stopped before its answer as it is", () => {
    // A send cancelled during a tool call has no answer to show, so the little
    // work done is not hidden behind a closed accordion.
    const blocks = buildAssistantBlocks([
      msg("u1", "user", "go ahead"),
      msg("a1", "assistant", null, { tool_calls: [call("list_issues")] }),
    ]);
    expect(blocks.map((b) => (b.kind === "message" ? b.message.id : "turn"))).toEqual([
      "u1",
      "turn",
    ]);
    expect(turns(blocks)[0].work.map((m) => m.id)).toEqual(["a1"]);
  });

  it("ignores tool and system messages", () => {
    const blocks = buildAssistantBlocks([
      msg("s1", "system", "prompt"),
      msg("u1", "user", "hi"),
      msg("t1", "tool", "{}", { tool_call_id: "x" }),
      msg("a1", "assistant", "Hello!"),
    ]);
    expect(blocks.map((b) => (b.kind === "message" ? b.message.id : "turn"))).toEqual([
      "u1",
      "a1",
    ]);
  });

  it("produces nothing for an empty conversation", () => {
    expect(buildAssistantBlocks([])).toEqual([]);
  });
});

/**
 * The Copy button goes on the answer, not on every message. What is folded
 * into the accordion is intermediate work, not something to take away.
 */
describe("copyableMessageIds", () => {
  const ids = (messages: AssistantMessage[], active = false) =>
    copyableMessageIds(
      buildAssistantBlocks(messages, { active, pendingWork: active }),
    );

  it("marks only the turn's answer, never the folded work", () => {
    const got = ids([
      msg("u1", "user", "create a ticket"),
      msg("a1", "assistant", "On it.", {
        tool_calls: [call("create_issue")],
      }),
      msg("t1", "tool", "{}", { tool_call_id: "create_issue" }),
      msg("a2", "assistant", "Created: MIN-42."),
    ]);
    expect([...got]).toEqual(["a2"]);
  });

  it("marks a direct answer, which has nothing to fold", () => {
    const got = ids([
      msg("u1", "user", "hi"),
      msg("a1", "assistant", "Hello!"),
    ]);
    expect([...got]).toEqual(["a1"]);
  });

  it("marks nothing while the turn works", () => {
    // Narration written, then a tool call: this text is work in progress,
    // not an answer, so it gets no Copy button.
    const got = ids(
      [
        msg("u1", "user", "go ahead"),
        msg("a1", "assistant", "Looking at the tickets…"),
      ],
      true,
    );
    expect([...got]).toEqual([]);
  });

  it("does not mark the tail of an active turn between two rounds either", () => {
    // A round finished while tools run: nothing streams, so the narration
    // sits in the answer's position for a while. Without this guard the
    // button landed under each latest message throughout Numo's work.
    const got = copyableMessageIds(
      buildAssistantBlocks(
        [
          msg("u1", "user", "go ahead"),
          msg("a1", "assistant", "Looking at the tickets…", {
            tool_calls: [call("list_issues")],
          }),
        ],
        { active: true, pendingWork: false },
      ),
    );
    expect([...got]).toEqual([]);
  });

  it("marks the answer once the turn has ended", () => {
    const got = ids([
      msg("u1", "user", "go ahead"),
      msg("a1", "assistant", "Looking…", { tool_calls: [call("list_issues")] }),
      msg("a2", "assistant", "Here you go."),
    ]);
    expect([...got]).toEqual(["a2"]);
  });

  it("marks the response of a round that went through a question", () => {
    // The ask_user pause and the absorbed answer are work, not takeaways —
    // only the final response gets the copy button.
    const got = ids([
      msg("u1", "user", "sort my tickets"),
      msg("a1", "assistant", null, { tool_calls: [call("ask_user")] }),
      msg("u2", "user", "go ahead"),
      msg("a2", "assistant", "All sorted."),
    ]);
    expect([...got]).toEqual(["a2"]);
  });

  it("never marks a user message", () => {
    const got = ids([msg("u1", "user", "hi")]);
    expect([...got]).toEqual([]);
  });
});
