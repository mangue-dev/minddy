/**
 * The SHAPES of AI usage accounting: types, normalization of OpenRouter's
 * `usage`, and nothing else.
 *
 * Split from `ai-usage.ts` by MIN-224 for one reason. The agent loop needs
 * these shapes but never writes the ledger, which goes through the Supabase
 * client with a service key. Since MIN-224 the loop runs in a microVM where the
 * model can execute arbitrary shell, so a plain `env` would expose
 * `SUPABASE_SERVICE_ROLE_KEY` if this module pulled the client into its bundle.
 * `vm-bundle-secrets.test.ts` guards the bundle's import graph.
 *
 * Nothing here touches the database, reads the environment or imports an SDK;
 * `ai-usage.ts` re-exports it, so existing callers do not change.
 */
import type { AiFeature } from "@/lib/ai-features";

/**
 * The types of AI calls tracked, defined by the registry in
 * `lib/ai-features.ts` (1:1 with the migration's `feature` check).
 */
export type { AiFeature };

/** Form of the `usage` object returned by OpenRouter (chat / embeddings / audio). */
export interface OpenRouterUsage {
  prompt_tokens?: number | null;
  completion_tokens?: number | null;
  total_tokens?: number | null;
  /** USD cost — present only if the request passed `usage: { include: true }`. */
  cost?: number | null;
  /** Audio endpoints (whisper) sometimes expose tokens under these names. */
  input_tokens?: number | null;
  output_tokens?: number | null;
  /**
   * Prompt caching details (MIN-242). `cached_tokens` is what the provider read
   * back from its cache (charged a fraction of the input price);
   * `cache_write_tokens` is what it just wrote there (charged a premium, 1.25x
   * at Anthropic). Present on streaming and blocking paths, absent for
   * providers without caching.
   */
  prompt_tokens_details?: {
    cached_tokens?: number | null;
    cache_write_tokens?: number | null;
  } | null;
}

/** Normalized fields extracted from an OpenRouter `usage` (absentee tolerant). */
export interface NormalizedUsage {
  promptTokens: number | null;
  completionTokens: number | null;
  totalTokens: number | null;
  cost: number | null;
  /**
   * Prompt tokens read from the provider's cache, and tokens it just wrote
   * there (MIN-242). `null`, never 0, when the provider says nothing: a zero
   * would read as "the cache did not hit" where there is no cache at all. This
   * lets the ledger compute a hit rate without OpenRouter's `generation` API.
   */
  cachedTokens: number | null;
  cacheWriteTokens: number | null;
}

/**
 * Normalizes OpenRouter's `usage` object to our fields. Covers both forms
 * of token naming (chat: prompt/completion, audio: input/output) and calculates
 * `totalTokens` by sum if the API does not provide it.
 */
export function parseOpenRouterUsage(
  usage: OpenRouterUsage | null | undefined
): NormalizedUsage {
  if (!usage) {
    return {
      promptTokens: null,
      completionTokens: null,
      totalTokens: null,
      cost: null,
      cachedTokens: null,
      cacheWriteTokens: null,
    };
  }
  const prompt = usage.prompt_tokens ?? usage.input_tokens ?? null;
  const completion = usage.completion_tokens ?? usage.output_tokens ?? null;
  const total =
    usage.total_tokens ??
    (prompt != null || completion != null ? (prompt ?? 0) + (completion ?? 0) : null);
  return {
    promptTokens: prompt,
    completionTokens: completion,
    totalTokens: total,
    cost: usage.cost ?? null,
    cachedTokens: usage.prompt_tokens_details?.cached_tokens ?? null,
    cacheWriteTokens: usage.prompt_tokens_details?.cache_write_tokens ?? null,
  };
}

/**
 * WHO pays for a ledger line (MIN-131): stated by the caller, never guessed.
 *
 * Everyone pays for their own usage, not for other members of their project.
 * Falling back on the project owner still exists but must be requested: a call
 * path that forgets the user can no longer charge the owner silently, because
 * `billTo` is required and these four forms are the only ones.
 */
export type AiUsageBillTo =
  /** The identified trigger pays. The normal case of any user action. */
  | { userId: string }
  /**
   * No nameable trigger (an anonymous visitor to the public board, a background
   * pass from the cron): the project owner pays, because their budget authorized
   * the call (`ownerHasUsageBudget`). Reserve it for these cases.
   */
  | { projectOwner: string }
  /**
   * The platform pays on purpose: a call offered to someone without an account
   * (the landing dictation demo, MIN-150). Like `unattributed`, the line enters
   * no budget, but it is stored distinctly and is not logged as an error: it is
   * a decided expense, not a leak. The string says which one.
   */
  | { platform: string }
  /**
   * Nobody pays: the line exists for accounting but enters no budget counter.
   * The reason is logged as an error, because this is an anomaly to surface,
   * never a quiet fault.
   */
  | { unattributed: string };

/** A usage line to save. `runId`, `feature` and `billTo` are required. */
