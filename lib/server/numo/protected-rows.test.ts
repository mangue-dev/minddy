import type { SupabaseClient } from "@supabase/supabase-js";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { EncryptedStore } from "@/lib/server/encryption/store";
import type { ChatMessage } from "@/lib/server/assistant/loop";
import { loopContext, loopEmitter } from "@/lib/server/assistant/loop-test-context";

vi.mock("server-only", () => ({}));

const material = Buffer.alloc(32, 120);
vi.mock("@/lib/server/encryption/registry", () => ({
  getEncryptedStore: () => new EncryptedStore({
    current: async () => ({ version: 2, bytes: Buffer.from(material) }),
    byVersion: async (_scope: unknown, version: number) => {
      if (version !== 2) throw new Error("Unknown content key");
      return { version, bytes: Buffer.from(material) };
    },
  }),
}));

const h = vi.hoisted(() => ({
  rpc: vi.fn(),
  fetchModel: vi.fn(),
  executeTool: vi.fn(),
}));
vi.mock("@/lib/supabase-service", () => ({ getServiceClient: () => ({ rpc: h.rpc }) }));
vi.mock("@/lib/server/assistant/execute-tool", () => ({ executeTool: h.executeTool }));
vi.mock("@/lib/server/ai-runtime", () => ({ fetchAiChat: h.fetchModel }));
vi.mock("@/lib/server/app-config", () => ({ getAppConfigValues: async () => ({}) }));
vi.mock("@/lib/server/agent/openrouter-index", () => ({
  getOpenRouterModelInfo: vi.fn(async () => ({ contextLength: 20_000 })),
  getCachedOpenRouterModelInfo: vi.fn(() => null),
  loadOpenRouterIndex: vi.fn(),
}));

const { beginNumoTurn } = await import("./turns");
const { processChat } = await import("@/lib/server/assistant/loop");
const { decodeNumoUserMessage } = await import("./user-message-content");
const { decodeNumoToolMessage } = await import("./tool-content");
const { decodeNumoTurnIntent } = await import("./turn-intent-content");

/**
 * Freezes the stored row shapes of protected Numo conversation content
 * (MIN-1119): which columns a sealed row keeps, which it blanks, and what its
 * payload holds once opened with the row's own binding. The turn service, the
 * loop and the history readers all depend on these shapes, and so do old rows.
 */

function sealed(value: unknown): boolean {
  return typeof value === "string" && value.startsWith('{"format":3,');
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv("MINDDY_CONTENT_ENCRYPTION_ENABLED", "true");
});

describe("protected user message admission", () => {
  it("seals the user message and the intent in the admission parameters", async () => {
    h.rpc.mockImplementation(async (_name: string, params: Record<string, unknown>) => ({
      data: [{ id: "turn", user_id: "user", conversation_id: "conversation", request_id: "request",
        intent: params.p_intent, checkpoint: {}, outcome: null, error_message: null }],
      error: null,
    }));
    const intent = { projectId: null, locale: "en", timezone: "UTC", numoDefaultStatus: "triage" as const,
      webSearchEnabled: false };
    await beginNumoTurn({
      conversationId: "conversation", userId: "user", requestId: "request", runId: "run",
      content: "Private request", context: null, metadata: { mentions: [] },
      model: "model", reasoningLevel: "low", intent,
    });
    const [name, params] = h.rpc.mock.calls[0]! as [string, Record<string, unknown>];
    expect(name).toBe("begin_numo_turn");
    expect(Object.keys(params).sort()).toEqual([
      "p_content", "p_context", "p_conversation_id", "p_intent", "p_message_id", "p_metadata",
      "p_model", "p_reasoning_level", "p_request_id", "p_run_id", "p_user_id", "p_user_payload_version",
    ]);
    expect(sealed(params.p_content)).toBe(true);
    expect(params).toMatchObject({ p_user_payload_version: 2, p_context: null, p_metadata: {} });
    expect(JSON.stringify(params)).not.toContain("Private request");
    const opened = await decodeNumoUserMessage("user", {
      id: params.p_message_id as string, content: params.p_content as string,
      context: null, metadata: {}, user_payload_version: 2,
    });
    expect(opened).toMatchObject({ content: "Private request", context: null, metadata: { mentions: [] },
      tool_calls: null, tool_call_id: null, tool_name: null });
    expect(Object.keys(params.p_intent as object).sort()).toEqual([
      "conversation_id", "encrypted_intent", "encryption_version", "request_id", "user_id"]);
    expect(await decodeNumoTurnIntent(params.p_intent as Record<string, unknown>,
      { userId: "user", conversationId: "conversation", requestId: "request" })).toEqual(intent);
  });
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

function recordingService() {
  const inserted: Array<Record<string, unknown>> = [];
  const client = {
    from: () => ({
      insert: (rows: Record<string, unknown> | Array<Record<string, unknown>>) => {
        inserted.push(...(Array.isArray(rows) ? rows : [rows]));
        return { error: null };
      },
    }),
  } as unknown as SupabaseClient;
  return { client, inserted };
}

describe("protected tool rows stored by the loop", () => {
  it("seals a tool result and keeps only the sealing columns", async () => {
    h.executeTool.mockResolvedValueOnce({ success: true, result: { id: "issue-1" }, modelResult: { id: "issue-1" } });
    h.fetchModel
      .mockResolvedValueOnce({ model: "model", response: sse([
        { delta: { tool_calls: [{ index: 0, id: "call-a", function: { name: "create_issue", arguments: '{"title":"T"}' } }] },
          finish_reason: "tool_calls" },
      ]) })
      .mockResolvedValueOnce({ model: "model", response: sse([{ delta: { content: "Done." }, finish_reason: "stop" }]) });
    const service = recordingService();
    const context = loopContext({ supabase: service.client, service: service.client });
    await processChat([{ role: "user", content: "Go" }], [{
      type: "function", function: { name: "create_issue", description: "d", parameters: { type: "object", properties: {} } },
    }], loopEmitter(), context);
    expect(service.inserted).toHaveLength(1);
    const row = service.inserted[0]!;
    expect(Object.keys(row).sort()).toEqual([
      "content", "context", "conversation_id", "id", "metadata", "role", "tool_call_id", "tool_calls",
      "tool_name", "tool_payload_version", "turn_id"]);
    expect(row).toMatchObject({ conversation_id: "conversation", turn_id: "turn", role: "tool",
      tool_call_id: "call-a", tool_name: "create_issue", tool_calls: null, context: null, metadata: {},
      tool_payload_version: 2 });
    expect(sealed(row.content)).toBe(true);
    expect(JSON.stringify(row)).not.toContain("issue-1");
    const opened = await decodeNumoToolMessage("user", row as never);
    expect(opened).toMatchObject({ role: "tool", content: JSON.stringify({ id: "issue-1" }),
      tool_calls: null, context: null, metadata: { success: true } });
  });
});

const system: ChatMessage = { role: "system", content: "You are Numo." };

function exchange(index: number): ChatMessage[] {
  return [
    { role: "user", content: `Request ${index}: ${"u".repeat(800)}` },
    { role: "assistant", content: null, tool_calls: [{
      id: `call-${index}`, type: "function", function: { name: "list_issues", arguments: `{"page":${index}}` },
    }] },
    { role: "tool", tool_call_id: `call-${index}`, content: `Result ${index}: ${"r".repeat(8_000)}` },
    { role: "assistant", content: `Answer ${index}.` },
  ];
}

describe("protected compaction step stored by the loop", () => {
  it("seals the call and its result with distinct bindings", async () => {
    h.fetchModel.mockImplementation(async (_runtime: unknown, model: string, requestFor: (m: string) => { stream?: boolean }) =>
      ({ model, response: requestFor(model).stream
        ? sse([{ delta: { content: "Done." }, finish_reason: "stop" }])
        : Response.json({ id: "summary", model, choices: [{ message: { content: "Summary of MIN-42." } }],
          usage: { prompt_tokens: 20_000, completion_tokens: 400, cost: 0.003 } }) }));
    const history = Array.from({ length: 10 }, (_, i) => exchange(i)).flat();
    const service = recordingService();
    const context = loopContext({ supabase: service.client, service: service.client, projectId: null,
      beforeGeneration: vi.fn(),
      compaction: { summary: null, originOf: () => undefined, persist: vi.fn(async () => {}), recordUsage: vi.fn(async () => {}) } });
    await processChat([system, ...history, { role: "user", content: "Last request." }], [], loopEmitter(), context);
    expect(service.inserted).toHaveLength(2);
    const [call, result] = service.inserted as [Record<string, unknown>, Record<string, unknown>];
    for (const row of [call, result]) {
      expect(sealed(row.content)).toBe(true);
      expect(row).toMatchObject({ conversation_id: "conversation", turn_id: "turn", tool_calls: null,
        context: null, metadata: {}, tool_payload_version: 2 });
    }
    expect(Date.parse(call.created_at as string) + 1).toBe(Date.parse(result.created_at as string));
    expect(call).toMatchObject({ role: "assistant" });
    expect(result).toMatchObject({ role: "tool", tool_name: "compact_context", tool_call_id: expect.any(String) });
    const openedCall = await decodeNumoToolMessage("user", call as never);
    expect(openedCall).toMatchObject({ role: "assistant", content: null, context: null,
      metadata: { context_compaction: true },
      tool_calls: [{ id: result.tool_call_id, type: "function", function: { name: "compact_context", arguments: "{}" } }] });
    const openedResult = await decodeNumoToolMessage("user", result as never);
    expect(openedResult).toMatchObject({ role: "tool", content: JSON.stringify({ status: "compacted" }),
      tool_calls: null, metadata: { success: true, context_compaction: true } });
  });
});
