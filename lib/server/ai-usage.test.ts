import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * MIN-131 — who pays what, in the ledger `ai_usage`.
 *
 * The rule produces: everyone pays HIS usage. The fallback on the project owner
 * still exists (without it, a background pass does not count in the budget of
 * anyone while it is the owner's budget which authorizes it — MIN-87), but it
 * must be ASKED. What we keep here are the three possible outcomes of a
 * writing, the first of which is the regression never to be seen again: a member
 * acting on the project of another pays himself, whatever happens.
 *
 * The substitution, when it takes place, is read in `billed_reason` — otherwise we
 * cannot audit the ledger or respond to “why did I pay that?” .
 */

// Customer service is the only contact with the outside world: we replace it
// by a double which serves the owners and captures the inserted lines.
const inserted: Record<string, unknown>[] = [];
const upsertOptions: Record<string, unknown>[] = [];
/** Errors the next upserts return, in order; an empty queue means success. */
const upsertErrors: Array<{ code: string; message: string }> = [];
let projects: { id: string; owner_id: string | null }[] = [];

vi.mock("@/lib/supabase-service", () => ({
  getServiceClient: () => ({
    from: (table: string) => {
      if (table === "projects") {
        return {
          select: () => ({
            in: async (_column: string, ids: string[]) => ({
              data: projects.filter((p) => ids.includes(p.id)),
            }),
          }),
        };
      }
      return {
        upsert: async (
          rows: Record<string, unknown>[],
          options: Record<string, unknown>,
        ) => {
          upsertOptions.push(options);
          const error = upsertErrors.shift() ?? null;
          if (!error) inserted.push(...rows);
          return { error };
        },
      };
    },
  }),
}));

const { computeCallCost } = vi.hoisted(() => ({ computeCallCost: vi.fn() }));
vi.mock("@/lib/server/ai-cost-estimate", () => ({ computeCallCost }));

import { recordAiUsage, newRunId } from "./ai-usage";

const OWNER = "11111111-1111-4111-8111-111111111111";
const MEMBER = "22222222-2222-4222-8222-222222222222";

let errorSpy: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  inserted.length = 0;
  upsertOptions.length = 0;
  upsertErrors.length = 0;
  projects = [];
  computeCallCost.mockReset().mockResolvedValue(null);
  errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  errorSpy.mockRestore();
});

describe("imputation des lignes ai_usage", () => {
  it("impute au MEMBRE qui agit, jamais au owner du projet où il agit", async () => {
    // The project belongs to someone else — and the member knows it for his or her
    // budget: it's his that authorized the call, it's his that pays.
    const projectId = "aaaaaaaa-0001-4000-8000-000000000000";
    projects = [{ id: projectId, owner_id: OWNER }];

    await recordAiUsage({
      runId: newRunId(),
      feature: "numo_chat",
      billTo: { userId: MEMBER },
      projectId,
      cost: 0.02,
    });

    expect(inserted).toHaveLength(1);
    expect(inserted[0].user_id).toBe(MEMBER);
    expect(inserted[0].billed_reason).toBe("trigger");
    expect(inserted[0].idempotency_key).toEqual(expect.any(String));
    expect(errorSpy).not.toHaveBeenCalled();
  });

  it("impute au owner quand le repli est DEMANDÉ, et l'écrit dans billed_reason", async () => {
    const projectId = "aaaaaaaa-0002-4000-8000-000000000000";
    projects = [{ id: projectId, owner_id: OWNER }];

    await recordAiUsage({
      runId: newRunId(),
      feature: "feedback_classify",
      billTo: { projectOwner: projectId },
      projectId,
      cost: 0.0001,
    });

    expect(inserted[0].user_id).toBe(OWNER);
    // Imputed, but recognizable as a fallback: the substitution is visible.
    expect(inserted[0].billed_reason).toBe("project_owner");
    expect(errorSpy).not.toHaveBeenCalled();
  });

  it("n'impute à personne SANS BRUIT : un repli sans owner logue et se marque", async () => {
    const projectId = "aaaaaaaa-0003-4000-8000-000000000000";
    projects = []; // project deleted / not found

    await recordAiUsage({
      runId: newRunId(),
      feature: "embedding",
      billTo: { projectOwner: projectId },
      projectId,
      cost: 0.00002,
    });

    expect(inserted[0].user_id).toBeNull();
    expect(inserted[0].billed_reason).toBe("unattributed");
    expect(errorSpy).toHaveBeenCalledTimes(1);
    expect(String(errorSpy.mock.calls[0][0])).toContain(projectId);
  });

  it("logue aussi quand l'appelant déclare lui-même n'avoir pas de payeur", async () => {
    await recordAiUsage({
      runId: newRunId(),
      feature: "numo_chat",
      billTo: { unattributed: "run sans created_by" },
      cost: 0.5,
    });

    expect(inserted[0].user_id).toBeNull();
    expect(inserted[0].billed_reason).toBe("unattributed");
    expect(String(errorSpy.mock.calls[0][0])).toContain("run sans created_by");
  });

  it("n'impute à personne EN SILENCE quand la plateforme offre l'appel", async () => {
    // MIN-150 — the landing dictation demo runs without account: there is no
    // no one to blame, and this is not an anomaly. Confuse the two
    // would mean getting used to seeing this error in the logs.
    await recordAiUsage({
      runId: newRunId(),
      feature: "transcription",
      billTo: { platform: "landing voice demo" },
      cost: 0.0015,
    });

    expect(inserted[0].user_id).toBeNull();
    expect(inserted[0].billed_reason).toBe("platform");
    expect(errorSpy).not.toHaveBeenCalled();
  });

  it("tranche ligne par ligne dans un lot mixte", async () => {
    // The same insert can carry lines from different origins: the
    // resolution is per line, not per batch — a fallback does not rub off on its
    // voisines.
    const projectId = "aaaaaaaa-0004-4000-8000-000000000000";
    projects = [{ id: projectId, owner_id: OWNER }];
    const runId = newRunId();

    await recordAiUsage([
      { runId, seq: 0, feature: "numo_chat", billTo: { userId: MEMBER }, projectId },
      { runId, seq: 1, feature: "embedding", billTo: { projectOwner: projectId }, projectId },
    ]);

    expect(inserted.map((r) => [r.user_id, r.billed_reason])).toEqual([
      [MEMBER, "trigger"],
      [OWNER, "project_owner"],
    ]);
  });

  it("deduplicates provider retries while retaining operation attribution", async () => {
    const input = {
      runId: newRunId(),
      seq: 3,
      feature: "numo_chat" as const,
      provider: "openrouter",
      generationId: "generation-1",
      billTo: { userId: MEMBER } as const,
      conversationId: "33333333-3333-4333-8333-333333333333",
      numoTurnId: "44444444-4444-4444-8444-444444444444",
      routineId: "55555555-5555-4555-8555-555555555555",
      cost: 0.01,
    };

    await recordAiUsage(input);
    await recordAiUsage(input);

    expect(inserted[0]).toMatchObject({
      idempotency_key: "openrouter:generation:generation-1",
      conversation_id: input.conversationId,
      numo_turn_id: input.numoTurnId,
      routine_id: input.routineId,
    });
    expect(upsertOptions).toEqual([
      { onConflict: "idempotency_key", ignoreDuplicates: true },
      { onConflict: "idempotency_key", ignoreDuplicates: true },
    ]);
  });
});

// Routine charges retain their cost and deduplication key while moving segments.
describe("routine usage attribution", () => {
  it.each([
    ["numo_chat", "routine_code"], ["web_search", "routine_code"],
  ] as const)("records routine-owned %s under %s", async (feature, expected) => {
    await recordAiUsage({ runId: "worker-ledger", seq: 12, feature,
      billTo: { userId: OWNER }, numoTurnId: "parent-turn", routineId: "routine-1", cost: 0.3 });
    expect(inserted[0]).toMatchObject({ feature: expected, cost: 0.3,
      numo_turn_id: "parent-turn", routine_id: "routine-1",
      idempotency_key: `worker-ledger:${feature}:12` });
  });

  it("keeps standalone worker search charges in their existing segment", async () => {
    await recordAiUsage({ runId: "worker-ledger", feature: "web_search",
      billTo: { userId: OWNER }, cost: 0.3 });
    expect(inserted[0].feature).toBe("web_search");
  });
});

// MIN-874: a member's personal key is paid by the member, so minddy keeps no
// trace of its calls.
describe("personal key usage", () => {
  it("never writes a call made with a personal key", async () => {
    const projectId = "aaaaaaaa-0005-4000-8000-000000000000";
    projects = [{ id: projectId, owner_id: OWNER }];

    await recordAiUsage({ runId: newRunId(), feature: "embedding", keyMode: "byok",
      billTo: { projectOwner: projectId }, projectId, cost: 0.2 });

    expect(inserted).toEqual([]);
    expect(upsertOptions).toEqual([]);
  });

  it("keeps the platform calls of a mixed batch", async () => {
    const runId = newRunId();

    await recordAiUsage([
      { runId, seq: 0, feature: "numo_chat", keyMode: "byok", billTo: { userId: MEMBER } },
      { runId, seq: 1, feature: "web_search", keyMode: "platform", billTo: { userId: MEMBER } },
    ]);

    expect(inserted.map((row) => [row.seq, row.key_mode])).toEqual([[1, "platform"]]);
  });
});

describe("task tier of each row (MIN-1097)", () => {
  it("writes the tier the router chose, and how it chose it", async () => {
    await recordAiUsage({ runId: newRunId(), feature: "numo_chat", keyMode: "platform",
      billTo: { userId: MEMBER }, routing: { tier: "complex", routedBy: "model" } });
    expect(inserted[0]).toMatchObject({ model_tier: "complex", routed_by: "model" });
  });

  it("files a fixed-tier feature under its tier without being told", async () => {
    await recordAiUsage({ runId: newRunId(), feature: "smart_fill", keyMode: "platform", billTo: { userId: MEMBER } });
    expect(inserted[0]).toMatchObject({ model_tier: "light", routed_by: "task" });
  });

  it("leaves rows that run no language model without a tier", async () => {
    await recordAiUsage({ runId: newRunId(), feature: "embedding", keyMode: "platform", billTo: { userId: MEMBER } });
    expect(inserted[0]).not.toHaveProperty("model_tier");
    expect(inserted[0]).not.toHaveProperty("routed_by");
  });

  it("still writes the row on a database without the tier columns", async () => {
    upsertErrors.push({ code: "PGRST204", message: "Could not find the 'model_tier' column" });
    await recordAiUsage({ runId: newRunId(), feature: "smart_fill", keyMode: "platform", billTo: { userId: MEMBER } });
    expect(upsertOptions).toHaveLength(2);
    expect(inserted).toHaveLength(1);
    expect(inserted[0]).not.toHaveProperty("model_tier");
    expect(errorSpy).not.toHaveBeenCalled();
  });
});

describe("calls whose provider returns no price (MIN-852)", () => {
  it("prices an OpenAI call from its tokens and flags the cost as computed", async () => {
    computeCallCost.mockResolvedValue(0.0042);
    await recordAiUsage({ runId: newRunId(), feature: "smart_fill", provider: "openai", keyMode: "platform",
      model: "gpt-5.2-mini", promptTokens: 1000, completionTokens: 200, billTo: { userId: MEMBER } });
    expect(computeCallCost).toHaveBeenCalledWith("openai", "gpt-5.2-mini", expect.objectContaining({ promptTokens: 1000 }));
    expect(inserted[0]).toMatchObject({ provider: "openai", cost: 0.0042, estimated: true });
  });

  it("keeps the cost unknown when the model has no published price", async () => {
    await recordAiUsage({ runId: newRunId(), feature: "smart_fill", provider: "openai", keyMode: "platform",
      model: "gpt-unlisted", promptTokens: 10, billTo: { userId: MEMBER } });
    expect(inserted[0]).toMatchObject({ cost: null });
    expect(inserted[0]).not.toHaveProperty("estimated");
  });

  it("never reprices a cost OpenRouter returned", async () => {
    await recordAiUsage({ runId: newRunId(), feature: "smart_fill", keyMode: "platform",
      model: "openai/gpt-5-mini", cost: 0.001, promptTokens: 10, billTo: { userId: MEMBER } });
    expect(computeCallCost).not.toHaveBeenCalled();
    expect(inserted[0]).toMatchObject({ cost: 0.001 });
  });
});
