import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const config = new Map<string, string>();
const getUserByok = vi.fn();
const safeFetchResponse = vi.fn();

vi.mock("@/lib/server/app-config", () => ({
  getAppConfigValues: vi.fn(async (keys: string[]) =>
    Object.fromEntries(keys.map((key) => [key, config.get(key) ?? null])),
  ),
}));

vi.mock("@/lib/server/agent/model", () => ({
  getUserByok,
  resolveProviderDefaultModel: vi.fn(async () => null),
}));
vi.mock("@/lib/server/safe-fetch", () => ({ safeFetchResponse }));
// The account's language model on a provider: its Numo default (MIN-954).
// Keyed `provider` (every tier) or `provider:tier`.
const numoDefaults = new Map<string, string>();
vi.mock("@/lib/server/assistant/model-preferences", () => ({
  getNumoDefaultModel: vi.fn(async (_userId: string, provider: string, tier: string) =>
    numoDefaults.get(`${provider}:${tier}`) ?? numoDefaults.get(provider) ?? null),
}));

const resolveUserAiKey = vi.fn(async (userId: string) => `account-key-${userId}`);
const resolvePublicAiKey = vi.fn(async () => "public-key");
const discardManagedAiKey = vi.fn(async () => {});
vi.mock("@/lib/server/managed-ai-key", () => ({
  resolveUserAiKey,
  resolvePublicAiKey,
  discardManagedAiKey,
}));

const {
  fetchAiChat,
  handleManagedKeyRejection,
  resolveAiRuntime,
  resolveUnbilledAiRuntime,
} = await import("@/lib/server/ai-runtime");
const { resetClaudeCapabilities } = await import("@/lib/anthropic-model-capabilities");

describe("resolveAiRuntime", () => {
  beforeEach(() => {
    config.clear();
    numoDefaults.clear();
    getUserByok.mockReset();
    process.env.MINDDY_EDITION = "cloud";
    process.env.OPENROUTER_API_KEY = "platform-key";
    process.env.MINDDY_MANAGED_AI = "1";
    // An unclassified Numo turn runs the standard tier.
    config.set("llm_model_standard", "platform/chat");
    safeFetchResponse.mockReset();
  });

  it("runs the tier the router chose and carries its routing (MIN-1097)", async () => {
    getUserByok.mockResolvedValue(null);
    config.set("llm_model_complex", "platform/large");
    config.set("llm_model_light", "platform/small");
    await expect(
      resolveAiRuntime({ userId: "u1", modelKey: "assistant_model", routing: { tier: "complex", routedBy: "model" } }),
    ).resolves.toMatchObject({ model: "platform/large", routing: { tier: "complex", routedBy: "model" } });
    // A call type with a fixed tier records it as decided by the task.
    await expect(resolveAiRuntime({ userId: "u1", modelKey: "smart_fill_model" })).resolves.toMatchObject({
      model: "platform/small",
      routing: { tier: "light", routedBy: "task" },
    });
    // Embeddings are not routed.
    expect((await resolveAiRuntime({ userId: "u1", modelKey: "issue_embedding_model" })).routing).toBeUndefined();
  });

  it("falls back entirely to Minddy when the surface is unchecked", async () => {
    getUserByok.mockResolvedValue(null);
    await expect(
      resolveAiRuntime({ userId: "u1", modelKey: "assistant_model" }),
    ).resolves.toMatchObject({
      mode: "platform",
      provider: "openrouter",
      apiKey: "platform-key",
      model: "platform/chat",
    });
    expect(getUserByok).toHaveBeenCalledWith("u1", "assistant", "text", "assistant_model");
  });

  it("uses the managed allowance for documentation even with an active personal provider", async () => {
    getUserByok.mockResolvedValue({ provider: "anthropic", apiKey: "user-key", featureModels: { assistant_model: "personal-model" } });
    await expect(resolveAiRuntime({ userId: "u1", modelKey: "assistant_model", managedOnly: true }))
      .resolves.toMatchObject({ mode: "platform", apiKey: "platform-key", model: "platform/chat" });
    expect(getUserByok).not.toHaveBeenCalled();
  });

  it("never uses the platform key without managed-service opt-in", async () => {
    process.env.MINDDY_MANAGED_AI = "";
    getUserByok.mockResolvedValue(null);

    await expect(
      resolveAiRuntime({ userId: "u1", modelKey: "assistant_model" }),
    ).rejects.toMatchObject({ name: "ManagedAiUnavailableError" });
  });

  it("makes OpenRouter BYOK inherit the platform model for the same call", async () => {
    getUserByok.mockResolvedValue({
      provider: "openrouter",
      apiKey: "user-key",
      baseUrl: "https://openrouter.ai/api/v1",
      featureModels: {},
    });
    await expect(
      resolveAiRuntime({ userId: "u1", modelKey: "assistant_model" }),
    ).resolves.toMatchObject({
      mode: "byok",
      apiKey: "user-key",
      model: "platform/chat",
    });
  });

  it("runs every text call on the account's language model for its provider (MIN-954)", async () => {
    numoDefaults.set("anthropic", "claude-custom");
    getUserByok.mockResolvedValue({
      provider: "anthropic",
      apiKey: "anthropic-key",
      baseUrl: "https://api.anthropic.com/v1",
      // A per-task model saved before MIN-954 is no longer read.
      featureModels: { smart_fill_model: "claude-legacy" },
    });
    for (const modelKey of ["assistant_model", "smart_fill_model", "conversation_title_model"] as const) {
      await expect(resolveAiRuntime({ userId: "u1", modelKey })).resolves.toMatchObject({
        mode: "byok",
        provider: "anthropic",
        model: "claude-custom",
      });
    }
  });

  it("lets Numo follow application defaults instead of legacy per-key model choices", async () => {
    getUserByok.mockResolvedValue({ provider: "openrouter", apiKey: "user-key",
      baseUrl: "https://openrouter.ai/api/v1", featureModels: { assistant_model: "legacy-choice" } });
    expect(await resolveAiRuntime({ userId: "u1", modelKey: "assistant_model", applicationModelDefault: true }))
      .toMatchObject({ model: "platform/chat", mode: "byok" });
    expect(await resolveAiRuntime({ userId: "u1", modelKey: "assistant_model", applicationModelDefault: true, modelOverride: "conversation-choice" }))
      .toMatchObject({ model: "conversation-choice", mode: "byok" });
  });
  it("uses an explicit conversation model on a generic BYOK endpoint", async () => {
    getUserByok.mockResolvedValue({
      provider: "generic",
      apiKey: "generic-key",
      baseUrl: "https://models.example.test/v1",
      featureModels: {},
    });
    await expect(
      resolveAiRuntime({
        userId: "u1",
        modelKey: "assistant_model",
        modelOverride: "custom-chat-model",
      }),
    ).resolves.toMatchObject({
      mode: "byok",
      provider: "generic",
      apiKey: "generic-key",
      model: "custom-chat-model",
    });
  });

  it("runs each tier on the account's model for that tier (MIN-1097)", async () => {
    numoDefaults.set("anthropic:light", "claude-light");
    numoDefaults.set("anthropic:complex", "claude-complex");
    getUserByok.mockResolvedValue({
      provider: "anthropic", apiKey: "anthropic-key", baseUrl: "https://api.anthropic.com/v1", featureModels: {},
    });
    await expect(resolveAiRuntime({ userId: "u1", modelKey: "conversation_title_model" }))
      .resolves.toMatchObject({ model: "claude-light", routing: { tier: "light", routedBy: "task" } });
    await expect(resolveAiRuntime({ userId: "u1", modelKey: "brief_model" }))
      .resolves.toMatchObject({ model: "claude-complex", routing: { tier: "complex" } });
    await expect(resolveAiRuntime({
      userId: "u1", modelKey: "assistant_model", routing: { tier: "light", routedBy: "model" },
    })).resolves.toMatchObject({ model: "claude-light" });
  });

  it("runs a personal key's tier default, then its former single default (MIN-1097)", async () => {
    config.set("byok_default_openai_llm_model_complex", "gpt-complex");
    config.set("byok_default_openai_assistant_model", "gpt-former");
    getUserByok.mockResolvedValue({
      provider: "openai", apiKey: "openai-key", baseUrl: "https://api.openai.com/v1", featureModels: {},
    });
    await expect(resolveAiRuntime({ userId: "u1", modelKey: "brief_model" }))
      .resolves.toMatchObject({ mode: "byok", model: "gpt-complex" });
    await expect(resolveAiRuntime({ userId: "u1", modelKey: "smart_fill_model" }))
      .resolves.toMatchObject({ mode: "byok", model: "gpt-former" });
  });

  it("uses the provider × feature default configured by the admin", async () => {
    config.set("byok_default_openai_transcription_model", "whisper-admin");
    getUserByok.mockResolvedValue({
      provider: "openai",
      apiKey: "openai-key",
      baseUrl: "https://api.openai.com/v1",
      featureModels: {},
    });
    await expect(
      resolveAiRuntime({ userId: "u1", modelKey: "transcription_model" }),
    ).resolves.toMatchObject({ mode: "byok", model: "whisper-admin" });
  });

  it("routes model families through independently assigned providers", async () => {
    config.set("byok_default_openai_transcription_model", "whisper-admin");
    getUserByok.mockImplementation(
      async (_userId: string, _surface: string, capability: string) =>
        capability === "transcription"
          ? {
              provider: "openai",
              apiKey: "openai-key",
              baseUrl: "https://api.openai.com/v1",
              featureModels: {},
            }
          : {
              provider: "anthropic",
              apiKey: "anthropic-key",
              baseUrl: "https://api.anthropic.com/v1",
              featureModels: {},
            },
    );
    numoDefaults.set("anthropic", "claude-custom");

    await expect(
      resolveAiRuntime({ userId: "u1", modelKey: "assistant_model" }),
    ).resolves.toMatchObject({ provider: "anthropic", model: "claude-custom" });
    await expect(
      resolveAiRuntime({ userId: "u1", modelKey: "transcription_model" }),
    ).resolves.toMatchObject({ provider: "openai", model: "whisper-admin" });
  });

  it("keeps embeddings on the platform when BYOK has no embedding endpoint (MIN-544)", async () => {
    getUserByok.mockResolvedValue({
      provider: "opencode-go",
      apiKey: "opencode-key",
      baseUrl: "https://opencode.ai/inference/go/openai/v1",
      featureModels: {},
    });
    // The gateway lists only chat models: sending the chat default as an
    // embedding id would be a guaranteed 400, so the feature stays on minddy.
    await expect(
      resolveAiRuntime({ userId: "u1", modelKey: "feedback_embedding_model" }),
    ).resolves.toMatchObject({ mode: "platform", provider: "openrouter" });
  });

  it("ignores an explicit model override for an unsupported provider capability", async () => {
    getUserByok.mockResolvedValue({
      provider: "anthropic",
      apiKey: "anthropic-key",
      baseUrl: "https://api.anthropic.com/v1",
      featureModels: { transcription_model: "made-up-transcriber" },
    });
    config.set("transcription_model", "openai/whisper-large-v3");

    await expect(
      resolveAiRuntime({ userId: "u1", modelKey: "transcription_model" }),
    ).resolves.toMatchObject({
      mode: "platform",
      provider: "openrouter",
      model: "openai/whisper-large-v3",
    });
  });
});

describe("fetchAiChat", () => {
  const runtime = {
    apiKey: "user-key",
    mode: "byok" as const,
    provider: "google" as const,
    baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai",
    model: "gemini-test",
    requestProfile: {
      streamUsage: true,
      outputTokenField: "max_completion_tokens" as const,
      reasoningField: "reasoning_effort" as const,
    },
  };

  beforeEach(() => safeFetchResponse.mockReset());

  it("retries the other token-limit alias after an explicit rejection", async () => {
    const fetchMock = safeFetchResponse
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            error: { message: "Unsupported parameter: max_completion_tokens" },
          }),
          { status: 400 },
        ),
      )
      .mockResolvedValueOnce(new Response("ok", { status: 200 }));

    const { response } = await fetchAiChat(
      runtime,
      runtime.model,
      (model) => ({ model, messages: [], maxOutputTokens: 321 }),
      "test",
      "[test]",
    );

    expect(response.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(
      JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body)),
    ).toMatchObject({
      max_completion_tokens: 321,
    });
    expect(
      JSON.parse(String(fetchMock.mock.calls[1]?.[1]?.body)),
    ).toMatchObject({
      max_tokens: 321,
    });
    expect(
      JSON.parse(String(fetchMock.mock.calls[1]?.[1]?.body)),
    ).not.toHaveProperty("max_completion_tokens");
  });

  it("does not retry a 400 unrelated to the cap", async () => {
    const fetchMock = safeFetchResponse.mockResolvedValueOnce(
      new Response("invalid tool schema", { status: 400 }),
    );

    const { response } = await fetchAiChat(
      runtime,
      runtime.model,
      (model) => ({ model, messages: [], maxOutputTokens: 321 }),
      "test",
      "[test]",
    );

    expect(response.status).toBe(400);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("retries with reasoning none after an explicit function-tools rejection", async () => {
    const openAiRuntime = {
      ...runtime,
      provider: "openai" as const,
      baseUrl: "https://api.openai.com/v1",
      model: "gpt-5.7",
    };
    const fetchMock = safeFetchResponse
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            error: {
              message:
                "Function tools with reasoning_effort are not supported for gpt-5.7",
            },
          }),
          { status: 400 },
        ),
      )
      .mockResolvedValueOnce(new Response("ok", { status: 200 }));

    const { response } = await fetchAiChat(
      openAiRuntime,
      openAiRuntime.model,
      (model) => ({
        model,
        messages: [],
        tools: [{ type: "function", function: { name: "search" } }],
        reasoning: { effort: "medium" },
      }),
      "test",
      "[test]",
    );

    expect(response.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(
      JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body)),
    ).toMatchObject({
      reasoning_effort: "medium",
    });
    expect(
      JSON.parse(String(fetchMock.mock.calls[1]?.[1]?.body)),
    ).toMatchObject({
      reasoning_effort: "none",
    });
  });
});

describe("per-account managed keys (MIN-761)", () => {
  beforeEach(() => {
    config.clear();
    config.set("llm_model_standard", "platform/chat");
    getUserByok.mockReset().mockResolvedValue(null);
    safeFetchResponse.mockReset();
    discardManagedAiKey.mockClear();
    process.env.MINDDY_EDITION = "cloud";
    process.env.MINDDY_MANAGED_AI = "1";
    process.env.OPENROUTER_API_KEY = "platform-key";
    process.env.OPENROUTER_MANAGEMENT_KEY = "management-key";
  });

  afterEach(() => {
    delete process.env.OPENROUTER_MANAGEMENT_KEY;
  });

  it("pays a billed call with the account's own key, never the shared one", async () => {
    await expect(resolveAiRuntime({ userId: "u1", modelKey: "assistant_model" }))
      .resolves.toMatchObject({ mode: "platform", apiKey: "account-key-u1", managedKeyOwner: "u1" });
    expect(resolveUserAiKey).toHaveBeenCalledWith("u1");
  });

  it("pays a call that bills no account with the public key", async () => {
    await expect(resolveUnbilledAiRuntime("assistant_model"))
      .resolves.toMatchObject({ apiKey: "public-key", managedKeyOwner: "public" });
  });

  it("keeps the shared key on a deployment without per-account keys", async () => {
    delete process.env.OPENROUTER_MANAGEMENT_KEY;
    await expect(resolveAiRuntime({ userId: "u1", modelKey: "assistant_model" }))
      .resolves.toMatchObject({ apiKey: "platform-key" });
    expect((await resolveAiRuntime({ userId: "u1", modelKey: "assistant_model" })).managedKeyOwner)
      .toBeUndefined();
  });

  it("shows the budget error when OpenRouter refuses an account key at its cap", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const runtime = await resolveAiRuntime({ userId: "u1", modelKey: "assistant_model" });
    safeFetchResponse.mockResolvedValue(new Response("Key limit exceeded", { status: 402 }));

    await expect(fetchAiChat(runtime, runtime.model, (model) => ({ model, messages: [] }), "t", "[t]"))
      .rejects.toMatchObject({ name: "PlanLimitError", code: "usage_budget_exceeded" });
  });

  it("discards a key OpenRouter no longer accepts", async () => {
    await handleManagedKeyRejection({ apiKey: "account-key-u1", managedKeyOwner: "u1" }, 401);
    expect(discardManagedAiKey).toHaveBeenCalledWith("u1", "account-key-u1");
  });

  it("ignores refusals of keys Minddy does not manage", async () => {
    await expect(handleManagedKeyRejection({ apiKey: "byok" }, 402)).resolves.toBeUndefined();
    await handleManagedKeyRejection({ apiKey: "byok" }, 401);
    expect(discardManagedAiKey).not.toHaveBeenCalled();
  });

  it("does not turn an unrelated 403 into a budget error", async () => {
    await expect(
      handleManagedKeyRejection({ apiKey: "k", managedKeyOwner: "u1" }, 403, "model not allowed"),
    ).resolves.toBeUndefined();
  });
});

describe("a model OpenRouter no longer serves (MIN-1193)", () => {
  const WITHDRAWN = "meta/muse-ember-1.1:free";
  const LIGHT_DEFAULT = "deepseek/deepseek-v4-flash";
  const gone = () => new Response(JSON.stringify({
    error: {
      message: "This model is unavailable for free. The paid version is available now - use this slug instead: meta/muse-ember-1.1",
      code: 404,
    },
  }), { status: 404 });
  const ok = () => new Response(JSON.stringify({ choices: [] }), { status: 200 });
  const sentModels = () => safeFetchResponse.mock.calls.map((call) => JSON.parse(String(call[1]?.body)).model);
  const chat = (runtime: Awaited<ReturnType<typeof resolveAiRuntime>>, model = runtime.model) =>
    fetchAiChat(runtime, model, (m) => ({ model: m, messages: [] }), "t", "[t]");

  beforeEach(() => {
    config.clear();
    config.set("llm_model_light", WITHDRAWN);
    getUserByok.mockReset().mockResolvedValue(null);
    safeFetchResponse.mockReset();
    process.env.MINDDY_EDITION = "cloud";
    process.env.MINDDY_MANAGED_AI = "1";
    process.env.OPENROUTER_API_KEY = "platform-key";
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("gives a shared OpenRouter runtime its role's built-in model", async () => {
    await expect(resolveAiRuntime({ userId: "u1", modelKey: "smart_fill_model" }))
      .resolves.toMatchObject({ model: WITHDRAWN, fallbackModel: LIGHT_DEFAULT });
    await expect(resolveUnbilledAiRuntime("smart_fill_model"))
      .resolves.toMatchObject({ model: WITHDRAWN, fallbackModel: LIGHT_DEFAULT });
  });

  it("gives none to a role already on its default, a conversation's model or an account's key", async () => {
    config.set("llm_model_light", LIGHT_DEFAULT);
    expect((await resolveAiRuntime({ userId: "u1", modelKey: "smart_fill_model" })).fallbackModel).toBeUndefined();
    config.set("llm_model_light", WITHDRAWN);
    expect((await resolveAiRuntime({ userId: "u1", modelKey: "assistant_model", modelOverride: "vendor/picked" }))
      .fallbackModel).toBeUndefined();
    getUserByok.mockResolvedValue({
      provider: "openrouter",
      apiKey: "user-key",
      baseUrl: "https://openrouter.ai/api/v1",
      featureModels: {},
    });
    expect((await resolveAiRuntime({ userId: "u1", modelKey: "smart_fill_model" })).fallbackModel).toBeUndefined();
  });

  it("runs the built-in model when OpenRouter no longer serves the configured one", async () => {
    const runtime = await resolveAiRuntime({ userId: "u1", modelKey: "smart_fill_model" });
    safeFetchResponse.mockResolvedValueOnce(gone()).mockResolvedValueOnce(ok());

    const call = await chat(runtime);

    expect(call.response.status).toBe(200);
    // Loops keep the model that worked for their next rounds.
    expect(call.model).toBe(LIGHT_DEFAULT);
    expect(sentModels()).toEqual([WITHDRAWN, LIGHT_DEFAULT]);
  });

  it("replays nothing but a 404 on the configured model, and only once", async () => {
    const runtime = await resolveAiRuntime({ userId: "u1", modelKey: "smart_fill_model" });

    // A refusal of the key does not depend on the model.
    safeFetchResponse.mockResolvedValueOnce(new Response("Insufficient credits", { status: 402 }));
    expect((await chat(runtime)).response.status).toBe(402);
    expect(sentModels()).toEqual([WITHDRAWN]);

    // A model a caller chose for one request is not the configured one.
    safeFetchResponse.mockReset().mockResolvedValueOnce(gone());
    expect((await chat(runtime, "vendor/other")).response.status).toBe(404);
    expect(sentModels()).toEqual(["vendor/other"]);

    // The built-in model failing too ends the call.
    safeFetchResponse.mockReset().mockResolvedValue(gone());
    expect((await chat(runtime)).response.status).toBe(404);
    expect(sentModels()).toEqual([WITHDRAWN, LIGHT_DEFAULT]);
  });
});

describe("a rate-limited call (MIN-1385)", () => {
  const CONFIGURED = "mistralai/mistral-5-flash";
  const BUILT_IN = "deepseek/deepseek-v4-flash";
  const limited = (headers?: Record<string, string>) => new Response(JSON.stringify({
    error: { message: "Provider returned error", code: 429 },
  }), { status: 429, headers });
  const ok = () => new Response(JSON.stringify({ choices: [] }), { status: 200 });
  const shared = {
    apiKey: "platform-key", mode: "platform" as const, provider: "openrouter" as const,
    baseUrl: "https://openrouter.ai/api/v1", model: CONFIGURED,
    requestProfile: { outputTokenField: "max_tokens" as const },
  };
  const sentModels = () => safeFetchResponse.mock.calls.map((call) => JSON.parse(String(call[1]?.body)).model);
  const chat = (runtime: Parameters<typeof fetchAiChat>[0], signal?: AbortSignal) =>
    fetchAiChat(runtime, CONFIGURED, (model) => ({ model, messages: [] }), "t", "[t]", { signal });
  let errors: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    vi.useFakeTimers();
    safeFetchResponse.mockReset();
    vi.spyOn(console, "warn").mockImplementation(() => {});
    errors = vi.spyOn(console, "error").mockImplementation(() => {});
    errors.mockClear();
  });
  afterEach(() => { vi.useRealTimers(); });

  it("waits, then tries the same model again without reporting a failure", async () => {
    safeFetchResponse.mockResolvedValueOnce(limited()).mockResolvedValueOnce(ok());
    const call = chat(shared);
    await vi.advanceTimersByTimeAsync(1_000);
    expect(sentModels()).toEqual([CONFIGURED]);
    await vi.advanceTimersByTimeAsync(1_000);
    expect((await call).response.status).toBe(200);
    expect(sentModels()).toEqual([CONFIGURED, CONFIGURED]);
    expect(errors).not.toHaveBeenCalled();
  });

  it("runs the role's built-in model when the limit outlasts the waits", async () => {
    safeFetchResponse.mockImplementation(async (_url, init) =>
      JSON.parse(String(init?.body)).model === CONFIGURED ? limited() : ok());
    const call = chat({ ...shared, fallbackModel: BUILT_IN });
    await vi.runAllTimersAsync();
    expect(await call).toMatchObject({ model: BUILT_IN, response: { status: 200 } });
    expect(sentModels()).toEqual([CONFIGURED, CONFIGURED, CONFIGURED, BUILT_IN]);
    expect(errors).not.toHaveBeenCalled();
  });

  it("returns and reports the refusal once when no other model is allowed", async () => {
    safeFetchResponse.mockImplementation(async () => limited());
    const call = chat(shared);
    await vi.runAllTimersAsync();
    expect((await call).response.status).toBe(429);
    expect(sentModels()).toHaveLength(3);
    expect(errors).toHaveBeenCalledTimes(1);
  });

  it("follows Retry-After, and does not wait for a delay no caller can afford", async () => {
    safeFetchResponse.mockResolvedValueOnce(limited({ "retry-after": "6" })).mockResolvedValueOnce(ok());
    const call = chat(shared);
    await vi.advanceTimersByTimeAsync(5_900);
    expect(sentModels()).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(200);
    expect((await call).response.status).toBe(200);

    safeFetchResponse.mockReset().mockImplementation(async () => limited({ "retry-after": "3600" }));
    expect((await chat(shared)).response.status).toBe(429);
    expect(sentModels()).toHaveLength(1);
  });

  it("does not try again an account that is out of credit", async () => {
    safeFetchResponse.mockImplementation(async () =>
      new Response(JSON.stringify({ error: { code: "insufficient_quota" } }), { status: 429 }));
    expect((await chat(shared)).response.status).toBe(429);
    expect(sentModels()).toHaveLength(1);
  });

  it("stops waiting when the caller gives up, and says why", async () => {
    safeFetchResponse.mockImplementation(async () => limited());
    const caller = new AbortController();
    const call = chat(shared, caller.signal);
    const rejected = expect(call).rejects.toMatchObject({ name: "AbortError" });
    await vi.advanceTimersByTimeAsync(500);
    caller.abort();
    await rejected;
    expect(sentModels()).toHaveLength(1);
    expect(errors).toHaveBeenCalledTimes(1);
  });
});

describe("fetchAiChat native transports (MIN-979)", () => {
  beforeEach(() => safeFetchResponse.mockReset());

  it("sends GPT-6 Astra to the Responses API and reads the reply as a chat completion", async () => {
    safeFetchResponse.mockResolvedValueOnce(Response.json({
      id: "resp_1", model: "gpt-6-astra", status: "completed",
      output: [{ type: "function_call", id: "fc_1", call_id: "call_1", name: "fill", arguments: "{}" }],
      usage: { input_tokens: 3, output_tokens: 2 },
    }));
    const runtime = {
      apiKey: "sk", mode: "byok" as const, provider: "openai" as const,
      baseUrl: "https://api.openai.com/v1", model: "gpt-6-astra",
      requestProfile: { outputTokenField: "max_completion_tokens" as const },
    };
    const { response } = await fetchAiChat(runtime, "gpt-6-astra", (model) => ({
      model, messages: [{ role: "user", content: "Hi" }],
      tools: [{ type: "function", function: { name: "fill" } }],
      toolChoice: { type: "function", function: { name: "fill" } },
      reasoning: { effort: "high" },
    }), "t", "[t]");
    const [url, init] = safeFetchResponse.mock.calls[0]!;
    expect(url).toBe("https://api.openai.com/v1/responses");
    expect(JSON.parse(String(init.body))).toMatchObject({
      store: false, reasoning: { effort: "high" }, tool_choice: { type: "function", name: "fill" },
    });
    const body = await response.json() as { choices: Array<{ finish_reason: string; message: { tool_calls: unknown[] } }> };
    expect(body.choices[0]!.finish_reason).toBe("tool_calls");
    expect(body.choices[0]!.message.tool_calls).toHaveLength(1);
  });

  it("reads a Claude model's published capabilities once before its first request", async () => {
    resetClaudeCapabilities();
    const model = "claude-zephyr-1";
    safeFetchResponse
      .mockResolvedValueOnce(Response.json({
        id: model,
        capabilities: {
          effort: { supported: true, low: { supported: true }, medium: { supported: true }, high: { supported: true }, max: { supported: false }, xhigh: null },
          thinking: { supported: true, types: {
            adaptive: { supported: true }, enabled: { supported: false },
            disabled: { supported: false }, between_tools: { supported: false },
          } },
        },
      }))
      .mockImplementation(async () => Response.json({ id: "m", model, content: [], stop_reason: "end_turn", usage: {} }));
    const runtime = {
      apiKey: "ak", mode: "byok" as const, provider: "anthropic" as const,
      baseUrl: "https://api.anthropic.com/v1", model,
      requestProfile: { outputTokenField: "max_tokens" as const },
    };
    const request = (m: string) => ({ model: m, messages: [], reasoning: { effort: "max" as const } });
    await fetchAiChat(runtime, model, request, "t", "[t]");
    await fetchAiChat(runtime, model, request, "t", "[t]");
    const urls = safeFetchResponse.mock.calls.map(([url]) => url);
    expect(urls).toEqual([
      `https://api.anthropic.com/v1/models/${model}`,
      "https://api.anthropic.com/v1/messages",
      "https://api.anthropic.com/v1/messages",
    ]);
    // A family the name rules do not know now thinks adaptively, at the
    // highest effort it published.
    expect(JSON.parse(String(safeFetchResponse.mock.calls[1]![1].body))).toMatchObject({
      thinking: { type: "adaptive" }, output_config: { effort: "high" },
    });
  });
});
