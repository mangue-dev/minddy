import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ProcessChatCheckpoint, ProcessChatContext } from "./loop";
import { loopContext, loopEmitter } from "./loop-test-context";

const h = vi.hoisted(() => ({ fetchModel: vi.fn(), executeTool: vi.fn(), modelInfo: vi.fn() }));
vi.mock("./execute-tool", () => ({ executeTool: h.executeTool }));
vi.mock("@/lib/server/ai-runtime", () => ({ fetchAiChat: h.fetchModel }));
vi.mock("@/lib/server/agent/openrouter-index", () => ({
  getOpenRouterModelInfo: h.modelInfo,
  getCachedOpenRouterModelInfo: vi.fn(() => null),
  loadOpenRouterIndex: vi.fn(),
}));

const { processChat, NumoCompletionError } = await import("./loop");

// This French fixture reproduces the malformed tool protocol in the production i18n incident.
const INCIDENT_TEXT = 'Je relance la correction.<tool_call>create_issue<arg_key>title</arg_key><arg_value>Corriger les traductions</arg_value></tool_call>';
const TOOL = {
  type: "function" as const,
  function: { name: "create_issue", description: "Create an issue",
    parameters: { type: "object" as const, properties: { title: { type: "string" } } } },
};
const CALL = { index: 0, id: "native-call", function: {
  name: "create_issue", arguments: '{"title":"Correct translations"}',
} };

function response(parts: Array<Record<string, unknown>>, done = true): Response {
  return new Response(new ReadableStream<Uint8Array>({
    start(controller) {
      const encoder = new TextEncoder();
      parts.forEach((choice) => controller.enqueue(encoder.encode(
        `data: ${JSON.stringify({ id: "generation", model: "model", choices: [choice],
          usage: { prompt_tokens: 10, completion_tokens: 5, cost: 0.001 } })}\n\n`,
      )));
      if (done) controller.enqueue(encoder.encode("data: [DONE]\n\n"));
      controller.close();
    },
  }));
}

function textResponse(text: string): Response {
  return response([{ delta: { content: text }, finish_reason: "stop" }]);
}

function context(overrides: Partial<ProcessChatContext> = {}): ProcessChatContext {
  return loopContext({ beforeGeneration: vi.fn(), ...overrides });
}

function run(ctx = context(), emitter = loopEmitter()) {
  return processChat([{ role: "user", content: "Correct the untranslated strings" }],
    [TOOL], emitter, ctx);
}

describe("Numo completion contract", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    h.executeTool.mockResolvedValue({ success: true, result: { id: "issue" } });
    h.modelInfo.mockResolvedValue(null);
  });

  it("fails repeated serialized calls explicitly without executing their text", async () => {
    h.fetchModel.mockImplementation(async () => ({ model: "model", response: textResponse(INCIDENT_TEXT) }));
    const ctx = context();
    await expect(run(ctx)).rejects.toThrow(NumoCompletionError);
    expect(h.fetchModel).toHaveBeenCalledTimes(3);
    expect(h.executeTool).not.toHaveBeenCalled();
    expect(ctx.onGeneration).toHaveBeenCalledTimes(3);
    expect(ctx.persistCheckpoint).toHaveBeenLastCalledWith({ phase: "model", roundCount: 3,
      completionRepairs: 2, completionRepairPending: false, completionRepairExhausted: true,
      completionProblem: "a tool call was returned as text" });
  });

  it("reports the recorded problem when a retry finds the corrections exhausted", async () => {
    const ctx = context({ resumeCheckpoint: { phase: "model", roundCount: 13,
      completionRepairs: 2, completionRepairExhausted: true,
      completionProblem: "the response was empty" } });
    await expect(run(ctx)).rejects.toThrow(
      "The model did not complete the requested work: the response was empty.");
    expect(h.fetchModel).not.toHaveBeenCalled();
  });

  it("does not restart exhausted corrections after a durable retry", async () => {
    const ctx = context({ resumeCheckpoint: { phase: "model", roundCount: 3,
      completionRepairs: 2, completionRepairExhausted: true } });
    await expect(run(ctx)).rejects.toThrow(NumoCompletionError);
    expect(h.fetchModel).not.toHaveBeenCalled();
    expect(h.executeTool).not.toHaveBeenCalled();
  });

  it("preserves the repair bound and correction instruction across an interrupted retry", async () => {
    h.fetchModel.mockImplementation(async () => ({ model: "model", response: textResponse(INCIDENT_TEXT) }));
    const ctx = context({ resumeCheckpoint: { phase: "model", roundCount: 1,
      completionRepairs: 1, completionRepairPending: true } });
    await expect(run(ctx)).rejects.toThrow(NumoCompletionError);
    expect(h.fetchModel).toHaveBeenCalledTimes(2);
    expect(h.fetchModel.mock.calls[0][2]("model").messages.some(
      (message: { content?: string }) => message.content?.includes("advertised native tool calls"),
    )).toBe(true);
    expect(ctx.persistCheckpoint).toHaveBeenLastCalledWith(expect.objectContaining({
      completionRepairs: 2, completionRepairExhausted: true,
    }));
  });

  it("repairs a pending action after findings rather than accepting it as a final answer", async () => {
    // The French text is an intentional fixture from the failing final reply.
    const incident = 'La ligne 37 : « Objectives » non traduit en allemand. Je génère les diffs de avec contexte de namespace.';
    h.fetchModel.mockResolvedValueOnce({ model: "model", response: textResponse(incident) })
      .mockResolvedValueOnce({ model: "model", response: textResponse("Three translations were corrected and verified.") });
    const result = await run();
    expect(h.fetchModel).toHaveBeenCalledTimes(2);
    expect(result.fullContent).toBe("Three translations were corrected and verified.");
  });

  it.each([
    ["empty", () => response([{ delta: {}, finish_reason: "stop" }])],
    ["truncated", () => response([{ delta: { content: "The translation" }, finish_reason: "length" }])],
    ["native truncated", () => response([{ delta: { tool_calls: [CALL] }, finish_reason: "max_tokens" }])],
    ["clean EOF", () => response([{ delta: { content: "Partial response" } }], false)],
    ["pending action", () => textResponse("I will launch the correction now.")],
  ])("rejects repeated %s completions after bounded corrections", async (_name, build) => {
    h.fetchModel.mockImplementation(async () => ({ model: "model", response: build() }));
    await expect(run()).rejects.toThrow(NumoCompletionError);
    expect(h.fetchModel).toHaveBeenCalledTimes(3);
    expect(h.executeTool).not.toHaveBeenCalled();
  });

  // MIN-1042: the correction resent the same request with the same ceiling,
  // so a reply that needed more room was cut off three times in a row.
  describe("replies cut off by the output ceiling", () => {
    type Request = { maxOutputTokens: number; messages: Array<{ content?: string }> };
    let requests: Request[] = [];
    // Records each request as it is sent: the loop keeps mutating its history.
    function answer(...replies: Array<() => Response>) {
      requests = [];
      h.fetchModel.mockImplementation(async (_runtime, _model, build: (model: string) => Request) => {
        const body = build("model");
        requests.push({ ...body, messages: [...body.messages] });
        return { model: "model", response: replies[Math.min(requests.length, replies.length) - 1]() };
      });
    }
    // 4096, 8192 and 16384 tokens plus the 2048 of the default medium reasoning.
    const ceilings = () => requests.map((request) => request.maxOutputTokens);
    const lastPromptOf = (index: number) => requests[index].messages.at(-1)?.content ?? "";
    const truncatedText = () => response([
      { delta: { content: "The weekly report starts" }, finish_reason: "length" },
    ]);

    it("retries a truncated reply with twice the room and says why", async () => {
      answer(truncatedText, () => textResponse("The report was saved."));
      const ctx = context();
      const result = await run(ctx);
      expect(result.fullContent).toBe("The report was saved.");
      expect(ceilings()).toEqual([6144, 10240]);
      expect(lastPromptOf(1)).toContain("cut off by the output token limit");
      expect(lastPromptOf(1)).toContain("split long content across several calls");
      expect(ctx.persistCheckpoint).toHaveBeenCalledWith(expect.objectContaining({
        completionRepairPending: true, outputTokenBase: 8192,
        completionProblem: "the response reached its token limit",
      }));
    });

    it("carries the raised ceiling into the tools checkpoint of the next round (MIN-1119)", async () => {
      answer(truncatedText,
        () => response([{ delta: { tool_calls: [CALL] }, finish_reason: "tool_calls" }]),
        () => textResponse("The issue was created."));
      const ctx = context();
      await run(ctx);
      expect(ctx.persistToolRound).toHaveBeenCalledWith(expect.objectContaining({ outputTokenBase: 8192 }));
      // Every later write of the same checkpoint agrees with it.
      const tools = vi.mocked(ctx.persistCheckpoint).mock.calls
        .map(([checkpoint]) => checkpoint).filter((checkpoint) => checkpoint.phase === "tools");
      expect(tools.length).toBeGreaterThan(0);
      for (const checkpoint of tools) expect(checkpoint.outputTokenBase).toBe(8192);
    });

    it("caps the ceiling and still fails explicitly when every reply is cut off", async () => {
      answer(() => response([
        { delta: { tool_calls: [{ ...CALL, function: { ...CALL.function, arguments: '{"title":"Lo' } }] },
          finish_reason: "length" },
      ]));
      await expect(run()).rejects.toThrow("token limit");
      expect(ceilings()).toEqual([6144, 10240, 18432]);
      expect(h.executeTool).not.toHaveBeenCalled();
    });

    it("names the tool whose arguments were not valid JSON", async () => {
      answer(
        () => response([{ delta: { tool_calls: [{ ...CALL,
          function: { ...CALL.function, arguments: '{"title":' } }] }, finish_reason: "tool_calls" }]),
        () => response([{ delta: { tool_calls: [CALL] }, finish_reason: "tool_calls" }]),
        () => textResponse("The issue was created."),
      );
      const ctx = context();
      const result = await run(ctx);
      expect(result.fullContent).toBe("The issue was created.");
      expect(lastPromptOf(1)).toContain("tool call (create_issue) could not be run");
      expect(lastPromptOf(1)).toContain("valid JSON object");
      expect(h.executeTool).toHaveBeenCalledTimes(1);
      // The raised ceiling outlives the repaired round.
      expect(ceilings()).toEqual([6144, 10240, 10240]);
      expect(ctx.persistCheckpoint).toHaveBeenCalledWith(expect.objectContaining({
        phase: "model", roundCount: 2, outputTokenBase: 8192,
      }));
    });

    it("keeps the default ceiling for repairs that do not need room", async () => {
      answer(() => textResponse(INCIDENT_TEXT), () => textResponse("The issue was created."));
      await run();
      expect(ceilings()).toEqual([6144, 6144]);
      expect(lastPromptOf(1)).toContain("advertised native tool calls");
    });

    it("resumes a pending truncation repair with its prompt and ceiling", async () => {
      answer(() => textResponse("The report was saved."));
      const result = await run(context({ resumeCheckpoint: { phase: "model", roundCount: 1,
        completionRepairs: 1, completionRepairPending: true, outputTokenBase: 8192,
        completionProblem: "the response reached its token limit" } }));
      expect(result.fullContent).toBe("The report was saved.");
      expect(ceilings()).toEqual([10240]);
      expect(lastPromptOf(0)).toContain("cut off by the output token limit");
    });

    it("clamps an out-of-range stored ceiling", async () => {
      answer(() => textResponse("Done."));
      await run(context({ resumeCheckpoint: { phase: "model", roundCount: 1, outputTokenBase: 1e9 } }));
      expect(ceilings()).toEqual([18432]);
    });
  });

  it("repairs a reasoning-only reply with optional reasoning disabled", async () => {
    h.modelInfo.mockResolvedValue({ reasoning: { mandatory: false } });
    h.fetchModel.mockResolvedValueOnce({ model: "model", response: response([
      { delta: { reasoning: "The plan was saved; report its outcome." } },
      { delta: { content: "\n" }, finish_reason: "stop" },
    ]) }).mockResolvedValueOnce({ model: "model", response: textResponse("The implementation plan was saved to MIN-677.") });
    const ctx = context();
    const emitter = loopEmitter();
    const result = await processChat([
      { role: "user", content: "Generate an implementation plan for MIN-677." },
    ], [], emitter, ctx);

    expect(result.fullContent).toBe("The implementation plan was saved to MIN-677.");
    expect(result.suspension).toBeNull();
    expect(h.fetchModel).toHaveBeenCalledTimes(2);
    const initial = h.fetchModel.mock.calls[0][2]("model");
    const repair = h.fetchModel.mock.calls[1][2]("model");
    expect(initial.reasoning).toEqual({ effort: "medium" });
    expect(repair.reasoning).toEqual({ enabled: false });
    expect(repair.tools).toBeUndefined();
    expect(repair.messages.at(-1).content).toContain("Reasoning alone is not a reply");
    expect(repair.messages.at(-1).content).toContain("No tools are available");
    expect(ctx.persistCheckpoint).toHaveBeenCalledWith(expect.objectContaining({
      emptyAnswerRepair: true, completionRepairs: 1, completionRepairPending: true,
    }));
    expect(ctx.onGeneration).toHaveBeenCalledTimes(2);
    expect(ctx.beforeGeneration).toHaveBeenCalledTimes(2);
    expect(h.executeTool).not.toHaveBeenCalled();
    expect(emitter.emit).toHaveBeenCalledWith("content_delta", {
      delta: "The implementation plan was saved to MIN-677.",
    });
  });

  it.each([
    ["mandatory", { reasoning: { mandatory: true } }],
    ["unknown model", null],
    ["unknown reasoning capability", { reasoning: null }],
  ])("preserves reasoning when repairing an empty reply from a %s", async (_name, info) => {
    h.modelInfo.mockResolvedValue(info);
    h.fetchModel.mockResolvedValueOnce({ model: "model", response: textResponse("") })
      .mockResolvedValueOnce({ model: "model", response: textResponse("The plan was saved.") });
    await run();
    expect(h.fetchModel.mock.calls[1][2]("model").reasoning).toEqual({ effort: "medium" });
  });

  it("keeps reasoning-only failures bounded even when optional reasoning is disabled", async () => {
    h.modelInfo.mockResolvedValue({ reasoning: { mandatory: false } });
    h.fetchModel.mockImplementation(async () => ({ model: "model", response: response([
      { delta: { reasoning: "The task is complete." }, finish_reason: "stop" },
    ]) }));
    const ctx = context();
    await expect(run(ctx)).rejects.toThrow("the response was empty");
    expect(h.fetchModel).toHaveBeenCalledTimes(3);
    expect(ctx.onGeneration).toHaveBeenCalledTimes(3);
    expect(ctx.persistCheckpoint).toHaveBeenLastCalledWith(expect.objectContaining({
      emptyAnswerRepair: true, completionRepairs: 2, completionRepairExhausted: true,
    }));
    expect(h.executeTool).not.toHaveBeenCalled();
  });

  it("preserves the direct provider request when repairing an empty BYOK reply", async () => {
    h.fetchModel.mockResolvedValueOnce({ model: "model", response: textResponse("") })
      .mockResolvedValueOnce({ model: "model", response: textResponse("The plan was saved.") });
    await run(context({ aiRuntime: {
      provider: "anthropic", mode: "byok", apiKey: "byok-key", model: "model",
      baseUrl: "https://api.anthropic.com/v1", requestProfile: {
        usageAccounting: false, streamUsage: false, outputTokenField: "max_tokens",
        attribution: false, promptCaching: false,
      },
    } }));
    expect(h.modelInfo).not.toHaveBeenCalled();
    expect(h.fetchModel.mock.calls[1][2]("model").reasoning).toEqual({ effort: "medium" });
  });

  it("observes Stop during the repair capability lookup before opening another generation", async () => {
    let stopped = false;
    h.modelInfo.mockImplementation(async () => {
      stopped = true;
      return { reasoning: { mandatory: false } };
    });
    h.fetchModel.mockResolvedValueOnce({ model: "model", response: textResponse("") });
    const result = await run(context({ shouldStop: async () => stopped }));
    expect(result.fullContent).toBe("");
    expect(h.fetchModel).toHaveBeenCalledTimes(1);
    expect(h.executeTool).not.toHaveBeenCalled();
  });

  it("restores the selected reasoning effort after an empty repair executes a valid tool", async () => {
    h.modelInfo.mockResolvedValue({ reasoning: { mandatory: false } });
    const readCall = { ...CALL, function: { name: "list_issues", arguments: "{}" } };
    h.executeTool.mockResolvedValue({ success: true, result: { issues: [] } });
    h.fetchModel.mockResolvedValueOnce({ model: "model", response: textResponse("") })
      .mockResolvedValueOnce({ model: "model", response: response([
        { delta: { tool_calls: [readCall] }, finish_reason: "tool_calls" },
      ]) }).mockResolvedValueOnce({ model: "model", response: textResponse("No issues were found.") });
    const result = await processChat([{ role: "user", content: "List the issues." }],
      [{ ...TOOL, function: { ...TOOL.function, name: "list_issues" } }],
      loopEmitter(), context());
    expect(result.fullContent).toBe("No issues were found.");
    expect(h.fetchModel.mock.calls[1][2]("model").reasoning).toEqual({ enabled: false });
    expect(h.fetchModel.mock.calls[2][2]("model").reasoning).toEqual({ effort: "medium" });
    expect(h.executeTool).toHaveBeenCalledTimes(1);
  });

  it("restores the visible-answer repair mode after an interrupted durable retry", async () => {
    h.modelInfo.mockResolvedValue({ reasoning: { mandatory: false } });
    h.fetchModel.mockResolvedValueOnce({ model: "model", response: textResponse("The plan was saved.") });
    const result = await run(context({ resumeCheckpoint: {
      phase: "model", roundCount: 1, completionRepairs: 1,
      completionRepairPending: true, emptyAnswerRepair: true,
    } }));
    expect(result.fullContent).toBe("The plan was saved.");
    const request = h.fetchModel.mock.calls[0][2]("model");
    expect(request.reasoning).toEqual({ enabled: false });
    expect(request.messages.at(-1).content).toContain("no visible answer");
    expect(request.tools).toEqual([TOOL]);
    expect(h.executeTool).not.toHaveBeenCalled();
  });

  it("accepts a DONE terminal without a finish field for compatible providers", async () => {
    h.fetchModel.mockResolvedValueOnce({ model: "model", response: response([{ delta: { content: "Verified three translations." } }]) });
    const result = await run();
    expect(result.fullContent).toBe("Verified three translations.");
    expect(h.fetchModel).toHaveBeenCalledTimes(1);
  });

  // French is an intentional locale fixture for optional follow-up wording.
  it.each([
    "All checks passed. I'll run the full suite if needed.",
    "Les tests passent. Je vais lancer la suite complète si nécessaire.",
  ])("accepts a conditional follow-up without generating a correction: %s", async (answer) => {
    h.fetchModel.mockResolvedValueOnce({ model: "model", response: textResponse(answer) });
    const ctx = context();
    const result = await run(ctx);
    expect(result.fullContent).toBe(answer);
    expect(h.fetchModel).toHaveBeenCalledTimes(1);
    expect(ctx.onGeneration).toHaveBeenCalledTimes(1);
    expect(ctx.persistCheckpoint).not.toHaveBeenCalled();
    expect(h.executeTool).not.toHaveBeenCalled();
  });

  it.each([
    ["DONE", `data: ${JSON.stringify({ choices: [{ delta: { content: "Verified three translations." } }] })}\n\ndata: [DONE]`],
    ["compact DONE", `data:${JSON.stringify({ choices: [{ delta: { content: "Verified three translations." } }] })}\n\ndata:[DONE]`],
    ["finish", `data: ${JSON.stringify({ choices: [{ delta: { content: "Verified three translations." }, finish_reason: "stop" }] })}`],
  ])("flushes a final %s SSE line without a trailing newline", async (_name, wire) => {
    h.fetchModel.mockResolvedValueOnce({ model: "model", response: new Response(wire) });
    const result = await run();
    expect(result.fullContent).toBe("Verified three translations.");
    expect(h.fetchModel).toHaveBeenCalledTimes(1);
  });

  it("executes a valid native call in the final SSE line without a trailing newline", async () => {
    const wire = `data: ${JSON.stringify({ choices: [{ delta: { tool_calls: [CALL] }, finish_reason: "tool_calls" }] })}`;
    h.fetchModel.mockResolvedValueOnce({ model: "model", response: new Response(wire) })
      .mockResolvedValueOnce({ model: "model", response: textResponse("Created the issue.") });
    const result = await run();
    expect(result.fullContent).toBe("Created the issue.");
    expect(h.executeTool).toHaveBeenCalledTimes(1);
  });

  it("recognizes a token-limit terminal in a final SSE line without a trailing newline", async () => {
    const wire = `data: ${JSON.stringify({ choices: [{ delta: { content: "Partial answer" }, finish_reason: "length" }] })}`;
    h.fetchModel.mockImplementation(async () => ({ model: "model", response: new Response(wire) }));
    await expect(run()).rejects.toThrow("token limit");
    expect(h.fetchModel).toHaveBeenCalledTimes(3);
  });

  it.each(["unexpected_terminal", "content_filter"])("does not accept finish_reason %s as successful completion", async (finish) => {
    h.fetchModel.mockImplementation(async () => ({ model: "model", response: response([
      { delta: { content: "Partial answer" }, finish_reason: finish },
    ]) }));
    const ctx = context();
    await expect(run(ctx)).rejects.toThrow("successful finish");
    expect(h.fetchModel).toHaveBeenCalledTimes(3);
    expect(ctx.onGeneration).toHaveBeenCalledTimes(3);
  });

  it.each([
    ["non-array delta", { tool_calls: CALL }],
    ["null call", { tool_calls: [null] }],
    ["invalid index", { tool_calls: [{ ...CALL, index: -1 }] }],
    ["non-string ID", { tool_calls: [{ ...CALL, id: 12 }] }],
    ["missing ID", { tool_calls: [{ ...CALL, id: "" }] }],
    ["missing name", { tool_calls: [{ ...CALL, function: { ...CALL.function, name: "" } }] }],
    ["incomplete JSON", { tool_calls: [{ ...CALL, function: { ...CALL.function, arguments: '{"objective":' } }] }],
    ["array arguments", { tool_calls: [{ ...CALL, function: { ...CALL.function, arguments: "[]" } }] }],
    ["non-string arguments", { tool_calls: [{ ...CALL, function: { ...CALL.function, arguments: 12 } }] }],
    ["duplicate IDs", { tool_calls: [CALL, { ...CALL, index: 1 }] }],
  ])("repairs malformed native tool output (%s) without executing it or losing usage", async (_name, delta) => {
    h.fetchModel.mockImplementation(async () => ({ model: "model", response: response([
      { delta, finish_reason: "tool_calls" },
    ]) }));
    const ctx = context();
    await expect(run(ctx)).rejects.toThrow("malformed");
    expect(h.fetchModel).toHaveBeenCalledTimes(3);
    expect(ctx.onGeneration).toHaveBeenCalledTimes(3);
    expect(ctx.persistToolRound).not.toHaveBeenCalled();
    expect(h.executeTool).not.toHaveBeenCalled();
  });

  // Claude Haiku 5.5 ended long update calls with "})}" or "}}}" and failed
  // the turn after three identical corrections.
  it.each(['{"title":"Correct translations"})}', '{"title":"Correct translations"}}}'])(
    "runs a call whose only error is its closing brackets (%s) without a correction", async (args) => {
      h.fetchModel.mockResolvedValueOnce({ model: "model", response: response([
        { delta: { tool_calls: [{ ...CALL, function: { ...CALL.function, arguments: args } }] }, finish_reason: "tool_calls" },
      ]) }).mockResolvedValueOnce({ model: "model", response: textResponse("The issue was created.") });
      const ctx = context();
      const result = await run(ctx);
      expect(h.fetchModel).toHaveBeenCalledTimes(2);
      expect(h.executeTool).toHaveBeenCalledTimes(1);
      expect(h.executeTool.mock.calls[0][1]).toEqual({ title: "Correct translations" });
      expect(h.fetchModel.mock.calls[1][2]("model").messages).toContainEqual(expect.objectContaining({
        role: "assistant",
        tool_calls: [expect.objectContaining({ function: { name: "create_issue", arguments: '{"title":"Correct translations"}' } })],
      }));
      expect(result.fullContent).toBe("The issue was created.");
    });

  it("repairs a protocol error with the tools still offered, however long the turn", async () => {
    h.fetchModel.mockResolvedValueOnce({ model: "model", response: textResponse(INCIDENT_TEXT) })
      .mockResolvedValueOnce({ model: "model", response: textResponse("The issue was created.") });
    const result = await run(context({ resumeCheckpoint: { phase: "model", roundCount: 40 } }));
    expect(h.fetchModel).toHaveBeenCalledTimes(2);
    expect(h.fetchModel.mock.calls[1][2]("model").tools).toEqual([TOOL]);
    expect(result.fullContent).toBe("The issue was created.");
  });

  it("observes Stop before a corrective generation", async () => {
    let stopped = false;
    h.fetchModel.mockResolvedValueOnce({ model: "model", response: textResponse(INCIDENT_TEXT) });
    const ctx = context({ shouldStop: async () => stopped,
      persistCheckpoint: vi.fn(async () => { stopped = true; }) });
    const result = await run(ctx);
    expect(h.fetchModel).toHaveBeenCalledTimes(1);
    expect(h.executeTool).not.toHaveBeenCalled();
    expect(result.fullContent).toBe("");
  });

  it("checks the budget again before a corrective generation can call the provider", async () => {
    h.fetchModel.mockResolvedValueOnce({ model: "model", response: textResponse(INCIDENT_TEXT) });
    const ctx = context({ beforeGeneration: vi.fn().mockResolvedValueOnce(undefined)
      .mockRejectedValueOnce(new Error("Operation budget exhausted")) });
    await expect(run(ctx)).rejects.toThrow("Operation budget exhausted");
    expect(h.fetchModel).toHaveBeenCalledTimes(1);
    expect(ctx.onGeneration).toHaveBeenCalledTimes(1);
    expect(h.executeTool).not.toHaveBeenCalled();
  });

  // MIN-1008: a turn has no tool round limit; spend budgets and Stop end it.
  it("keeps executing tool calls long after the former twelve-round limit", async () => {
    h.fetchModel.mockResolvedValueOnce({ model: "model", response: response([
      { delta: { tool_calls: [CALL] }, finish_reason: "tool_calls" },
    ]) }).mockResolvedValueOnce({ model: "model", response: textResponse("Two issues were created.") });
    const ctx = context({ resumeCheckpoint: { phase: "model", roundCount: 40 } });
    const result = await run(ctx);
    expect(h.executeTool).toHaveBeenCalledTimes(1);
    expect(h.fetchModel.mock.calls[0][2]("model").tools).toEqual([TOOL]);
    expect(ctx.persistCheckpoint).toHaveBeenCalledWith(expect.objectContaining({ phase: "model", roundCount: 41 }));
    expect(result.fullContent).toBe("Two issues were created.");
  });

  it("resumes a pending tool round whatever its number", async () => {
    h.fetchModel.mockResolvedValueOnce({ model: "model", response: textResponse("The issue was created.") });
    const result = await run(context({ resumeCheckpoint: { phase: "tools", roundCount: 40,
      assistantMessageId: "tool-round", pendingToolCalls: [{ id: CALL.id, type: "function", function: CALL.function }] } }));
    expect(h.executeTool).toHaveBeenCalledTimes(1);
    expect(result.fullContent).toBe("The issue was created.");
  });

  it.each([
    ["malformed arguments", { phase: "tools", roundCount: 2,
      pendingToolCalls: [{ id: CALL.id, type: "function", function: { ...CALL.function, arguments: "{" } }] }],
    ["missing tool calls", { phase: "tools", roundCount: 2, pendingToolCalls: [] }],
  ])("does not execute a resumed tool checkpoint that violates the %s contract", async (_name, checkpoint) => {
    const ctx = context({ resumeCheckpoint: checkpoint as ProcessChatCheckpoint });
    await expect(run(ctx)).rejects.toThrow(NumoCompletionError);
    expect(h.fetchModel).not.toHaveBeenCalled();
    expect(h.executeTool).not.toHaveBeenCalled();
    expect(ctx.persistCheckpoint).not.toHaveBeenCalled();
  });
});
