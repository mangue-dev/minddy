import { beforeEach, describe, expect, it, vi } from "vitest";
import { fakeLoopService, loopContext, loopEmitter } from "./loop-test-context";

vi.mock("server-only", () => ({}));

/**
 * MIN-343: a live credential is shown once and stored nowhere.
 *
 * A freshly created `mdy_` key and a board's SSO secret are the only values a
 * Numo tool returns that open something. They used to be written as they were
 * in `assistant_messages.content`: replayed to the provider on every later
 * turn, readable in the database, and included again in the account export.
 *
 * This suite pins the boundary, not the substitution (that has its own test
 * in `agent/redact.test.ts`): the complete result reaches the browser live,
 * once, and everything kept after it is redacted. Which tools declare their
 * secrets is covered by `tool-secrets.test.ts`.
 *
 * Only what leaves the process is mocked: the provider and the database.
 */

const KEY = "mdy_QXBpS2V5U2VjcmV0MTIzNDU2Nzg5MA";

const executeTool = vi.fn();
vi.mock("./execute-tool", () => ({
  executeTool: (...args: unknown[]) => executeTool(...args),
}));

const fetchOpenRouter = vi.fn();
vi.mock("@/lib/server/model-config", () => ({
  fetchOpenRouterWithSuffixFallback: (...args: unknown[]) => fetchOpenRouter(...args),
}));

import type { ChatMessage } from "./loop";

const { processChat } = await import("./loop");

/** An OpenRouter SSE stream, as the loop reads it. */
function stream(chunks: Record<string, unknown>[]): Response {
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      const encoder = new TextEncoder();
      for (const chunk of chunks) {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(chunk)}\n\n`));
      }
      controller.enqueue(encoder.encode("data: [DONE]\n\n"));
      controller.close();
    },
  });
  return new Response(body, { status: 200 });
}

const TOOL_ROUND = [
  {
    id: "gen-1",
    model: "m",
    choices: [
      {
        delta: {
          tool_calls: [
            {
              index: 0,
              id: "call-1",
              function: { name: "create_integration", arguments: '{"name":"App"}' },
            },
          ],
        },
      },
    ],
  },
];

const TEXT_ROUND = [
  {
    id: "gen-2",
    model: "m",
    choices: [{ delta: { content: "The key is shown above." } }],
  },
];

describe("a fresh key survives only on the screen", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    executeTool.mockResolvedValue({
      result: {
        integration: { id: "int-1", name: "App", kind: "issues" },
        key: KEY,
        usage: { note: `Authorization: Bearer ${KEY}` },
      },
      secrets: [KEY],
      success: true,
    });
    fetchOpenRouter
      .mockResolvedValueOnce({ response: stream(TOOL_ROUND), model: "m" })
      .mockResolvedValueOnce({ response: stream(TEXT_ROUND), model: "m" });
  });

  it("reaches the browser in clear text, and nowhere else", async () => {
    const events: { type: string; payload: unknown }[] = [];
    const service = fakeLoopService();
    const messages: ChatMessage[] = [{ role: "user", content: "Create a key" }];
    const emitter = { ...loopEmitter(), emit: (type: string, payload: unknown) => events.push({ type, payload }) };
    const context = loopContext({ supabase: service.client, service: service.client });

    await processChat(messages, [], emitter, context);

    // 1. The screen: the complete result, the key readable, once.
    const toolResult = events.find((e) => e.type === "tool_result");
    expect(JSON.stringify(toolResult?.payload)).toContain(KEY);

    // 2. The database: nothing, in neither the message content nor its
    // metadata, the tool ledger or the turn's journal.
    const persisted = JSON.stringify(service.inserted);
    expect(persisted).not.toContain(KEY);
    expect(persisted).toContain("[redacted]");
    const ledger = JSON.stringify(vi.mocked(context.toolLedger.complete).mock.calls);
    expect(ledger).not.toContain(KEY);
    expect(ledger).toContain("[redacted]");
    expect(JSON.stringify(emitter.journal.mock.calls)).not.toContain(KEY);

    // 3. The model: nothing either, so no later round replays the key or
    // copies it into an answer.
    expect(JSON.stringify(messages)).not.toContain(KEY);
    expect(JSON.stringify(messages)).toContain("[redacted]");
  });

  it("redacts every occurrence in the result, not only the top level", async () => {
    const service = fakeLoopService();

    await processChat(
      [{ role: "user", content: "Create a key" }],
      [],
      loopEmitter(),
      loopContext({ supabase: service.client, service: service.client }),
    );

    // The key appears twice in the result: bare, and inside the example
    // header the integration contract carries.
    const toolMessage = service.inserted.find((r) => r.role === "tool");
    expect(String(toolMessage?.content)).toContain(
      "Authorization: Bearer [redacted]"
    );
  });
});
