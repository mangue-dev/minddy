import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * The Auto router's classifier (MIN-1097): the decision model picks the tier
 * of a Numo request, and every way it can fail lands on the heuristic
 * instead of failing the turn.
 */

vi.mock("server-only", () => ({}));

const { callDecisionModel, resolveDecisionRoute, loadDecisionModelSettings } = vi.hoisted(() => ({
  callDecisionModel: vi.fn(),
  resolveDecisionRoute: vi.fn(),
  loadDecisionModelSettings: vi.fn(),
}));

vi.mock("@/lib/server/decisions/decision-model", () => ({ callDecisionModel }));
vi.mock("@/lib/server/decisions/engine", () => ({ resolveDecisionRoute }));
vi.mock("@/lib/server/decisions/runner", () => ({ loadDecisionModelSettings }));
vi.mock("@/lib/server/ai-usage", () => ({ newRunId: () => "run-1" }));

const { buildRoutingSpec, routeAutoTask, ROUTING_TIMEOUT_MS } = await import("./ai-router");

const REQUEST = { text: "Draft the release plan for the mobile app and list the issues it needs", surface: "chat" as const };

beforeEach(() => {
  callDecisionModel.mockReset();
  resolveDecisionRoute.mockReset().mockResolvedValue({ engine: "model" });
  loadDecisionModelSettings.mockReset().mockResolvedValue({ confidenceFloor: 0.6 });
});

describe("routeAutoTask", () => {
  it("runs the tier the decision model picked, billed to the account", async () => {
    callDecisionModel.mockResolvedValue({ ok: true, answers: { tier: { value: "complex", probability: 0.9, confidence: 0.9 } } });
    await expect(routeAutoTask({ userId: "u1", signals: REQUEST, projectId: "p1" })).resolves.toEqual({
      tier: "complex",
      routedBy: "model",
    });
    const [spec, ctx, options] = callDecisionModel.mock.calls[0]!;
    expect(spec.useCase).toBe("task_routing");
    expect(ctx).toMatchObject({ billTo: { userId: "u1" }, projectId: "p1", feature: "ai_routing" });
    expect(options).toEqual({ timeoutMs: ROUTING_TIMEOUT_MS });
  });

  it("skips the decision model for a one-word reply", async () => {
    await expect(routeAutoTask({ userId: "u1", signals: { text: "thanks", surface: "chat" } })).resolves.toEqual({
      tier: "light",
      routedBy: "heuristic",
    });
    expect(callDecisionModel).not.toHaveBeenCalled();
  });

  it.each([
    ["a failed call", () => callDecisionModel.mockResolvedValue({ ok: false, error: "timeout" })],
    ["an answer under the floor", () =>
      callDecisionModel.mockResolvedValue({ ok: true, answers: { tier: { value: "light", probability: 0.3, confidence: 0.3 } } })],
    ["an unknown tier", () =>
      callDecisionModel.mockResolvedValue({ ok: true, answers: { tier: { value: "huge", probability: 0.9, confidence: 0.9 } } })],
    ["a thrown error", () => callDecisionModel.mockRejectedValue(new Error("network"))],
    ["decisions run on a language model", () => resolveDecisionRoute.mockResolvedValue({ engine: "llm" })],
  ])("falls back to the heuristic on %s", async (_label, arrange) => {
    arrange();
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const routing = await routeAutoTask({ userId: "u1", signals: REQUEST });
    expect(routing.routedBy).toBe("heuristic");
  });
});

describe("buildRoutingSpec", () => {
  it("sends counts and a bounded excerpt, never the whole request", () => {
    const spec = buildRoutingSpec({ text: "a ".repeat(3_000), surface: "comment", attachments: 2, skills: 1 });
    expect(String(spec.state.request).length).toBeLessThanOrEqual(2_001);
    expect(spec.state).toMatchObject({ request_words: 3_000, surface: "comment", attachments: 2, selected_skills: 1 });
    const question = spec.questions[0]!;
    expect(question.kind).toBe("single_choice");
    expect("options" in question ? question.options.map((option) => option.value) : []).toEqual(["light", "standard", "complex"]);
  });
});
