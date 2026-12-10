import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";

vi.mock("server-only", () => ({}));

const h = vi.hoisted(() => ({
  admitNumoTurn: vi.fn(),
  resolveConfiguration: vi.fn(),
}));

vi.mock("./turns", async (original) => ({
  ...await original<typeof import("./turns")>(),
  admitNumoTurn: h.admitNumoTurn,
  executeNumoTurn: vi.fn(),
}));
vi.mock("@/lib/server/assistant/conversation-config", () => ({
  isNumoConversationConfigError: () => false,
  resolveNumoTurnConfiguration: h.resolveConfiguration,
}));
vi.mock("@/lib/server/assistant/message-context", () => ({
  validateMessageContext: async () => ({ context: null, mentions: [] }),
}));
vi.mock("@/lib/server/usage", () => ({ ensureUsageBudget: async () => {} }));
vi.mock("@/lib/server/ai-usage", () => ({ newRunId: () => "run" }));
vi.mock("@/lib/server/mention-access", () => ({ markdownForReader: async (_user: string, text: string) => text }));
vi.mock("./conversation-title-content", () => ({
  shouldProtectConversationTitle: async () => false,
  encodeConversationTitle: async (_user: string, _id: string, title: string) => title,
}));
vi.mock("@/lib/supabase-service", () => ({ getServiceClient: () => ({}) }));
vi.mock("next/server", async (original) => ({
  ...await original<typeof import("next/server")>(),
  after: () => {},
}));

const { numoIntentErrorResponse, startNumoIntent } = await import("./start-intent");

function client(conversation: Record<string, unknown> | null) {
  const query: Record<string, unknown> = {};
  for (const method of ["select", "eq", "insert"]) query[method] = () => query;
  query.maybeSingle = async () => ({ data: conversation, error: null });
  query.single = async () => ({ data: { id: "created" }, error: null });
  return { from: () => query } as unknown as SupabaseClient;
}

const input = (supabase: SupabaseClient, extra: Record<string, unknown> = {}) => ({
  supabase, userId: "user", prompt: "Look at this", locale: "en", source: "mention", action: "ask",
  executeInBackground: false, ...extra,
}) as never;

beforeEach(() => {
  h.admitNumoTurn.mockReset().mockResolvedValue({ id: "turn" });
  h.resolveConfiguration.mockReset().mockResolvedValue({
    model: "model", reasoningLevel: null, runtime: {}, routing: null, persistedProvider: null,
  });
});

describe("startNumoIntent", () => {
  it("freezes the provider of the conversation into the intent, like the chat route", async () => {
    h.resolveConfiguration.mockResolvedValue({
      model: "model", reasoningLevel: null, runtime: {}, routing: null, persistedProvider: "anthropic",
    });
    await startNumoIntent(input(client({ id: "conversation", provider: "anthropic", model: null, reasoning_level: null }),
      { conversationId: "conversation" }));
    expect(h.admitNumoTurn.mock.calls[0][0].turn.intent).toMatchObject({ provider: "anthropic" });
  });

  it("leaves the intent without a provider when the conversation follows the default", async () => {
    await startNumoIntent(input(client(null)));
    expect(h.admitNumoTurn.mock.calls[0][0].turn.intent).not.toHaveProperty("provider");
  });
});

describe("numoIntentErrorResponse", () => {
  it("never sends the text of an unknown error to the client", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const response = await numoIntentErrorResponse(new Error('relation "secret_table" does not exist'));
    expect(response.status).toBe(500);
    const body = await response.json();
    expect(body).toEqual({ error: "Numo unavailable", code: "numo_unavailable" });
    expect(JSON.stringify(log.mock.calls)).not.toContain("secret_table");
    log.mockRestore();
  });
});
