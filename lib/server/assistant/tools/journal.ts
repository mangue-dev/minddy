import "server-only";
import { getProjectAccess } from "@/lib/server/project-access";
import { NUMO_JOURNAL_OPEN_LIMIT, NumoJournalError, closeJournalEntry, writeJournalEntry } from "@/lib/server/numo/journal-content";
import { toolError, uuidArg } from "./helpers";
import type { ToolContext, ToolExecution } from "./context";
import { MENTIONS_IN_MARKDOWN } from "./schemas";
import { defineNumoTool } from "../tool-registry";

async function executeJournalTool(
  toolName: "journal_write" | "journal_close",
  args: Record<string, unknown>,
  ctx: ToolContext,
): Promise<ToolExecution> {
  const journal = ctx.mode.journal;
  if (!journal) {
    return toolError("The journal is not available here. Do not retry.");
  }
  try {
    if (toolName === "journal_close") {
      const entryId = uuidArg(args.entry_id);
      if (!entryId) return toolError("No open journal entry with this id. Take ids from your journal list.");
      const entry = await closeJournalEntry(ctx.service, ctx.userId, entryId, args.reason,
        { scope: journal.scoped ? { projectId: ctx.projectId } : undefined });
      ctx.onJournalChange?.();
      return { result: { closed: { id: entry.id, reason: entry.closed_reason } }, success: true };
    }
    let projectId: string | null = null;
    if (args.project_id !== null && args.project_id !== undefined && args.project_id !== "") {
      projectId = uuidArg(args.project_id);
      if (!projectId || !(await getProjectAccess(ctx.userId, projectId))) {
        return toolError("project_id must be the id of a project the user can open (use list_projects), or null.");
      }
    }
    const entry = await writeJournalEntry(ctx.service, ctx.userId, {
      content: args.content, projectId, source: journal.source,
      sourceConversationId: ctx.conversationId ?? null,
    });
    ctx.onJournalChange?.();
    // Numo just wrote the sentence: the result carries only its id.
    return { result: { journaled: { id: entry.id, project_id: entry.project_id } }, success: true };
  } catch (error) {
    if (!(error instanceof NumoJournalError)) throw error;
    if (error.code === "limit_reached") {
      return toolError(`The journal already holds ${NUMO_JOURNAL_OPEN_LIMIT} open entries, the maximum. Close the entries that no longer apply with journal_close, then write this one.`);
    }
    if (error.code === "not_found") {
      return toolError("No open journal entry with this id: it is closed already, or the id is not from your journal list.");
    }
    if (error.code === "invalid_content" || error.code === "invalid_reason") return toolError(error.message);
    throw error;
  }
}
export const JOURNAL_NUMO_TOOLS = [
  defineNumoTool({
    name: "journal_write",
    definition: {
      type: "function",
      function: {
        name: "journal_write",
        description:
          "Add one entry to your journal for the user you work for (in a routine, its owner): the material of what you tell them when they come back to the home page. Write one when something now waits for the user (\"PR #12 waits for your review\", \"the client has not answered yet\"; your journal list shows each entry's age), or when, in a routine or an @Numo mention, you did something that changed their content (\"I added the web research to MIN-42: three vendors fit, Acme is the cheapest\"). An entry about a result you produced (a summary, research, figures) carries its key facts and numbers, never only that it is ready: the home page shows the entry, not the conversation. Not for what the user watches you do in this conversation, a plain read, or a lasting preference (use remember). Never for a passing state that will have changed within hours (checks still running, a build or deploy underway, a count so far): write once it settles, or only the lasting fact (\"checks failed on PR #12\"), so the entry still holds the next day. One or two sentences in the user's language, citing records with typed mentions. Never add an entry that repeats an open one: close the old one instead when it changed, and write its replacement from the records as you read them in this turn, never by copying the old entry's facts and figures, which may be outdated. The journal is silent: nobody is notified. At most 50 open entries; when the result says the limit is reached, close the settled ones first.",
        parameters: {
          type: "object",
          properties: {
            content: {
              type: "string",
              description: "The entry: one or two sentences, 500 characters at most." + MENTIONS_IN_MARKDOWN,
            },
            project_id: {
              type: ["string", "null"],
              description: "The project the entry concerns (from list_projects), or null when it concerns no single project.",
            },
          },
          required: ["content", "project_id"],
        },
      },
    },
    execute: async (args, ctx) => executeJournalTool("journal_write", args, ctx),
  }),
  defineNumoTool({
    name: "journal_close",
    definition: {
      type: "function",
      function: {
        name: "journal_close",
        description:
          "Close one open entry of your journal, by its id from your journal list, when it no longer applies: the PR was reviewed, the client answered, the user saw to it or told you to drop it. Give the reason in one short sentence. A closed entry the user has not seen yet is still shown to them once, as settled.",
        parameters: {
          type: "object",
          properties: {
            entry_id: { type: "string", description: "The id of the open entry, from your journal list." },
            reason: {
              type: "string",
              description: "Why it no longer applies: one short sentence, 300 characters at most.",
            },
          },
          required: ["entry_id", "reason"],
        },
      },
    },
    execute: async (args, ctx) => executeJournalTool("journal_close", args, ctx),
  }),
];
