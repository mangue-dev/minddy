import { beforeEach, describe, expect, it, vi } from "vitest";
import { fakeLoopService, loopContext, loopEmitter } from "./loop-test-context";

const h = vi.hoisted(() => ({ fetchModel: vi.fn(), executeTool: vi.fn() }));
vi.mock("./execute-tool", () => ({ executeTool: h.executeTool }));
vi.mock("@/lib/server/ai-runtime", () => ({ fetchAiChat: h.fetchModel }));
vi.mock("@/lib/server/agent/openrouter-index", () => ({
  getOpenRouterModelInfo: vi.fn(async () => null),
  getCachedOpenRouterModelInfo: vi.fn(() => null),
  loadOpenRouterIndex: vi.fn(),
}));

const { processChat } = await import("./loop");
const { searchToolsDefinition } = await import("./tool-loading");

/**
 * Freezes the wire contract of a scripted turn (MIN-1118): the events the loop
 * hands the emitter, in order, and the tool rows it stores. Shipped desktop
 * and mobile clients and old conversations read both, so a refactor of the
 * event and message types must leave these bytes unchanged.
 */

const tool = (name: string) => ({
  type: "function" as const,
  function: { name, description: `${name} tool`, parameters: { type: "object" as const, properties: {} } },
});

function sse(choices: Array<Record<string, unknown>>): Response {
  return new Response(new ReadableStream<Uint8Array>({
    start(controller) {
      const encoder = new TextEncoder();
      for (const choice of choices) {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify({ id: "g", model: "model", choices: [choice],
          usage: { prompt_tokens: 10, completion_tokens: 5 } })}\n\n`));
      }
      controller.enqueue(encoder.encode("data: [DONE]\n\n"));
      controller.close();
    },
  }));
}

function strip(rows: Array<Record<string, unknown>>) {
  return rows.map(({ id: _id, created_at: _at, ...row }) => row);
}

async function run(tools: ReturnType<typeof tool>[], deferred: ReturnType<typeof tool>[] = []) {
  const service = fakeLoopService();
  const emitter = loopEmitter();
  const context = loopContext({ supabase: service.client, service: service.client, deferredTools: deferred });
  await processChat([{ role: "user", content: "Go" }], tools, emitter, context);
  return {
    live: emitter.emit.mock.calls.map(([event, data]) => ({ event, data })),
    journal: emitter.journal.mock.calls.map(([event, data]) => ({ event, data })),
    rows: strip(service.inserted),
  };
}

describe("Numo loop wire contract", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("streams a tool round and stores its results", async () => {
    h.executeTool
      .mockResolvedValueOnce({ success: true, result: { id: "issue-1", items: [1, 2, 3] }, modelResult: { id: "issue-1" } })
      .mockResolvedValueOnce({ success: false, result: { error: "not_found" } });
    h.fetchModel
      .mockResolvedValueOnce({ model: "model", response: sse([
        { delta: { content: "Checking." } },
        { delta: { tool_calls: [{ index: 0, id: "call-a", function: { name: "create_issue", arguments: '{"title"' } }] } },
        { delta: { tool_calls: [{ index: 0, function: { arguments: ':"T"}' } }] } },
        { delta: { tool_calls: [{ index: 1, id: "call-b", function: { name: "update_issue", arguments: '{"id":"x"}' } }] },
          finish_reason: "tool_calls" },
      ]) })
      .mockResolvedValueOnce({ model: "model", response: sse([{ delta: { content: "Done." }, finish_reason: "stop" }]) });
    const out = await run([tool("create_issue"), tool("update_issue")]);
    await expect(JSON.stringify(out, null, 2)).toMatchFileSnapshot("./__snapshots__/loop-wire-tool-round.json");
  });

  it("stores the names a search_tools call loaded", async () => {
    h.fetchModel
      .mockResolvedValueOnce({ model: "model", response: sse([
        { delta: { tool_calls: [{ index: 0, id: "call-s", function: { name: "search_tools",
          arguments: '{"query":"create_routine"}' } }] }, finish_reason: "tool_calls" },
      ]) })
      .mockResolvedValueOnce({ model: "model", response: sse([{ delta: { content: "Loaded." }, finish_reason: "stop" }]) });
    const out = await run([tool("create_issue"), searchToolsDefinition()], [tool("create_routine")]);
    await expect(JSON.stringify(out, null, 2)).toMatchFileSnapshot("./__snapshots__/loop-wire-search-tools.json");
  });

  it("pauses on ask_user with a questions result", async () => {
    h.fetchModel.mockResolvedValueOnce({ model: "model", response: sse([
      { delta: { tool_calls: [{ index: 0, id: "call-q", function: { name: "ask_user",
        arguments: JSON.stringify({ questions: [{ question: "Which project?", options: ["A", "B"] }] }) } }] },
        finish_reason: "tool_calls" },
    ]) });
    const out = await run([tool("create_issue"), tool("ask_user")]);
    await expect(JSON.stringify(out, null, 2)).toMatchFileSnapshot("./__snapshots__/loop-wire-ask-user.json");
  });
});
