import { beforeEach, describe, expect, it, vi } from "vitest";

// Freezes what the chat route answers at admission: success, busy, budget
// exhausted and a repeated request (MIN-1120).
const h = vi.hoisted(() => ({
  db: {} as unknown,
  budgetError: null as unknown,
  begin: vi.fn(),
  existingStopped: null as { id: string } | null,
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/server/api-auth", () => ({
  getAuthedUser: async () => ({ ok: true, user: { id: "user", user_metadata: {} }, supabase: h.db }),
}));
vi.mock("@/lib/supabase-service", () => ({ getServiceClient: () => h.db }));
vi.mock("next-intl/server", () => ({
  getLocale: async () => "en",
  getTranslations: async () => (key: string) => key,
}));
vi.mock("@/lib/server/session-rate-limit", () => ({ checkSessionRateLimit: () => ({ allowed: true }) }));
vi.mock("@/lib/server/usage", () => ({
  ensureUsageBudget: async () => {
    if (h.budgetError) throw h.budgetError;
  },
}));
vi.mock("@/lib/server/short-title", () => ({ fallbackShortTitle: () => "Conversation", generateShortTitle: async () => null }));
vi.mock("@/lib/server/ai-usage", () => ({ newRunId: () => "run" }));
vi.mock("@/lib/server/assistant/conversation-config", () => ({
  isNumoConversationConfigError: () => false,
  resolveNumoTurnConfiguration: async () => ({
    model: "model", reasoningLevel: "off", runtime: {}, routing: null,
    persistedProvider: null, persistedModel: null, persistedReasoningLevel: null,
  }),
}));
vi.mock("@/lib/server/assistant/message-context", () => ({
  validateMessageContext: async (_db: unknown, _userId: string, context: unknown) => ({ context, mentions: [] }),
}));
vi.mock("@/lib/server/assistant/long-message", () => ({ longMessageAttachment: async () => null }));
vi.mock("@/lib/server/mention-access", () => ({ markdownForReader: async (_user: string, text: string) => text }));
vi.mock("@/lib/server/assistant/admin-tools", () => ({ adminGrantForRequest: async () => null }));
vi.mock("@/lib/server/routine-occurrences", () => ({ routineContinuationForConversation: async () => null }));
vi.mock("@/lib/server/numo/conversation-title-content", () => ({
  shouldProtectConversationTitle: async () => false,
  encodeConversationTitle: async (_user: string, _id: string, title: string) => title,
}));
vi.mock("@/lib/server/ai-consent", () => ({
  aiConsentRefusal: async () => null,
  assertAiConsent: async () => {},
  assertAiAllowedInBackground: async () => {},
}));
vi.mock("@/lib/server/numo/conversation-content", async (original) => ({
  ...await original<typeof import("@/lib/server/numo/conversation-content")>(),
  sealAdmissionMessage: async (_service: unknown, input: { content: string | null; context: unknown; metadata: unknown }) => ({
    p_user_payload_version: 0, p_content: input.content, p_context: input.context, p_metadata: input.metadata,
  }),
  sealTurnIntent: async (_service: unknown, _ids: unknown, _intent: unknown, fallback: unknown) => fallback,
}));
vi.mock("@/lib/server/numo/turn-store", async (original) => ({
  ...await original<typeof import("@/lib/server/numo/turn-store")>(),
  hydrateNumoTurn: async (row: unknown) => row,
}));
vi.mock("@/lib/server/numo/turns", async (original) => ({
  ...await original<typeof import("@/lib/server/numo/turns")>(),
  executeNumoTurn: async () => ({ status: "not_claimed" }),
}));

import { POST } from "@/app/api/assistant/chat/route";
import { PlanLimitError } from "@/lib/server/plan-limit-error";

function database() {
  const query: Record<string, unknown> = {};
  const result = () => ({ data: { id: "conversation" }, error: null });
  for (const method of ["select", "eq", "is", "insert", "update", "delete", "in", "order", "limit"]) {
    query[method] = () => query;
  }
  query.single = async () => result();
  query.maybeSingle = async () => ({ data: h.existingStopped, error: null });
  query.then = (resolve: (value: unknown) => unknown) => Promise.resolve({ data: null, error: null }).then(resolve);
  h.db = { from: () => query, rpc: (name: string, params: Record<string, unknown>) => h.begin(name, params) };
}

const REQUEST_ID = "11111111-1111-4111-8111-111111111111";
async function send(body: Record<string, unknown> = {}) {
  return POST(new Request("http://localhost/api/assistant/chat", {
    method: "POST",
    body: JSON.stringify({ message: "Hello", conversationId: "conversation", requestId: REQUEST_ID, ...body }),
  }) as never);
}

beforeEach(() => {
  h.budgetError = null;
  h.existingStopped = null;
  h.begin.mockReset().mockResolvedValue({ data: { id: "turn", status: "queued" }, error: null });
  database();
});

describe("chat route admission", () => {
  it("admits a turn with the frozen intent and the request identity", async () => {
    await (await send({ timezone: "Europe/Paris" })).text();
    expect(h.begin).toHaveBeenCalledTimes(1);
    const [name, params] = h.begin.mock.calls[0];
    expect(name).toBe("begin_numo_turn");
    expect(params).toEqual({
      p_conversation_id: "conversation", p_user_id: "user", p_request_id: REQUEST_ID, p_run_id: "run",
      p_intent: {
        projectId: null, locale: "en", timezone: "Europe/Paris", numoDefaultStatus: expect.any(String),
        webSearchEnabled: true, memoryEnabled: expect.any(Boolean),
      },
      p_model: "model", p_reasoning_level: "off", p_message_id: expect.any(String),
      p_user_payload_version: 0, p_content: "Hello", p_context: null, p_metadata: {},
    });
  });

  it("answers 409 already_generating when the conversation holds a turn", async () => {
    h.begin.mockResolvedValue({ data: null, error: { message: "conversation_busy" } });
    const response = await send();
    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({ error: "Conversation is still processing", code: "already_generating" });
  });

  it("answers 500 with the generic message on another admission failure", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    h.begin.mockResolvedValue({ data: null, error: { message: "boom" } });
    const response = await send();
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: "messageSaveFailed" });
  });

  it("answers 403 before admitting anything when the usage budget is exhausted", async () => {
    h.budgetError = new PlanLimitError("usage_budget_exceeded");
    const response = await send();
    expect(response.status).toBe(403);
    expect((await response.json()).code).toBe("usage_budget_exceeded");
    expect(h.begin).not.toHaveBeenCalled();
  });

  it("settles a repeated request whose turn was stopped without admitting it again", async () => {
    h.existingStopped = { id: "turn-stopped" };
    const response = await send();
    expect(response.status).toBe(200);
    expect(response.headers.get("X-Numo-Turn-Id")).toBe("turn-stopped");
    expect(await response.text()).toContain('"status":"stopped"');
    expect(h.begin).not.toHaveBeenCalled();
  });
});
