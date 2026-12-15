import "server-only";

import { markdownForReader } from "@/lib/server/mention-access";
import type { SupabaseClient } from "@supabase/supabase-js";
import { ADMIN_PROMPT_BLOCK, BACKGROUND_ADMIN_PROMPT_BLOCK, REMINDER_ADMIN_PROMPT_BLOCK, ROUTINE_ADMIN_LIMIT_PROMPT_LINE, adminGrantIsLive, type AdminGrant } from "@/lib/server/assistant/admin-tools";
import type { AssistantMention, AssistantPageContext } from "@/lib/assistant-types";
import type { AttachmentInput } from "@/lib/types";
import { getProjectAccess } from "@/lib/server/project-access";
import { BULK_WRITE_CONCURRENCY, mapWithConcurrency } from "@/lib/map-with-concurrency";
import { type ResolvedAiRuntime } from "@/lib/server/ai-runtime";
import { gatherProjectPromptContext } from "@/lib/server/assistant/prompt-context";
import { buildAttachmentParts } from "@/lib/server/assistant/attachment-parts";
import type { PromptAttachment } from "@/lib/server/assistant/attachment-parts";
import { buildClockBlock, buildProjectSnapshotBlock, buildGlobalSystemPrompt, buildPageContextBlock, buildSystemPrompt } from "@/lib/server/assistant/prompt";
import { deferredToolsCatalog, loadedToolNames, searchToolsDefinition, splitToolPool } from "@/lib/server/assistant/tool-loading";
import { authorizedSkillsNotes } from "@/lib/server/assistant/skills";
import { buildDocumentationHelpPrompt } from "@/lib/server/assistant/documentation-help";
import { sanitizeAssistantMessageContent } from "@/lib/server/assistant/sanitize";
import { replayedToolResult, toolCallArgumentsById } from "@/lib/server/assistant/tool-result-serialization";
import type { AssistantToolDef } from "@/lib/server/assistant/tools";
import { adminGrantToVerify, offeredTools, turnToolMode, type TurnToolMode } from "./turn-tool-access";
import { providerInputModalities, modelSupportsCaching, type ChatContentPart, type ChatMessage, type StoredMessageOrigin } from "@/lib/server/assistant/loop";
import { COMPACTION_TOOL_NAME } from "@/lib/server/assistant/context-compaction";
import { openMessages, openSummary } from "./conversation-content";
import { isCompactionMetadata } from "@/lib/numo-tool-messages";
import { afterOrNow } from "@/lib/server/after-safe";
import { loadNumoMemoryPrompt } from "./memory-prompt";
import { loadProjectAiInstructionsPrompt } from "./project-instructions-prompt";
import { touchNumoMemories } from "./memory-content";
import { HOME_BRIEF_MESSAGE_META } from "./home-brief-opening";
import { loadNumoJournalPrompt } from "./journal-prompt";
import { NUMO_WAKE_PROMPT_BLOCK } from "./wake-prompt";
import { buildNumoReminderPromptBlock } from "./watch-prompt";
import { buildRoutineHistoryPromptBlock } from "./routine-history-prompt";
import type { NumoTurn } from "./turn-types";

function mentionsNote(metadata: unknown): string {
  const mentions = (metadata as { mentions?: unknown } | null)?.mentions;
  if (!Array.isArray(mentions)) return "";
  const lines = mentions.flatMap((value) => {
    if (!value || typeof value !== "object") return [];
    const mention = value as Partial<AssistantMention>;
    if (!mention.id || !mention.label || !mention.type) return [];
    const kind = mention.type === "member"
      ? "team member (user id"
      : mention.type === "page"
        ? "wiki page (page id"
        : `${mention.type} (id`;
    return [`@${mention.label} = ${kind}: ${mention.id})${mention.projectId ? ` (project id: ${mention.projectId})` : ""}`];
  });
  return lines.length ? `\n\n[Mentions in this message: ${lines.join("; ")}]` : "";
}

type StoredMessage = {
  id: string;
  created_at: string;
  turn_id: string | null;
  role: ChatMessage["role"];
  content: string | null;
  tool_calls: ChatMessage["tool_calls"] | null;
  tool_call_id: string | null;
  tool_name: string | null;
  metadata: unknown;
  context: AssistantPageContext | null;
};

/**
 * The most messages a turn reloads after the stored summary (MIN-954). It is
 * a safety bound, not the history window: compaction keeps the history well
 * below it, and reloading this many lets the first call compact what an older
 * conversation had accumulated instead of dropping it.
 */
const NUMO_HISTORY_SAFETY_LIMIT = 300;

/** A compaction step's own rows: shown in the thread, never sent to the model. */
function isCompactionStepRow(message: StoredMessage): boolean {
  return isCompactionMetadata(message.metadata)
    || message.tool_name === COMPACTION_TOOL_NAME
    || (message.tool_calls ?? []).some((call) => call.function?.name === COMPACTION_TOOL_NAME);
}

/**
 * The conversation's stored summary and the last message it covers. A
 * summary that cannot be read is ignored, together with its boundary: the
 * turn then reloads the messages it summarized.
 */
async function loadContextSummary(service: SupabaseClient, turn: NumoTurn): Promise<{
  summary: string | null;
  through: StoredMessageOrigin | null;
}> {
  try {
    const { data, error } = await service.from("conversations")
      .select("context_summary, context_summary_through_at, context_summary_through_id")
      .eq("id", turn.conversation_id)
      .maybeSingle();
    if (error) throw error;
    if (!data?.context_summary) return { summary: null, through: null };
    const summary = await openSummary(turn.user_id, turn.conversation_id,
      data.context_summary as string);
    const at = data.context_summary_through_at as string | null;
    const id = data.context_summary_through_id as string | null;
    return { summary, through: at && id ? { createdAt: at, id } : null };
  } catch {
    console.error("[numo-compaction] summary_read_failed");
    return { summary: null, through: null };
  }
}

export async function buildExecutionInput(input: {
  turn: NumoTurn;
  readClient: SupabaseClient;
  service: SupabaseClient;
  runtime: ResolvedAiRuntime;
}): Promise<{
  messages: ChatMessage[];
  contextSummary: string | null;
  originOf: (message: ChatMessage) => StoredMessageOrigin | undefined;
  tools: AssistantToolDef[];
  /** The turn's pool tools kept behind search_tools (MIN-1001). */
  deferredTools: AssistantToolDef[];
  mode: TurnToolMode;
  adminGrant: AdminGrant | null;
}> {
  const { turn, readClient, service, runtime } = input;
  const intent = turn.intent;
  // Re-read on every execution, so a deferred or retried turn uses the role
  // the user has NOW (MIN-693).
  const access = !intent.documentation && intent.projectId
    ? await getProjectAccess(turn.user_id, intent.projectId)
    : null;
  if (!intent.documentation && intent.projectId && !access) {
    throw new Error("The attached project is no longer accessible");
  }
  const readerAccess = access?.role === "reader" ? { canComment: access.canComment } : null;
  const mode = turnToolMode(intent);
  // Instance administration (MIN-829): re-verified on every execution, like
  // the project role above, so a retried turn uses the session's state NOW.
  // A recurring reminder's grant (MIN-953) needs an admin account NOW, at
  // this occurrence, whatever it was when the reminder was set.
  const adminCandidate = adminGrantToVerify(mode, intent.adminSession);
  const adminGrant = adminCandidate && await adminGrantIsLive(turn.user_id, adminCandidate)
    ? adminCandidate
    : null;
  // The history resumes after the stored summary (MIN-954): what it covers
  // reaches the model through the summary, appended to the system prompt.
  const stored = await loadContextSummary(service, turn);
  let historyQuery = service
    .from("assistant_messages")
    .select("turn_id, role, content, tool_calls, tool_call_id, tool_name, metadata, context, created_at, id")
    .eq("conversation_id", turn.conversation_id);
  if (stored.through) {
    const { createdAt, id } = stored.through;
    historyQuery = historyQuery.or(
      `created_at.gt."${createdAt}",and(created_at.eq."${createdAt}",id.gt.${id})`);
  }
  const { data, error } = await historyQuery
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(NUMO_HISTORY_SAFETY_LIMIT);
  if (error) throw new Error(error.message);
  const recentHistory = (await openMessages(service,
    (data ?? []) as StoredMessage[], turn.user_id)).filter((message) => !isCompactionStepRow(message)).reverse();
  // The bounded window can begin inside an older parallel tool batch. OpenAI
  // rejects a tool result without its preceding assistant call, so start at the
  // first complete message boundary instead of sending a malformed history.
  const firstCompleteMessage = recentHistory.findIndex((message) => message.role !== "tool");
  const history = firstCompleteMessage < 0 ? [] : recentHistory.slice(firstCompleteMessage);

  // The tools come first: the prompt gives the rules of a tool family only
  // in a turn that offers it. The turn's pool keeps every filter; it sends
  // the core tools and those this conversation loaded, and keeps the rest
  // behind search_tools (MIN-1001).
  const pool = offeredTools(mode, { adminGrant, readerAccess });
  const { active, deferred } = splitToolPool(pool, loadedToolNames(history));
  const tools = deferred.length > 0 ? [...active, searchToolsDefinition()] : active;
  const offeredToolNames = new Set(tools.map((tool) => tool.function.name));
  // What search_tools can still load: a rule about a deferred family that
  // the model must know exists is given from this set (MIN-1019).
  const loadableToolNames = new Set([...offeredToolNames, ...deferred.map((tool) => tool.function.name)]);

  // Two parts (MIN-1001): `systemPrompt` holds what stays identical from one
  // turn to the next (rules, project structure), so a provider's prompt cache
  // reuses it; `turnPrompt` holds what this turn alone sees, the clock last.
  let systemPrompt: string;
  let turnPrompt = "";
  if (intent.documentation) {
    systemPrompt = await buildDocumentationHelpPrompt(intent.locale, intent.documentation.articleId, intent.documentation.selfHosting);
  } else if (access) {
    const promptProject = await gatherProjectPromptContext({
      supabase: readClient,
      service,
      project: access.project,
    });
    systemPrompt = buildSystemPrompt(promptProject, intent.locale, offeredToolNames, intent.numoDefaultStatus, loadableToolNames);
    turnPrompt += buildProjectSnapshotBlock(promptProject);
    if (readerAccess) {
      turnPrompt += `\n## Access
- The user is a Reader in this project: it is read-only for them${access.canComment ? ", except for comments" : ""}. Do not offer changes to it; tools that would change it are refused.`;
    }
    // What guides Smart Fill and Smart Assign is the project's (MIN-988):
    // Numo reads it here so a stated preference lands there, not in memory.
    if (access.role !== "reader") {
      turnPrompt += await loadProjectAiInstructionsPrompt({
        service, projectId: access.project.id, isOwner: access.isOwner,
      });
    }
  } else {
    systemPrompt = buildGlobalSystemPrompt(intent.locale, offeredToolNames, intent.numoDefaultStatus, loadableToolNames);
  }
  // What search_tools can load: part of the stable prompt, so it lists the
  // whole deferrable pool, loaded or not, and never changes in a conversation
  // (a catalog that dropped a loaded family missed the cache on the next turn).
  systemPrompt += deferredToolsCatalog(splitToolPool(pool, []).deferred);
  if (adminGrant) {
    turnPrompt += !("background" in adminGrant) ? ADMIN_PROMPT_BLOCK
      : mode.reminderGrants ? REMINDER_ADMIN_PROMPT_BLOCK : BACKGROUND_ADMIN_PROMPT_BLOCK;
  }
  if (mode.memory !== "off") {
    // An unreadable memory degrades the turn rather than failing it.
    const memory = await loadNumoMemoryPrompt({
      service, userId: turn.user_id, projectId: intent.projectId, writable: mode.memory === "write",
    }).catch(() => {
      console.error("[numo-memory] prompt_load_failed");
      return null;
    });
    if (memory) {
      turnPrompt += memory.block;
      afterOrNow(() => touchNumoMemories(service, turn.user_id, memory.shownIds));
    }
  }
  if (mode.journal) {
    // An unreadable journal degrades the turn rather than failing it.
    const journal = await loadNumoJournalPrompt({
      service, userId: turn.user_id, projectId: intent.projectId,
      scope: mode.journal.scoped ? { projectId: intent.projectId ?? null } : undefined,
    }).catch(() => {
      console.error("[numo-journal] prompt_load_failed");
      return null;
    });
    if (journal) turnPrompt += journal;
  }
  // Background Numo (MIN-929): the rules of a turn nobody watches. Its writes
  // go through the background guard, set on the tool context below.
  if (mode.kind === "wake") turnPrompt += NUMO_WAKE_PROMPT_BLOCK;
  if (mode.reminder) turnPrompt += buildNumoReminderPromptBlock(mode.reminder);
  if (mode.routineId) {
    const timing = intent.routineOrigin === "scheduled"
      ? `scheduled for ${intent.routineScheduledFor ?? "an unspecified time"}`
      : intent.routineProvenance ? `triggered by ${intent.routineProvenance.subjectType} ${intent.routineProvenance.subjectId} (event ${intent.routineProvenance.eventId})` : "started manually";
    turnPrompt += `\n## Routine occurrence
- This is one occurrence of routine ${mode.routineId}, ${timing}. The owner is not assumed to be watching the first response.
- Complete the routine instruction as a Numo conversation, using Minddy tools directly for triage, cycle, reporting, wiki, project, or other product work. You cannot change a repository; when the instruction asks for code work, say so in the occurrence result.
- ${ROUTINE_ADMIN_LIMIT_PROMPT_LINE}
- This occurrence runs unattended: nobody can answer a question, so never ask one. When a choice is yours to make, take the reasonable one and state it in your result. When it is not (anything a tool says needs the user's confirmation first, such as trashing or merging, or a fact you cannot find), do not act: leave it to the owner in a note.
- Nobody is notified when this occurrence ends normally. Call notify_me only when the result asks the owner to act or changes one of their decisions: one or two sentences, linked to the record concerned. When there is nothing worth reading, notify nobody. A failure, a stop or an exhausted budget of the occurrence already notifies the owner, so never send a note for those.
- Never report work you did not do. When a step of the instruction cannot be done (a tool or a connection is missing or fails, a source cannot be read), do not write the result as if the analysis were complete: name what blocked you and each check that was not made, and call notify_me so the owner knows this occurrence produced less than asked.
- ${mode.routineStartedByOwner
    ? "The owner started this occurrence, so it may use the owner's MCP connections: list_mcp_tools shows them, call_mcp_tool calls them."
    : "This occurrence was triggered by an event, not started by the owner, so the owner's MCP connections are not available in it. When the instruction needs one, say so in the result and in a note: those steps run only in an occurrence on the routine's schedule or started by hand."}`;
    // What earlier occurrences found and reported (MIN-1068). The turn's user
    // is the routine's owner. Loaded on demand, since routine-runs reaches
    // back into this module; an unreadable history degrades the turn rather
    // than failing it.
    const { routineHistoryForPrompt } = await import("@/lib/server/routine-runs");
    const earlier = await routineHistoryForPrompt({
      routineId: mode.routineId,
      ownerId: turn.user_id,
      currentConversationId: turn.conversation_id,
    }).catch(() => {
      console.error("[numo-routine] history_load_failed");
      return [];
    });
    turnPrompt += buildRoutineHistoryPromptBlock(earlier);
  }

  // A conversation started on Home opens with the summary Numo wrote there
  // (MIN-933), stored as its first message but written in no turn. Without
  // being told, the model took it for stray journal text and answered a
  // "how so?" as if nothing came before.
  if (history.some((message) => message.role === "assistant"
      && typeof (message.metadata as Record<string, unknown> | null)?.[HOME_BRIEF_MESSAGE_META] === "string")) {
    turnPrompt += `\n## Opening of this conversation
- Your first message above is the summary you wrote for the user's Home page: they started this conversation under it. It is your own message, said to them. When they react without naming what ("what do you mean?", "how so?", "do it"), they are answering that summary: explain or act on it, as the continuation of what you said.`;
  }

  // The clock changes every minute: it closes the prompt.
  if (intent.timezone) turnPrompt += buildClockBlock(intent.timezone);
  const supportsCache = runtime.provider === "anthropic" || (runtime.provider === "openrouter"
    && await modelSupportsCaching(runtime.model, runtime.apiKey));
  // A breakpoint after the stable part: the next turn reads it from cache
  // even though its counts and clock differ. Providers with automatic prefix
  // caching (OpenAI, DeepSeek, Gemini) get the same reuse from the order alone.
  const systemMessage: ChatMessage = supportsCache
    ? {
        role: "system",
        content: [
          { type: "text", text: systemPrompt, cache_control: { type: "ephemeral" } },
          ...(turnPrompt ? [{ type: "text" as const, text: turnPrompt }] : []),
        ],
      }
    : { role: "system", content: systemPrompt + turnPrompt };
  const messages: ChatMessage[] = [systemMessage];
  const rowAttachments = (
    message: StoredMessage,
  ): Array<AttachmentInput | PromptAttachment> => {
    if (message.role !== "user") return [];
    const raw = (message.metadata as { attachments?: unknown } | null)?.attachments;
    return Array.isArray(raw) ? raw as Array<AttachmentInput | PromptAttachment> : [];
  };
  const lastUserIndex = history.reduce(
    (last, message, index) => message.role === "user" ? index : last,
    -1,
  );
  const [historySkillNotes, modalities] = await Promise.all([
    authorizedSkillsNotes(
      readClient,
      history.map((message) => message.role === "user" ? message.metadata : null),
    ),
    history.some((message) => rowAttachments(message).length > 0)
      ? providerInputModalities(runtime, runtime.model)
      : null,
  ]);
  const recoveringAssistantMessageId = turn.checkpoint?.phase === "tools"
    ? turn.checkpoint.assistantMessageId
    : null;
  const recoveringToolCallIds = new Set(
    turn.checkpoint?.phase === "tools"
      ? turn.checkpoint.pendingToolCalls?.map((call) => call.id) ?? []
      : [],
  );

  const toolArguments = toolCallArgumentsById(history);
  // Where each history message is stored, so a summary can mark the last one it covers.
  const origins = new WeakMap<ChatMessage, StoredMessageOrigin>();
  // Each message resolves its mentions and attachments independently; a
  // bounded number at a time keeps a long history from flooding storage.
  const historyMessages = await mapWithConcurrency(history, BULK_WRITE_CONCURRENCY,
    async (message, index): Promise<ChatMessage | null> => {
    const recoveringPendingMessage = message.turn_id === turn.id && (
      (message.role === "assistant" && message.id === recoveringAssistantMessageId)
      || (message.role === "tool" && recoveringToolCallIds.has(message.tool_call_id ?? ""))
    );
    if (recoveringPendingMessage) return null;
    // A tool result keeps its stored JSON under its own tool's ceiling, as in
    // the turn that produced it (MIN-974); chat text takes the message cap.
    const text = message.role === "tool"
      ? replayedToolResult(message.content, message.tool_name,
        toolArguments.get(message.tool_call_id ?? ""))
      : sanitizeAssistantMessageContent(message.content);
    // A typed mention (MIN-872) reaches the model named as the conversation's
    // user may see it: the current label, or "unavailable". This covers the
    // user's messages and Numo's own.
    // Numo's own messages too: its Home summary stores mentions without
    // their names, unreadable to the model as they are.
    const sanitized = ((message.role === "user" || message.role === "assistant") && text.includes("](mention:")
      ? await markdownForReader(turn.user_id, text)
      : text)
      + (message.role === "user"
        ? mentionsNote(message.metadata) + historySkillNotes[index]
          + (message.context
            ? `\n\n[Context captured for this message only; it does not authorize later actions]\n${buildPageContextBlock(message.context)}`
            : "")
        : "");
    // Each file carries its conversation reference, the one
    // read_conversation_attachment takes (MIN-916).
    const attachments = rowAttachments(message).map((attachment, attachmentIndex) =>
      ({ ...attachment, attachment_id: `${message.id}:${attachmentIndex}` }));
    let content: string | ChatContentPart[] = sanitized;
    if (attachments.length > 0 && modalities) {
      content = [
        { type: "text", text: sanitized },
        ...await buildAttachmentParts(service, attachments, {
          modalities,
          includeHeavy: index === lastUserIndex,
        }),
      ];
    }
    const chatMessage: ChatMessage = {
      role: message.role,
      content,
      tool_calls: message.tool_calls ?? undefined,
      tool_call_id: message.tool_call_id ?? undefined,
      name: message.tool_name ?? undefined,
    };
    origins.set(chatMessage, { id: message.id, createdAt: message.created_at });
    return chatMessage;
  });
  for (const message of historyMessages) if (message) messages.push(message);
  return {
    messages, contextSummary: stored.summary, originOf: (message) => origins.get(message),
    tools, deferredTools: deferred, mode, adminGrant,
  };
}
