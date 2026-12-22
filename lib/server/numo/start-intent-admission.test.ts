import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";

// Freezes the begin_numo_turn parameters and the failure behavior of every
// startNumoIntent source (MIN-1120).
vi.mock("server-only", () => ({}));

const h = vi.hoisted(() => ({
  rpc: vi.fn(),
  deleted: [] as Array<Record<string, unknown>>,
  budgetError: null as unknown,
  resolveConfiguration: vi.fn(),
}));

vi.mock("@/lib/server/ai-consent", () => ({
  assertAiConsent: async () => {},
  assertAiAllowedInBackground: async () => {},
}));
vi.mock("./conversation-content", async (original) => ({
  ...await original<typeof import("./conversation-content")>(),
  sealAdmissionMessage: async (_service: unknown, input: { content: string | null; context: unknown; metadata: unknown }) => ({
    p_user_payload_version: 0, p_content: input.content, p_context: input.context, p_metadata: input.metadata,
  }),
  sealTurnIntent: async (_service: unknown, _ids: unknown, _intent: unknown, fallback: unknown) => fallback,
}));
vi.mock("./turn-store", async (original) => ({
  ...await original<typeof import("./turn-store")>(),
  hydrateNumoTurn: async (row: unknown) => row,
}));
vi.mock("@/lib/server/assistant/conversation-config", () => ({
  isNumoConversationConfigError: () => false,
  resolveNumoTurnConfiguration: h.resolveConfiguration,
}));
vi.mock("@/lib/server/assistant/message-context", () => ({
  validateMessageContext: async () => ({ context: null, mentions: [] }),
}));
vi.mock("@/lib/server/usage", () => ({
  ensureUsageBudget: async () => {
    if (h.budgetError) throw h.budgetError;
  },
}));
vi.mock("@/lib/server/ai-usage", () => ({ newRunId: () => "run" }));
vi.mock("@/lib/server/mention-access", () => ({ markdownForReader: async (_user: string, text: string) => text }));
vi.mock("./conversation-title-content", () => ({
  shouldProtectConversationTitle: async () => false,
  encodeConversationTitle: async (_user: string, _id: string, title: string) => title,
}));
vi.mock("@/lib/supabase-service", () => ({
  getServiceClient: () => {
    const query: Record<string, unknown> = {};
    query.delete = () => query;
    query.eq = (key: string, value: unknown) => { h.deleted.push({ [key]: value }); return query; };
    query.then = (resolve: (value: unknown) => unknown) => Promise.resolve({ error: null }).then(resolve);
    return { rpc: h.rpc, from: () => query };
  },
}));
vi.mock("next/server", async (original) => ({
  ...await original<typeof import("next/server")>(),
  after: () => {},
}));

const { startNumoIntent } = await import("./start-intent");
const { PlanLimitError } = await import("@/lib/server/plan-limit-error");

function client() {
  const query: Record<string, unknown> = {};
  for (const method of ["select", "eq", "insert"]) query[method] = () => query;
  query.maybeSingle = async () => ({ data: { id: "existing" }, error: null });
  query.single = async () => ({ data: { id: "created" }, error: null });
  return { from: () => query } as unknown as SupabaseClient;
}

const base = (extra: Record<string, unknown> = {}) => ({
  supabase: client(), userId: "user", prompt: "Look at this", locale: "en", timezone: "Europe/Paris",
  source: "mention", action: "ask", executeInBackground: false, requestId: "request", ...extra,
}) as never;

const intentOf = () => h.rpc.mock.calls[0][1].p_intent as Record<string, unknown>;
const common = {
  projectId: null, locale: "en", timezone: "Europe/Paris", numoDefaultStatus: expect.any(String),
  webSearchEnabled: true, memoryEnabled: expect.any(Boolean), triggerSource: "chat",
};

beforeEach(() => {
  h.deleted.length = 0;
  h.budgetError = null;
  h.rpc.mockReset().mockResolvedValue({ data: { id: "turn" }, error: null });
  h.resolveConfiguration.mockReset().mockResolvedValue({
    model: "model", reasoningLevel: "off", runtime: {}, routing: null, persistedProvider: null,
  });
});

describe("startNumoIntent admission", () => {
  it("admits a mention with the frozen parameters", async () => {
    await expect(startNumoIntent(base({ triggerSource: "mention", readOnlyProject: true, repliesOnForge: true })))
      .resolves.toEqual({ conversationId: "created", turnId: "turn" });
    expect(h.rpc).toHaveBeenCalledTimes(1);
    expect(h.rpc.mock.calls[0][0]).toBe("begin_numo_turn");
    expect(h.rpc.mock.calls[0][1]).toMatchObject({
      p_conversation_id: "created", p_user_id: "user", p_request_id: "request", p_run_id: "run",
      p_model: "model", p_reasoning_level: "off", p_content: "Look at this",
      p_metadata: { intent: { source: "mention", action: "ask" } },
    });
    expect(intentOf()).toEqual({ ...common, triggerSource: "mention", readOnlyProject: true, repliesOnForge: true });
  });

  it("admits a routine occurrence", async () => {
    await startNumoIntent(base({
      routine: { id: "r1", origin: "scheduled", scheduledFor: "2026-12-10T08:00:00Z", budgetUsd: 2, budgetPercent: 10 },
    }));
    expect(intentOf()).toEqual({
      ...common, routineId: "r1", routineOrigin: "scheduled", routineScheduledFor: "2026-12-10T08:00:00Z",
      operationBudgetUsd: 2, operationBudgetPercent: 10,
    });
  });

  it("admits a wake and a reminder", async () => {
    await startNumoIntent(base({ wake: { batchId: "b1" } }));
    expect(intentOf()).toEqual({ ...common, wake: { batchId: "b1" } });
    h.rpc.mockClear();
    const reminder = { watchId: "w1", projectId: null, targetType: "issue", targetId: "i1" };
    await startNumoIntent(base({ reminder }));
    expect(intentOf()).toEqual({ ...common, reminder });
  });

  it("freezes the provider and routing the configuration picked", async () => {
    h.resolveConfiguration.mockResolvedValue({
      model: "model", reasoningLevel: "off", runtime: {}, persistedProvider: "openrouter",
      routing: { tier: "light" },
    });
    await startNumoIntent(base());
    expect(intentOf()).toEqual({ ...common, provider: "openrouter", routing: { tier: "light" } });
  });

  it("rejects with the typed busy message and keeps an existing conversation", async () => {
    h.rpc.mockResolvedValue({ data: null, error: { message: "conversation_busy" } });
    await expect(startNumoIntent(base({ conversationId: "existing" }))).rejects.toThrow("conversation_busy");
    expect(h.deleted).toEqual([]);
  });

  it("deletes the conversation it created when admission fails", async () => {
    h.rpc.mockResolvedValue({ data: null, error: { message: "conversation_busy" } });
    await expect(startNumoIntent(base())).rejects.toThrow("conversation_busy");
    expect(h.deleted).toEqual([{ id: "created" }, { user_id: "user" }]);
  });

  it("refuses before any admission when the usage budget is exhausted", async () => {
    h.budgetError = new PlanLimitError("usage_budget_exceeded");
    await expect(startNumoIntent(base())).rejects.toBe(h.budgetError);
    expect(h.rpc).not.toHaveBeenCalled();
  });

  it("hands a repeated request to the same turn through the request identity", async () => {
    await startNumoIntent(base());
    await startNumoIntent(base());
    expect(h.rpc.mock.calls.map((call) => call[1].p_request_id)).toEqual(["request", "request"]);
  });
});
