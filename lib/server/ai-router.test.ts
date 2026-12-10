import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * The Auto router's classifier (MIN-1097, MIN-1131): the decision model picks
 * the tier of a Numo request, its hesitation is settled from its own
 * probabilities, and only a call that gives no answer lands on the rules.
 */

vi.mock("server-only", () => ({}));

const { callDecisionModel, resolveDecisionRoute, getAppConfigValues } = vi.hoisted(() => ({
  callDecisionModel: vi.fn(),
  resolveDecisionRoute: vi.fn(),
  getAppConfigValues: vi.fn(),
}));

vi.mock("@/lib/server/decisions/decision-model", () => ({ callDecisionModel }));
vi.mock("@/lib/server/decisions/engine", () => ({ resolveDecisionRoute }));
vi.mock("@/lib/server/app-config", () => ({ getAppConfigValues }));
vi.mock("@/lib/server/ai-usage", () => ({ newRunId: () => "run-1" }));

const { buildRoutingSpec, routeAutoTask, ROUTING_TIMEOUT_MS } = await import("./ai-router");

const TEXT = "Draft the release plan for the mobile app and list the issues it needs";
const REQUEST = { text: TEXT, surface: "chat" as const };

/** A decision-model answer to the tier question, as the adapter parses it. */
function answer(tier: string, probabilities: Record<string, number>, confidence: number) {
  return {
    ok: true,
    model: "typesafe/jev-1.14-20261014",
    answers: { tier: { value: tier, probability: probabilities[tier] ?? null, confidence, optionProbabilities: probabilities } },
  };
}

let warn: ReturnType<typeof vi.spyOn>;
let info: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  callDecisionModel.mockReset();
  resolveDecisionRoute.mockReset().mockResolvedValue({ engine: "model" });
  getAppConfigValues.mockReset().mockResolvedValue({});
  warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  info = vi.spyOn(console, "info").mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
});

/** Every line the router logged: none may carry the request. */
function logged(): string {
  return [...warn.mock.calls, ...info.mock.calls].map((call) => call.join(" ")).join("\n");
}

describe("routeAutoTask", () => {
  it("runs the tier a confident decision model picked, billed to the account", async () => {
    callDecisionModel.mockResolvedValue(answer("complex", { light: 0, standard: 0.05, complex: 0.95 }, 0.93));
    await expect(routeAutoTask({ userId: "u1", signals: REQUEST, projectId: "p1" })).resolves.toEqual({
      tier: "complex",
      routedBy: "model",
    });
    const [spec, ctx, options] = callDecisionModel.mock.calls[0]!;
    expect(spec.useCase).toBe("task_routing");
    expect(ctx).toMatchObject({ billTo: { userId: "u1" }, projectId: "p1", feature: "ai_routing" });
    expect(options).toEqual({ timeoutMs: ROUTING_TIMEOUT_MS });
    expect(logged()).toBe("");
  });

  it("keeps the classifier's numbers and the tier that ran for the ledger", async () => {
    const reply = answer("light", { light: 0.46, standard: 0.52, complex: 0.02 }, 0.28);
    callDecisionModel.mockResolvedValue(reply);
    await routeAutoTask({ userId: "u1", signals: REQUEST });
    const ctx = callDecisionModel.mock.calls[0]![1];
    expect(ctx.routingAnswer(reply.answers)).toEqual({
      light: 0.46, standard: 0.52, complex: 0.02, confidence: 0.28, tier: "standard",
    });
  });

  it("settles a hesitation on the higher of the two most probable tiers", async () => {
    callDecisionModel.mockResolvedValue(answer("light", { light: 0.44, standard: 0.48, complex: 0.08 }, 0.22));
    await expect(routeAutoTask({ userId: "u1", signals: REQUEST })).resolves.toEqual({
      tier: "standard",
      routedBy: "model",
    });
    expect(logged()).toContain("hesitant light=0.44 standard=0.48 complex=0.08 confidence=0.22 picked=light tier=standard");
    expect(logged()).not.toContain("Draft");
  });

  it("never runs the complex tier the classifier gives little chance", async () => {
    // A 40-event background wake on the preview: the rules sent it to complex.
    callDecisionModel.mockResolvedValue(answer("light", { light: 0.37, standard: 0.33, complex: 0.3 }, 0.06));
    const wake = { text: `[Background wake] ${"- event\n".repeat(40)}`, surface: "background" as const };
    await expect(routeAutoTask({ userId: "u1", signals: wake })).resolves.toEqual({ tier: "standard", routedBy: "model" });
    // Hesitant in the background, even a likely complex tier waits for a confident pick.
    callDecisionModel.mockResolvedValue(answer("standard", { light: 0.29, standard: 0.38, complex: 0.36 }, 0.07));
    await expect(routeAutoTask({ userId: "u1", signals: wake })).resolves.toEqual({ tier: "standard", routedBy: "model" });
    await expect(routeAutoTask({ userId: "u1", signals: { ...wake, surface: "chat" } })).resolves.toEqual({ tier: "complex", routedBy: "model" });
  });

  it("reads the floor from the instance's settings", async () => {
    getAppConfigValues.mockResolvedValue({ ai_routing_confidence_floor: "0.2" });
    callDecisionModel.mockResolvedValue(answer("light", { light: 0.44, standard: 0.48, complex: 0.08 }, 0.22));
    await expect(routeAutoTask({ userId: "u1", signals: REQUEST })).resolves.toEqual({ tier: "light", routedBy: "model" });
    expect(getAppConfigValues).toHaveBeenCalledWith(["ai_routing_confidence_floor"]);
  });

  it("skips the decision model for a one-word reply", async () => {
    await expect(routeAutoTask({ userId: "u1", signals: { text: "thanks", surface: "chat" } })).resolves.toEqual({
      tier: "light",
      routedBy: "heuristic",
    });
    expect(callDecisionModel).not.toHaveBeenCalled();
  });

  it.each([
    ["a failed call", "reason=timeout", () => callDecisionModel.mockResolvedValue({ ok: false, reason: "timeout" })],
    ["an unknown tier", "reason=no_tier", () =>
      callDecisionModel.mockResolvedValue(answer("huge", { huge: 0.9 }, 0.9))],
    ["a thrown error", "reason=error", () => callDecisionModel.mockRejectedValue(new Error("network"))],
  ])("falls back to the rules on %s, with one line that carries no text", async (_label, line, arrange) => {
    arrange();
    const routing = await routeAutoTask({ userId: "u1", signals: REQUEST });
    expect(routing.routedBy).toBe("heuristic");
    expect(warn).toHaveBeenCalledTimes(1);
    expect(logged()).toContain(`[ai-router] fallback ${line} tier=${routing.tier}`);
    expect(logged()).not.toContain("release plan");
  });

  it("lets the rules decide, silently, when decisions run on a language model", async () => {
    resolveDecisionRoute.mockResolvedValue({ engine: "llm" });
    const routing = await routeAutoTask({ userId: "u1", signals: REQUEST });
    expect(routing.routedBy).toBe("heuristic");
    expect(callDecisionModel).not.toHaveBeenCalled();
    expect(logged()).toBe("");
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

  it("gives a background wake's counts beside its event list", () => {
    const spec = buildRoutingSpec({
      text: "[Background wake] 40 events touched your issues.",
      surface: "background",
      background: { events: 40, eventTypes: 3, reason: "memory_instruction", instructions: 2 },
    });
    expect(spec.state).toMatchObject({
      request: "[Background wake] 40 events touched your issues.",
      surface: "background",
      background_events: 40,
      background_event_types: 3,
      background_reason: "memory_instruction",
      standing_instructions: 2,
    });
  });
});
