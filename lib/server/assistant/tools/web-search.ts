import "server-only";
import { runWebSearchTool, MAX_WEB_SEARCHES_PER_TURN, WEB_SEARCH_SEQ_BASE } from "@/lib/server/web-search";
import { toolError } from "./helpers";
import type { ToolContext, ToolExecution } from "./context";
import { defineNumoTool } from "../tool-registry";

/**
 * Web search (excluding minddy) — a billed OpenRouter subcall, hence the
 * ceiling per turn: beyond that, we refuse and invite the model to respond with this
 * that it has rather than searching in a loop. The ledger line `web_search`
 * is written by runWebSearchTool, on the tour run.
 */
async function executeWebSearch(
  args: Record<string, unknown>,
  ctx: ToolContext,
): Promise<ToolExecution> {
  const query = typeof args.query === "string" ? args.query.trim() : "";
  if (!query) return toolError("query is required");

  const turn = ctx.webSearch;
  if (!ctx.mode.webSearch || !turn) {
    return toolError("Web search is not available here.");
  }
  if (turn.used >= MAX_WEB_SEARCHES_PER_TURN) {
    return toolError(
      `Web search limit reached for this turn (${MAX_WEB_SEARCHES_PER_TURN} searches). Answer with what you already found.`,
    );
  }

  const seq = WEB_SEARCH_SEQ_BASE + turn.used;
  turn.used++;
  return await runWebSearchTool({
    query,
    userId: ctx.userId,
    surface: "assistant",
    runId: turn.runId,
    seq,
    billTo: { userId: ctx.userId },
    projectId: ctx.projectId,
    conversationId: ctx.conversationId ?? null,
    numoTurnId: ctx.turnId ?? null,
    routineId: ctx.mode.routineId,
  });
}
export const WEB_SEARCH_NUMO_TOOLS = [
  defineNumoTool({
    name: "web_search",
    definition: {
      type: "function",
      function: {
        name: "web_search",
        description:
          "Search the web and get back a short factual answer with its sources (url, title, excerpt). Use it ONLY when the answer must come from OUTSIDE minddy and outside what you already know reliably: current events, a product's or library's up-to-date documentation, a release or version number, a price, a link the user asks you to look up, or anything they explicitly ask you to check online. NEVER use it for this workspace — issues, members, categories, views, objectives, settings, the notebook, the feedback board all have their own tools, and those are the only source of truth about minddy. One focused query per call: name the product, version or date that narrows it. Each search costs real money, so never search twice for the same thing, and never search to confirm something you already know.",
        parameters: {
          type: "object",
          properties: {
            query: {
              type: "string",
              description:
                "The search query, in natural language (max 400 characters). Write it in the language the answer is most likely published in — usually English for technical topics.",
            },
          },
          required: ["query"],
        },
      },
    },
    execute: async (args, ctx) => executeWebSearch(args, ctx),
  }),
];
