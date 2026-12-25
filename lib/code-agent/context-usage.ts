import type { CodeAgentModel } from "./capabilities";
import type { CodeEvent } from "./events";

/**
 * How full the agent's context is (MIN-1205), as the conversation's events
 * leave it: the last reading, taken after each model call (`contextUsage`,
 * MIN-1327) and at the turn's end, or the size a later compaction brought it
 * down to. The window comes with the reading when the CLI says it (Claude
 * Code, Codex), else from the model list (OpenCode), else from an earlier
 * reading on the same model. `windowTokens` is null when none of them has it.
 *
 * Client-safe.
 */
export type CodeContextUsage = { usedTokens: number; windowTokens: number | null };

export function codeContextUsage(events: readonly CodeEvent[], models: readonly CodeAgentModel[] | undefined,
  sessionModel: string | null): CodeContextUsage | null {
  let usedTokens: number | null = null;
  let windowTokens: number | null = null;
  let windowModel: string | null = null;
  let turnModel: string | null = null;
  for (const event of events) {
    if (event.parent) continue;
    if (event.type === "turn_started") turnModel = event.model ?? null;
    const reading = event.type === "turn_finished" ? event.context ?? event.contextUsage : event.contextUsage;
    if (reading) {
      const model = reading.model ?? turnModel ?? sessionModel;
      const listed = model ? models?.find((entry) => entry.id === model || entry.resolvedId === model) : undefined;
      usedTokens = reading.usedTokens;
      windowTokens = reading.windowTokens ?? listed?.contextWindow ?? (model === windowModel ? windowTokens : null);
      windowModel = model;
    }
    if (event.type === "compaction" && event.state === "finished" && event.tokensAfter !== undefined
      && usedTokens !== null) {
      usedTokens = event.tokensAfter;
    }
  }
  return usedTokens !== null ? { usedTokens, windowTokens } : null;
}
