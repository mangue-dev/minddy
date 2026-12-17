import type { CodeAgentModel } from "./capabilities";
import type { CodeEvent } from "./events";

/**
 * How full the agent's context is (MIN-1205), as the conversation's events
 * leave it: the last turn's reading, or the size a later compaction brought
 * it down to. The window comes from the turn when the CLI says it (Claude
 * Code, Codex), else from the model list (OpenCode); without one, the share
 * is unknown and nothing is shown.
 *
 * Client-safe.
 */
export type CodeContextUsage = { usedTokens: number; windowTokens: number };

export function codeContextUsage(events: readonly CodeEvent[], models: readonly CodeAgentModel[] | undefined,
  sessionModel: string | null): CodeContextUsage | null {
  let usedTokens: number | null = null;
  let windowTokens: number | null = null;
  let turnModel: string | null = null;
  for (const event of events) {
    if (event.parent) continue;
    if (event.type === "turn_started") {
      turnModel = event.model ?? null;
    } else if (event.type === "turn_finished" && event.context) {
      const model = turnModel ?? sessionModel;
      const listed = model ? models?.find((entry) => entry.id === model || entry.resolvedId === model) : undefined;
      usedTokens = event.context.usedTokens;
      windowTokens = event.context.windowTokens ?? listed?.contextWindow ?? null;
    } else if (event.type === "compaction" && event.state === "finished" && event.tokensAfter !== undefined
      && usedTokens !== null) {
      usedTokens = event.tokensAfter;
    }
  }
  return usedTokens !== null && windowTokens ? { usedTokens, windowTokens } : null;
}
