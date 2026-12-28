import "server-only";

import { defaultTierOfCallKey, isLlmCallKey, type AiRouting } from "@/lib/ai-router";

import {
  recordAiUsage,
  newRunId,
  parseOpenRouterUsage,
  type AiFeature,
  type AiUsageBillTo,
  type OpenRouterUsage,
} from "@/lib/server/ai-usage";
import { downgradesForcedToolChoice } from "@/lib/ai-chat";
import type { ReasoningLevel } from "@/lib/agent-reasoning";
import type { AiProviderChoice, AiSurface, ByokModelKey } from "@/lib/ai-surfaces";
import {
  fetchAiChat,
  resolveAiRuntime,
  platformRuntime,
  resolvePlatformApiKey,
  type ResolvedAiRuntime,
} from "@/lib/server/ai-runtime";
import { getServiceClient } from "@/lib/supabase-service";
import { getCachedOpenRouterModelInfo, loadOpenRouterIndex } from "@/lib/server/agent/openrouter-index";
import { aiDeclinedInBackground } from "@/lib/server/ai-consent";
import { parseToolCallArguments } from "@/lib/tool-call-arguments";

/**
 * OpenRouter call to forced structured output (tools + tool_choice) — the
 * contract shared by the feedback AI passes (merge: analyze.ts, classification:
 * classify.ts) and modeled on smart-assign. Parse the unique tool call; returns
 * `null` at the slightest failure (absent key, non-ok HTTP, timeout, invalid JSON) so that
 * the calling pass can retry without ever blocking the board.
 *
 * Cost tracking: passing `record` records the usage (a call = a run
 * of a single call) in `ai_usage`. Best-effort, never affect return.
 */

/**
 * A refusal from OpenRouter, distinguished from other failures (timeout, crooked JSON)
 * because it is the ONLY one that we replay: a model carrying a shortcut of
 * routing (`:nitro`, `:floor`, `:exacto`, MIN-263) for which no provider
 * satisfies the requested order is refused at the time of the request, before the
 * first token. Replaying a timeout would only double the wait for
 * someone who is already waiting in front of their screen.
 */
/** Cost tracking context for a forced call (feature + imputation). */
export interface ForcedToolCallRecord {
  feature: AiFeature;
  /** Stable ledger run id when this call belongs to a larger reserved action. */
  runId?: string;
  /** Stable call position when the run contains other generations. */
  seq?: number;
  /** Who pays — said by the caller, never deducted from the project (MIN-131). */
  billTo: AiUsageBillTo;
  projectId?: string | null;
  /** Numo conversation to which to attach the expense, when there is one. */
  conversationId?: string | null;
  numoTurnId?: string | null;
  routineId?: string | null;
}

/**
 * Longest wait for a COLD catalog before generation starts (MIN-687). The
 * catalog is cached per function instance, and Smart Fill mostly runs on
 * fresh instances: without metadata the request kept low-effort reasoning,
 * which took 4–19 s instead of ~2 s and hit the 20-second deadline. The
 * fetch usually completes well within this bound; a slower one still leaves
 * the generation most of its budget.
 */
export const COLD_CATALOG_WAIT_MS = 1_500;

/**
 * Use available metadata immediately, including stale entries; a refresh
 * never delays generation. Only an empty cache waits, bounded by
 * `COLD_CATALOG_WAIT_MS` and the request signal.
 */
async function canDisableReasoning(
  model: string,
  signal: AbortSignal,
): Promise<boolean | null> {
  let info = getCachedOpenRouterModelInfo(model);
  const refresh = loadOpenRouterIndex().catch(() => {});
  if (!info) {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let onAbort: (() => void) | undefined;
    await Promise.race([
      refresh,
      new Promise<void>((resolve) => {
        timer = setTimeout(resolve, COLD_CATALOG_WAIT_MS);
        onAbort = resolve;
        signal.addEventListener("abort", onAbort, { once: true });
      }),
    ]);
    clearTimeout(timer);
    if (onAbort) signal.removeEventListener("abort", onAbort);
    info = getCachedOpenRouterModelInfo(model);
  }
  // `null`: no metadata at all, so the caller keeps its requested effort.
  return info ? info.reasoning?.mandatory === false : null;
}

export async function forcedToolCall(
  model: string,
  systemPrompt: string,
  userMessage: string,
  toolName: string,
  parameters: Record<string, unknown>,
  options: {
    xTitle?: string;
    logPrefix?: string;
    /**
     * Who pays, and under which feature: required (MIN-1001), so no paid
     * call leaves the ledger. A call without it ran on the shared anonymous
     * key and counted for no one.
     */
    record: ForcedToolCallRecord;
    /** Actual type of the call: allows you to resolve its BYOK model. */
    modelKey?: ByokModelKey;
    /** Special case where the same model belongs to another surface (feedback voice). */
    surface?: AiSurface;
    /**
     * A provider the account chose for this call instead of the call type's
     * route (decisions, MIN-980): `minddy` or one of its credentials.
     */
    provider?: AiProviderChoice | null;
    /** The model the account chose with `provider`; its default otherwise. */
    modelOverride?: string | null;
    /**
     * The task tier this call runs (MIN-1097), when it is not its call type's
     * own: a decision answered by the language model runs the simple tier.
     */
    routing?: AiRouting | null;
    /** Default: 4096. A verdict or a title takes a few hundred tokens, but a
     * model that must reason counts its reasoning in this ceiling too, and
     * 1024 could cut the call before the answer (MIN-1392). Set it for
     * outputs that grow with the input (a correspondence plan carries one
     * line per column of the file). */
    maxTokens?: number;
    /**
 * Default: 45 s — the measurement of a verdict or a matching plan.
 * Goes WITH `maxTokens`: an output that is authorized to make thousands of
 * tokens takes tens of seconds to write, and cut it to 45 s
 * throws the entire call after paying for it. Raise both together, and
 * hold the `maxDuration` from the road above.
 */
    timeoutMs?: number;
    /** Cancel auxiliary work with the execution that requested it. */
    signal?: AbortSignal;
    /**
     * Reasoning effort to request, when the provider knows how to express one.
     * Absent = the cheapest request (MIN-1001): `low`, with optional reasoning
     * disabled when the catalog confirms it (`preferNonReasoning` then
     * defaults to true). Leaving the field out ran the model at its family
     * default, which on a mandatory-reasoning model can be its MOST expensive
     * level, counted inside `maxTokens` and able to eat the whole budget
     * before the tool call is emitted (MIN-594). A structured output is
     * extraction or classification; a call that needs judgment says so.
     */
    reasoning?: ReasoningLevel;
    /** Disable reasoning only when OpenRouter metadata explicitly marks it optional. */
    preferNonReasoning?: boolean;
  }
): Promise<Record<string, unknown> | null> {
  if (options?.signal?.aborted) return null;
  const logPrefix = options?.logPrefix ?? "[feedback-llm]";
  const requestedReasoning: ReasoningLevel = options?.reasoning ?? "low";
  const preferNonReasoning = options?.preferNonReasoning ?? options?.reasoning === undefined;

  const billedUserId = await (async (): Promise<string | null> => {
    const billTo = options?.record?.billTo;
    if (!billTo) return null;
    if ("userId" in billTo) return billTo.userId || null;
    if ("projectOwner" in billTo) {
      const { data } = await getServiceClient()
        .from("projects")
        .select("owner_id")
        .eq("id", billTo.projectOwner)
        .maybeSingle();
      return (data as { owner_id?: string } | null)?.owner_id ?? null;
    }
    return null;
  })();

  // A cron job runs no AI for an account that declined it in the mobile app
  // (MIN-907), not even on the platform key below.
  if (await aiDeclinedInBackground(billedUserId)) return null;
  let runtime: ResolvedAiRuntime | null = null;
  let keyUnavailable = false;
  if (billedUserId && options?.modelKey) {
    runtime = await resolveAiRuntime({
      userId: billedUserId,
      modelKey: options.modelKey,
      surface: options.surface,
      provider: options.provider ?? null,
      modelOverride: options.modelOverride ?? null,
      routing: options.routing ?? null,
    }).catch((err: Error) => {
      keyUnavailable = err.name === "ManagedAiKeyUnavailableError";
      return null;
    });
  }
  // The account's key already failed to resolve: the fallback would repeat it.
  if (keyUnavailable) {
    console.error(`${logPrefix} managed key unavailable`);
    return null;
  }
  // Without an account runtime, the call stays on managed AI: the billed
  // account's own key on Cloud, the public key when it bills no account.
  const platformKey = runtime
    ? null
    : await resolvePlatformApiKey(billedUserId).catch((err: Error) => {
        console.error(`${logPrefix} managed key unavailable: ${err.message}`);
        return null;
      });
  const provider = runtime?.provider ?? "openrouter";
  const resolvedModel = runtime?.model ?? model;
  const effectiveRuntime: ResolvedAiRuntime | null =
    runtime ?? (platformKey ? platformRuntime(platformKey, resolvedModel) : null);
  if (!effectiveRuntime) return null;
  const callRuntime: ResolvedAiRuntime = effectiveRuntime;

  const signal = options?.signal
    ? AbortSignal.any([options.signal, AbortSignal.timeout(options?.timeoutMs ?? 45_000)])
    : AbortSignal.timeout(options?.timeoutMs ?? 45_000);
  const logRequestFailure = () => {
    if (options?.signal?.aborted) return;
    console.error(`${logPrefix} LLM call failed: ${signal.aborted ? "request_timeout" : "request_failed"}`);
  };

  try {
    const reasoningOptional = preferNonReasoning && provider === "openrouter"
      ? await canDisableReasoning(resolvedModel, signal)
      : false;
    // A fixed code, so a slow reasoning generation can be traced to a missing catalog.
    if (reasoningOptional === null && !signal.aborted) {
      console.warn(`${logPrefix} reasoning_metadata_unavailable`);
    }
    const disableReasoning = reasoningOptional === true;
    if (signal.aborted) {
      logRequestFailure();
      return null;
    }
    // Some providers refuse a forced tool choice and get `auto`
    // (lib/ai-chat.ts), which does not guarantee the call: the prompt asks for
    // it, and one missing call is retried with a direct reminder. The known
    // families are downgraded up front; an endpoint that refuses it at request
    // time (an OpenRouter provider, MIN-1098) is replayed with `auto`, so the
    // reminder applies to every call, not only to the known families.
    const toolChoiceDowngraded = downgradesForcedToolChoice(provider, resolvedModel);
    const system = toolChoiceDowngraded
      ? `${systemPrompt}\n\nAnswer only by calling the \`${toolName}\` tool.`
      : systemPrompt;
    let attemptModel = resolvedModel;
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const outcome = await requestToolCall(attempt > 0);
      if (outcome !== "missing") return outcome;
      if (signal.aborted) break;
    }
    return null;

    async function requestToolCall(remind: boolean): Promise<Record<string, unknown> | null | "missing"> {
    const call = await fetchAiChat(
      callRuntime,
      attemptModel,
      (model) => ({
        model,
        messages: [
          { role: "system", content: system },
          { role: "user", content: userMessage },
          ...(remind
            ? [{ role: "user", content: `Call the \`${toolName}\` tool now, with every required argument.` }]
            : []),
        ],
        tools: [
          {
            type: "function",
            function: {
              name: toolName,
              description: "Mandatory structured output — you must always call it.",
              parameters,
            },
          },
        ],
        toolChoice: { type: "function", function: { name: toolName } },
        maxOutputTokens: options?.maxTokens ?? 4_096,
        ...(disableReasoning
          ? { reasoning: { enabled: false as const } }
          : { reasoning: { effort: requestedReasoning } }),
      }),
      options?.xTitle ?? "Feedback (minddy)",
      logPrefix,
      { signal },
    );
    const response = call.response;
    attemptModel = call.model;
    if (!response.ok) {
      console.error(`${logPrefix} LLM call failed: provider_http_${response.status}`);
      return null;
    }
    let data: {
      choices?: {
        finish_reason?: string;
        message?: {
          tool_calls?: { function?: { name?: string; arguments?: string } }[];
        };
      }[];
      id?: string;
      model?: string;
      usage?: OpenRouterUsage;
    };
    try {
      data = await response.json();
    } catch {
      if (options?.signal?.aborted) return null;
      if (signal.aborted) logRequestFailure();
      else console.error(`${logPrefix} LLM call failed: response_json_invalid`);
      return null;
    }
    if (options?.record) {
      const u = parseOpenRouterUsage(data.usage);
      await recordAiUsage({
        runId: options.record.runId ?? newRunId(),
        seq: options.record.seq,
        feature: options.record.feature,
        provider,
        keyMode: runtime?.mode ?? "platform",
        model: data.model ?? call.model,
        generationId: data.id ?? null,
        promptTokens: u.promptTokens,
        completionTokens: u.completionTokens,
        totalTokens: u.totalTokens,
        cost: u.cost,
        cachedTokens: u.cachedTokens,
        cacheWriteTokens: u.cacheWriteTokens,
        billTo: options.record.billTo,
        projectId: options.record.projectId ?? null,
        conversationId: options.record.conversationId ?? null,
        numoTurnId: options.record.numoTurnId ?? null,
        routineId: options.record.routineId ?? null,
        routing: callRuntime.routing ?? options.routing
          ?? (options.modelKey && isLlmCallKey(options.modelKey)
            ? { tier: defaultTierOfCallKey(options.modelKey), routedBy: "task" }
            : null),
      });
    }
    const toolCall = data.choices?.[0]?.message?.tool_calls?.[0]?.function;
    if (toolCall?.name !== toolName) {
      const truncated = data.choices?.[0]?.finish_reason === "length";
      console.error(`${logPrefix} LLM call failed: ${truncated ? "output_truncated" : "expected_tool_missing"}`);
      return truncated ? null : "missing";
    }
    const args = parseToolCallArguments(toolCall.arguments || "{}");
    if (!args) console.error(`${logPrefix} LLM call failed: tool_arguments_invalid`);
    return args;
    }
  } catch {
    logRequestFailure();
    return null;
  }
}
