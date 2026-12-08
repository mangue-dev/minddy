import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { recordAiUsage } from "@/lib/server/ai-usage";
import * as aiRuntime from "@/lib/server/ai-runtime";
import { getAgentProvider } from "@/lib/agent-providers";

const { modelInfoMock, refreshIndexMock } = vi.hoisted(() => ({
  modelInfoMock: vi.fn(), refreshIndexMock: vi.fn(),
}));
vi.mock("@/lib/server/agent/openrouter-index", () => ({
  getCachedOpenRouterModelInfo: modelInfoMock, loadOpenRouterIndex: refreshIndexMock,
}));

vi.mock("@/lib/server/ai-provider-request", () => ({
  fetchAiProvider: (_provider: string, url: string, init: RequestInit) => fetch(url, init),
}));

/**
 * `forcedToolCall` is shared by smart fill, conversation titles, import
 * matching, brief splitting, and feedback review. It handles routing suffix
 * fallback for all consumers.
 *
 * A refused suffixed model may retry without the suffix. Timeouts do not retry.
 */

vi.mock("@/lib/server/ai-usage", () => ({
  recordAiUsage: vi.fn(async () => {}),
  newRunId: () => "run-test",
  parseOpenRouterUsage: () => ({
    promptTokens: null,
    completionTokens: null,
    totalTokens: null,
    cost: null,
  }),
}));

const { forcedToolCall } = await import("./forced-tool-call");

/** An OpenRouter response that carries the unique expected tool call. */
function okResponse(model: string) {
  return {
    ok: true,
    json: async () => ({
      model,
      choices: [
        {
          message: {
            tool_calls: [{ function: { name: "pick", arguments: JSON.stringify({ model }) } }],
          },
        },
      ],
    }),
  } as unknown as Response;
}

function refusal() {
  return {
    ok: false,
    status: 404,
    text: async () => "No endpoints found matching your data policy",
  } as unknown as Response;
}

function call(model: string) {
  return forcedToolCall(model, "system", "user", "pick", { type: "object" }, { record: TEST_RECORD,
    logPrefix: "[test]",
  });
}

/** Model sent on each attempt. */
const modelsSent: string[] = [];

/** Replace `fetch` and record the model used by each request. */
function stubFetch(handler: (model: string) => Response) {
  vi.spyOn(globalThis, "fetch").mockImplementation((async (
    _url: string,
    init: { body: string },
  ) => {
    const { model } = JSON.parse(init.body) as { model: string };
    modelsSent.push(model);
    return handler(model);
  }) as unknown as typeof fetch);
}

beforeEach(() => {
  modelsSent.length = 0;
  modelInfoMock.mockReset();
  refreshIndexMock.mockReset().mockResolvedValue(undefined);
  process.env.MINDDY_EDITION = "cloud";
  process.env.MINDDY_MANAGED_AI = "1";
  process.env.OPENROUTER_API_KEY = "sk-test";
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
});


/** Who pays in these tests: the platform, so no account key is resolved. */
const TEST_RECORD = { feature: "smart_fill" as const, billTo: { platform: "test" } };

describe("forcedToolCall optional reasoning", () => {
  it("disables optional reasoning on both routing attempts", async () => {
    modelInfoMock.mockReturnValue({ reasoning: { mandatory: false, efforts: ["high", "xhigh"] } });
    const reasoning: unknown[] = [];
    vi.spyOn(globalThis, "fetch").mockImplementation(async (_url, init) => {
      const body = JSON.parse(init!.body as string);
      reasoning.push(body.reasoning);
      return body.model.includes(":") ? refusal() : okResponse(body.model);
    });
    expect(await forcedToolCall("deepseek/deepseek-v4-flash:nitro", "system", "user", "pick", {}, { record: TEST_RECORD,
      preferNonReasoning: true, reasoning: "low",
    })).toEqual({ model: "deepseek/deepseek-v4-flash" });
    expect(modelInfoMock).toHaveBeenCalledWith("deepseek/deepseek-v4-flash:nitro");
    expect(reasoning).toEqual([{ enabled: false }, { enabled: false }]);
  });

  it.each([
    { reasoning: { mandatory: true, efforts: ["low"] } },
    { reasoning: null },
    null,
  ])("preserves effort when optional reasoning is unconfirmed: %j", async (info) => {
    modelInfoMock.mockReturnValue(info);
    let reasoning: unknown;
    vi.spyOn(globalThis, "fetch").mockImplementation(async (_url, init) => {
      reasoning = JSON.parse(init!.body as string).reasoning;
      return okResponse("configured-model");
    });
    await forcedToolCall("configured-model", "system", "user", "pick", {}, { record: TEST_RECORD,
      preferNonReasoning: true, reasoning: "low",
    });
    expect(reasoning).toEqual({ effort: "low", exclude: false });
  });

  it("uses the effective BYOK model rather than platform model metadata", async () => {
    vi.spyOn(aiRuntime, "resolveAiRuntime").mockResolvedValue({
      apiKey: "byok-key", mode: "byok", provider: "openrouter",
      baseUrl: "https://openrouter.ai/api/v1", model: "mandatory-byok-model",
      requestProfile: getAgentProvider("openrouter")!.requestProfile,
    });
    modelInfoMock.mockReturnValue({ reasoning: { mandatory: true, efforts: ["low"] } });
    stubFetch(() => okResponse("mandatory-byok-model"));
    await forcedToolCall("platform-model", "system", "user", "pick", {}, {
      preferNonReasoning: true, reasoning: "low", modelKey: "smart_fill_model",
      record: { feature: "smart_fill", billTo: { userId: "user-id" } },
    });
    expect(modelInfoMock).toHaveBeenCalledWith("mandatory-byok-model");
    expect(modelsSent).toEqual(["mandatory-byok-model"]);
  });

  it("leaves direct BYOK providers on their existing effort contract", async () => {
    vi.spyOn(aiRuntime, "resolveAiRuntime").mockResolvedValue({
      apiKey: "byok-key", mode: "byok", provider: "openai",
      baseUrl: "https://api.openai.com/v1", model: "gpt-5.1",
      requestProfile: getAgentProvider("openai")!.requestProfile,
    });
    let body: Record<string, unknown> = {};
    vi.spyOn(globalThis, "fetch").mockImplementation(async (_url, init) => {
      body = JSON.parse(init!.body as string);
      return okResponse("gpt-5.1");
    });
    await forcedToolCall("platform-model", "system", "user", "pick", {}, {
      preferNonReasoning: true, reasoning: "low", modelKey: "smart_fill_model",
      record: { feature: "smart_fill", billTo: { userId: "user-id" } },
    });
    expect(modelInfoMock).not.toHaveBeenCalled();
    expect(refreshIndexMock).not.toHaveBeenCalled();
    expect(body.reasoning_effort).toBe("low");
    expect(body).not.toHaveProperty("reasoning");
  });

  it.each([
    // A cold cache waits at most COLD_CATALOG_WAIT_MS, then keeps its effort.
    ["cold", null, { effort: "low", exclude: false }, 1_500],
    ["stale", { reasoning: { mandatory: false, efforts: ["high"] } }, { enabled: false }, 0],
  ])("preserves generation time during a slow %s catalog refresh", async (_state, info, reasoning, startMs) => {
    vi.useFakeTimers();
    modelInfoMock.mockReturnValue(info);
    const timeout = vi.spyOn(AbortSignal, "timeout").mockImplementation(ms => {
      const deadline = new AbortController();
      setTimeout(() => deadline.abort(), ms);
      return deadline.signal;
    });
    refreshIndexMock.mockImplementation(() => new Promise<void>(resolve => setTimeout(resolve, 10_000)));
    const fetch = vi.spyOn(globalThis, "fetch").mockImplementation(async (_url, init) => {
      expect(JSON.parse(init!.body as string).reasoning).toEqual(reasoning);
      return new Promise<Response>((resolve, reject) => {
        init!.signal!.addEventListener("abort", () => reject(init!.signal!.reason), { once: true });
        setTimeout(() => resolve(okResponse("model")), 15_000);
      });
    });
    const pending = forcedToolCall("model", "system", "user", "pick", {}, { record: TEST_RECORD,
      preferNonReasoning: true, reasoning: "low", timeoutMs: 20_000,
    });
    await vi.advanceTimersByTimeAsync(0);
    expect(refreshIndexMock).toHaveBeenCalledTimes(1);
    expect(timeout).toHaveBeenCalledWith(20_000);
    if (startMs > 0) {
      expect(fetch).not.toHaveBeenCalled();
      await vi.advanceTimersByTimeAsync(startMs);
    }
    expect(fetch).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(15_000);
    expect(await pending).toEqual({ model: "model" });
    expect(console.error).not.toHaveBeenCalled();
    vi.useRealTimers();
  });

  it("disables optional reasoning once a cold catalog loads within the wait (MIN-687)", async () => {
    // Fresh instance: nothing cached until the in-flight load lands.
    let loaded = false;
    modelInfoMock.mockImplementation(() =>
      loaded ? { reasoning: { mandatory: false, efforts: ["high"] } } : null);
    refreshIndexMock.mockImplementation(async () => { loaded = true; });
    let reasoning: unknown;
    vi.spyOn(globalThis, "fetch").mockImplementation(async (_url, init) => {
      reasoning = JSON.parse(init!.body as string).reasoning;
      return okResponse("deepseek/deepseek-v4-flash");
    });
    await forcedToolCall("deepseek/deepseek-v4-flash", "system", "user", "pick", {}, { record: TEST_RECORD,
      preferNonReasoning: true, reasoning: "low", logPrefix: "[test]",
    });
    expect(reasoning).toEqual({ enabled: false });
    expect(console.warn).not.toHaveBeenCalledWith("[test] reasoning_metadata_unavailable");
  });

  it("uses cached optional reasoning while catalog refresh is stalled", async () => {
    modelInfoMock.mockReturnValue({ reasoning: { mandatory: false, efforts: ["high"] } });
    refreshIndexMock.mockImplementation(() => new Promise(() => {}));
    vi.spyOn(globalThis, "fetch").mockImplementation(async (_url, init) => {
      expect(JSON.parse(init!.body as string).reasoning).toEqual({ enabled: false });
      return okResponse("model");
    });
    expect(await forcedToolCall("model", "system", "user", "pick", {}, { record: TEST_RECORD,
      preferNonReasoning: true, reasoning: "low",
    })).toEqual({ model: "model" });
  });

  it("keeps the current effort when no metadata is cached and refresh fails", async () => {
    modelInfoMock.mockReturnValue(null);
    refreshIndexMock.mockRejectedValue(new Error("Private catalog detail"));
    vi.spyOn(globalThis, "fetch").mockImplementation(async (_url, init) => {
      expect(JSON.parse(init!.body as string).reasoning).toEqual({ effort: "low", exclude: false });
      return okResponse("model");
    });
    expect(await forcedToolCall("model", "system", "user", "pick", {}, { record: TEST_RECORD,
      preferNonReasoning: true, reasoning: "low", logPrefix: "[test]",
    })).toEqual({ model: "model" });
    expect(console.error).not.toHaveBeenCalled();
    expect(console.warn).toHaveBeenCalledWith("[test] reasoning_metadata_unavailable");
    expect(JSON.stringify(vi.mocked(console.warn).mock.calls)).not.toContain("Private catalog detail");
  });
});

describe("forcedToolCall response failures", () => {
  it("recognizes a deadline during body reading and never retries it", async () => {
    const deadline = new AbortController();
    vi.spyOn(AbortSignal, "timeout").mockReturnValue(deadline.signal);
    let reading!: () => void;
    const started = new Promise<void>(resolve => { reading = resolve; });
    const fetch = vi.spyOn(globalThis, "fetch").mockImplementation(async (_url, init) => ({
      ok: true,
      json: () => new Promise((_resolve, reject) => {
        init!.signal!.addEventListener("abort", () => reject(init!.signal!.reason), { once: true });
        reading();
      }),
    }) as unknown as Response);
    const pending = forcedToolCall("model:nitro", "system", "user", "pick", {}, { record: TEST_RECORD, timeoutMs: 20_000 });
    await started;
    deadline.abort(new DOMException("Private provider detail", "TimeoutError"));
    expect(await pending).toBeNull();
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(console.error).toHaveBeenCalledWith("[feedback-llm] LLM call failed: request_timeout");
    expect(JSON.stringify(vi.mocked(console.error).mock.calls)).not.toContain("Private provider detail");
  });

  // A truncated output is not asked again; a missing call gets one reminder.
  it.each([
    ["length", "output_truncated", 1],
    ["stop", "expected_tool_missing", 2],
  ])("reports missing output with finish reason %s and still records usage", async (finishReason, code, calls) => {
    vi.spyOn(globalThis, "fetch").mockImplementation(async () => ({
      ok: true, json: async () => ({ choices: [{ finish_reason: finishReason, message: {} }] }),
    }) as unknown as Response);
    const usage = vi.mocked(recordAiUsage).mockClear();
    expect(await forcedToolCall("model", "system", "user", "pick", {}, {
      record: { feature: "smart_fill", billTo: { userId: "user-id" } },
    })).toBeNull();
    expect(fetch).toHaveBeenCalledTimes(calls);
    expect(usage).toHaveBeenCalledTimes(calls);
    expect(console.error).toHaveBeenCalledWith(`[feedback-llm] LLM call failed: ${code}`);
  });

  it("replays with `auto` when the routed endpoint refuses a forced tool choice (MIN-1098)", async () => {
    // OpenRouter's wrapper around Meta's refusal for `meta/muse-ember-1.1:free`.
    const refused = JSON.stringify({
      error: {
        message: "Provider returned error",
        code: 400,
        metadata: {
          raw: JSON.stringify({ error: { message: "only `\"auto\"` is supported for `tool_choice`. `\"none\"`, `\"required\"`, and named function choices are not currently supported", param: "tool_choice" } }),
          provider_name: "Meta",
        },
      },
    });
    const sent: Array<Record<string, unknown>> = [];
    vi.spyOn(globalThis, "fetch").mockImplementation(async (_url, init) => {
      sent.push(JSON.parse(init!.body as string));
      return sent.length === 1
        ? new Response(refused, { status: 400 })
        : okResponse("meta/muse-ember-1.1:free");
    });
    expect(await call("meta/muse-ember-1.1:free")).toEqual({ model: "meta/muse-ember-1.1:free" });
    expect(sent).toHaveLength(2);
    expect(sent[0]!.tool_choice).toEqual({ type: "function", function: { name: "pick" } });
    expect(sent[1]!.tool_choice).toBe("auto");
  });
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("forcedToolCall routing suffix fallback", () => {
  it("does not start auxiliary generation after its owner has stopped", async () => {
    const controller = new AbortController();
    controller.abort();
    const fetch = vi.spyOn(globalThis, "fetch");
    expect(await forcedToolCall("m", "system", "user", "pick", {}, { record: TEST_RECORD,
      signal: controller.signal,
    })).toBeNull();
    expect(fetch).not.toHaveBeenCalled();
  });

  it("closes a pending auxiliary request when its owner stops", async () => {
    const controller = new AbortController();
    let started!: () => void;
    const opening = new Promise<void>(resolve => { started = resolve; });
    const fetch = vi.spyOn(globalThis, "fetch").mockImplementation(async (_url, init) => {
      started();
      return new Promise<Response>((_resolve, reject) => {
        init!.signal!.addEventListener("abort", () => reject(init!.signal!.reason), { once: true });
      });
    });
    const pending = forcedToolCall("m", "system", "user", "pick", {}, { record: TEST_RECORD, signal: controller.signal });
    await opening;
    controller.abort();
    expect(await pending).toBeNull();
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(console.error).not.toHaveBeenCalled();
  });

  it("does not use the platform key without managed AI opt-in", async () => {
    process.env.MINDDY_MANAGED_AI = "";
    const fetch = vi.spyOn(globalThis, "fetch");

    expect(await call("openai/gpt-5")).toBeNull();
    expect(fetch).not.toHaveBeenCalled();
  });

  it("calls once when the suffixed model succeeds", async () => {
    stubFetch(() => okResponse("openai/gpt-5"));
    const out = await call("openai/gpt-5:nitro");
    expect(out).toEqual({ model: "openai/gpt-5" });
    expect(modelsSent).toEqual(["openai/gpt-5:nitro"]);
  });

  it("retries the bare model when OpenRouter refuses", async () => {
    stubFetch((model) => (model.includes(":") ? refusal() : okResponse(model)));
    const out = await call("openai/gpt-5:exacto");
    expect(out).toEqual({ model: "openai/gpt-5" });
    expect(modelsSent).toEqual(["openai/gpt-5:exacto", "openai/gpt-5"]);
  });

  it("does not retry a bare model refusal", async () => {
    stubFetch(() => refusal());
    expect(await call("openai/gpt-5")).toBeNull();
    expect(modelsSent).toEqual(["openai/gpt-5"]);
  });

  it("does not retry a timeout", async () => {
    stubFetch(() => {
      throw Object.assign(new Error("The operation was aborted"), { name: "TimeoutError" });
    });
    expect(await call("openai/gpt-5:floor")).toBeNull();
    expect(modelsSent).toEqual(["openai/gpt-5:floor"]);
  });

  it("returns null when the bare model also fails", async () => {
    stubFetch(() => refusal());
    expect(await call("openai/gpt-5:nitro")).toBeNull();
    expect(modelsSent).toEqual(["openai/gpt-5:nitro", "openai/gpt-5"]);
  });
});

describe("forcedToolCall reasoning request", () => {
  it.each([
    ["optional", { reasoning: { mandatory: false, efforts: ["high"] } }, { enabled: false }],
    ["mandatory", { reasoning: { mandatory: true, efforts: ["low", "high"] } }, { effort: "low", exclude: false }],
    ["unknown", undefined, { effort: "low", exclude: false }],
  ])("asks for the cheapest reasoning when none is requested (%s, MIN-1001)", async (_kind, info, expected) => {
    modelInfoMock.mockReturnValue(info);
    const sent: unknown[] = [];
    vi.spyOn(globalThis, "fetch").mockImplementation((async (
      _url: string,
      init: { body: string },
    ) => {
      sent.push(JSON.parse(init.body).reasoning);
      return okResponse("z-ai/glm-5.3");
    }) as unknown as typeof fetch);
    expect(await call("z-ai/glm-5.3")).toEqual({ model: "z-ai/glm-5.3" });
    expect(sent).toEqual([expected]);
  });

  it("sends the requested effort to the provider", async () => {
    const fetch = vi.spyOn(globalThis, "fetch").mockImplementation((async (
      _url: string,
      init: { body: string },
    ) => {
      expect(JSON.parse(init.body).reasoning).toEqual({ effort: "low" });
      return okResponse("z-ai/glm-5.3");
    }) as unknown as typeof fetch);
    await forcedToolCall("z-ai/glm-5.3", "system", "user", "pick", { type: "object" }, { record: TEST_RECORD,
      logPrefix: "[test]",
      reasoning: "low",
    });
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("uses the same effort after suffix fallback", async () => {
    stubFetch((model) => (model.includes(":") ? refusal() : okResponse(model)));
    const bodyModels: unknown[] = [];
    vi.spyOn(globalThis, "fetch").mockImplementation((async (
      _url: string,
      init: { body: string },
    ) => {
      bodyModels.push(JSON.parse(init.body).reasoning);
      const model = JSON.parse(init.body).model as string;
      return model.includes(":") ? refusal() : okResponse(model);
    }) as unknown as typeof fetch);
    const out = await forcedToolCall("z-ai/glm-5.3:exacto", "system", "user", "pick", { type: "object" }, { record: TEST_RECORD,
      logPrefix: "[test]",
      reasoning: "low",
    });
    expect(out).toEqual({ model: "z-ai/glm-5.3" });
    expect(bodyModels).toEqual([
      { effort: "low", exclude: false },
      { effort: "low", exclude: false },
    ]);
  });
});

describe("forcedToolCall log redaction", () => {
  const sentinel = "MIN591_PRIVATE_TOOL_ARGUMENT";

  async function expectRedacted(response: () => Response | Promise<Response>) {
    vi.spyOn(globalThis, "fetch").mockImplementation(async () => response());
    expect(await call("openai/gpt-5")).toBeNull();
    expect(JSON.stringify(vi.mocked(console.error).mock.calls)).not.toContain(sentinel);
  }

  it("does not log provider error bodies", async () => {
    await expectRedacted(() => ({
      ok: false, status: 400, text: async () => sentinel,
    }) as Response);
  });

  it("does not log response JSON syntax errors", async () => {
    await expectRedacted(() => ({
      ok: true, json: async () => { throw new SyntaxError(`Unexpected token ${sentinel}`); },
    }) as unknown as Response);
  });

  it("does not log tool argument syntax errors", async () => {
    await expectRedacted(() => ({
      ok: true,
      json: async () => ({ choices: [{ message: { tool_calls: [
        { function: { name: "pick", arguments: `{${sentinel}` } },
      ] } }] }),
    }) as unknown as Response);
  });

  it("does not log transport exception messages", async () => {
    await expectRedacted(() => { throw new Error(sentinel); });
  });

  it("does not log usage ledger exception messages", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(okResponse("openai/gpt-5"));
    vi.mocked(recordAiUsage).mockRejectedValueOnce(new Error(sentinel));
    expect(await forcedToolCall("openai/gpt-5", "system", "user", "pick",
      { type: "object" }, { logPrefix: "[test]", record: {
        feature: "feedback_classify", billTo: { userId: "user-id" },
      } })).toBeNull();
    expect(JSON.stringify(vi.mocked(console.error).mock.calls)).not.toContain(sentinel);
  });
});

describe("forcedToolCall where the provider refuses a forced choice (MIN-979)", () => {
  const textOnly = () => ({
    ok: true,
    json: async () => ({ choices: [{ finish_reason: "stop", message: { content: "Sure." } }] }),
  }) as unknown as Response;

  beforeEach(() => {
    vi.spyOn(aiRuntime, "resolveAiRuntime").mockResolvedValue({
      apiKey: "go-key", mode: "byok", provider: "opencode-go",
      baseUrl: "https://opencode.ai/inference/go/openai/v1", model: "glm-5.3-flash",
      requestProfile: getAgentProvider("opencode-go")!.requestProfile,
    });
  });

  it("asks for the tool, then retries once with a reminder when the call is missing", async () => {
    const sent: Array<{ body: Record<string, unknown>; headers: Record<string, string> }> = [];
    vi.spyOn(globalThis, "fetch").mockImplementation(async (_url, init) => {
      sent.push({ body: JSON.parse(init!.body as string), headers: init!.headers as Record<string, string> });
      return sent.length === 1 ? textOnly() : okResponse("glm-5.3-flash");
    });
    const result = await forcedToolCall("platform-model", "Classify.", "user", "pick", {}, {
      modelKey: "smart_fill_model", record: { feature: "smart_fill", billTo: { userId: "user-id" } },
    });
    expect(result).toEqual({ model: "glm-5.3-flash" });
    expect(sent).toHaveLength(2);
    expect(sent[0]!.body.tool_choice).toBe("auto");
    const firstMessages = sent[0]!.body.messages as Array<{ role: string; content: string }>;
    expect(firstMessages[0]!.content).toContain("`pick`");
    expect((sent[1]!.body.messages as unknown[]).length).toBe(firstMessages.length + 1);
    expect(sent[0]!.headers["x-opencode-session"]).toBeTruthy();
    expect(sent[1]!.headers["x-opencode-session"]).toBeTruthy();
  });

  it("gives up after the single retry", async () => {
    const fetch = vi.spyOn(globalThis, "fetch").mockImplementation(async () => textOnly());
    const result = await forcedToolCall("platform-model", "Classify.", "user", "pick", {}, {
      modelKey: "smart_fill_model", record: { feature: "smart_fill", billTo: { userId: "user-id" } },
    });
    expect(result).toBeNull();
    expect(fetch).toHaveBeenCalledTimes(2);
  });
});
