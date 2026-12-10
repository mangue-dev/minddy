import type { SupabaseClient } from "@supabase/supabase-js";
import { vi } from "vitest";
import type { ResolvedAiRuntime } from "@/lib/server/ai-runtime";
import { turnToolMode } from "@/lib/server/numo/turn-tool-access";
import { createTurnMessageStore } from "@/lib/server/numo/turn-message-store";
import type { ProcessChatContext } from "./loop";
import type { TurnEmitter } from "./sse";

/**
 * Shared fixtures for the `processChat` suites: the context a durable turn
 * passes to the loop (`executeNumoTurn`), with every dependency a test does
 * not care about answered by a harmless fake.
 */

/** The managed OpenRouter runtime a turn resolves, with a test key. */
export const TEST_AI_RUNTIME: ResolvedAiRuntime = {
  apiKey: "test-key",
  mode: "platform",
  provider: "openrouter",
  baseUrl: "https://openrouter.ai/api/v1",
  model: "model",
  requestProfile: {
    usageAccounting: true,
    streamUsage: true,
    outputTokenField: "max_completion_tokens",
    defaultMaxOutputTokens: 8192,
    attribution: true,
    promptCaching: true,
  },
};

/**
 * A service client with unprotected tool content. It records every row the
 * turn's message store inserts (tool results, compaction steps).
 */
export function fakeLoopService(): { client: SupabaseClient; inserted: Array<Record<string, unknown>> } {
  const inserted: Array<Record<string, unknown>> = [];
  const client = {
    from: (table: string) => table === "numo_tool_content_scope" ? {
      select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null, error: null }) }) }),
    } : {
      insert: (rows: Record<string, unknown> | Array<Record<string, unknown>>) => {
        inserted.push(...(Array.isArray(rows) ? rows : [rows]));
        return { error: null };
      },
    },
  } as unknown as SupabaseClient;
  return { client, inserted };
}

/** A durable turn's context; `overrides` replace any field. */
export function loopContext(overrides: Partial<ProcessChatContext> = {}): ProcessChatContext {
  const { client } = fakeLoopService();
  const context: ProcessChatContext = {
    mode: turnToolMode({}),
    model: "model",
    conversationId: "conversation",
    projectId: "project",
    userId: "user",
    locale: "en",
    supabase: client,
    service: client,
    aiRuntime: TEST_AI_RUNTIME,
    turnId: "turn",
    persistCheckpoint: vi.fn(async () => {}),
    persistToolRound: vi.fn(async () => "assistant-round"),
    toolLedger: {
      claim: vi.fn(async () => ({ action: "execute" as const })),
      complete: vi.fn(async () => {}),
    },
    shouldStop: vi.fn(async () => false),
    onGeneration: vi.fn(async () => {}),
    // Placeholders: replaced below by the turn service's own store, bound to
    // the final context, unless a test supplies its own.
    storeToolResult: async () => {},
    storeCompactionStep: async () => "",
    ...overrides,
  };
  const store = createTurnMessageStore({
    service: context.service, userId: context.userId,
    conversationId: context.conversationId, turnId: context.turnId,
  });
  return {
    ...context,
    storeToolResult: overrides.storeToolResult ?? store.storeToolResult,
    storeCompactionStep: overrides.storeCompactionStep ?? store.storeCompactionStep,
  };
}

/** A turn emitter whose live events and journal entries are spies. */
export function loopEmitter() {
  return {
    emit: vi.fn<TurnEmitter["emit"]>(),
    journal: vi.fn<TurnEmitter["journal"]>(),
    close: vi.fn(),
    isClosed: false,
  };
}
