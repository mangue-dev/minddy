import { NextRequest } from "next/server";
import { randomUUID } from "node:crypto";
import { getLocale, getTranslations } from "next-intl/server";
import { getAuthedUser } from "@/lib/server/api-auth";
import { adminGrantForRequest } from "@/lib/server/assistant/admin-tools";
import { getServiceClient } from "@/lib/supabase-service";
import { checkSessionRateLimit } from "@/lib/server/session-rate-limit";
import { ensureUsageBudget } from "@/lib/server/usage";
import {
  isPlanLimitError,
  planLimitResponse,
} from "@/lib/server/plan-limit-error";
import { numoConversationConfigErrorResponse } from "@/lib/server/assistant/conversation-config-response";
import type {
  AssistantChatRequest,
  AssistantMention,
  AssistantPageContext,
  AssistantPinnedContext,
  AssistantSelectedItem,
  AssistantSelectedItemKind,
} from "@/lib/assistant-types";
import { createSafeEmitter } from "@/lib/server/assistant/sse";
import { parseSelectedSkills } from "@/lib/server/assistant/skills";
import { parseSelfHostingHelpContext } from "@/lib/self-hosting-help-context";
import { normalizeSelectionText } from "@/lib/assistant-selection";
import { sanitizeAssistantMessageContent } from "@/lib/server/assistant/sanitize";
import { longMessageAttachment } from "@/lib/server/assistant/long-message";
import { MAX_CHAT_ATTACHMENTS, pastedTextStamp } from "@/lib/numo-message-limits";
import { fallbackShortTitle, generateShortTitle } from "@/lib/server/short-title";
import { mentionPlainText } from "@/lib/mention-link";
import { markdownForReader } from "@/lib/server/mention-access";
import { encodeConversationTitle, shouldProtectConversationTitle } from
  "@/lib/server/numo/conversation-title-content";
import { newRunId } from "@/lib/server/ai-usage";
import { parseResourcesInput } from "@/lib/server/attachments";
import { resolveNumoDefaultStatus } from "@/lib/numo-default-status";
import { resolveNumoMemoryEnabled } from "@/lib/numo-memory";
import {
  ManagedAiUnavailableError,
} from "@/lib/server/ai-runtime";
import {
  isNumoConversationConfigError,
  resolveNumoTurnConfiguration,
} from "@/lib/server/assistant/conversation-config";
import { isReasoningLevel } from "@/lib/agent-reasoning";
import { supportedLocaleForTag } from "@/i18n/config";
import type { AttachmentInput } from "@/lib/types";
import { loadProjectRepositorySkills } from "@/lib/server/repository-skills";
import { validateMessageContext } from "@/lib/server/assistant/message-context";
import { MAX_SELECTED_SKILL_BYTES } from "@/lib/repository-skills";
import type { RepositorySkill } from "@/lib/repository-skills";
import { NUMO_UUID } from "@/lib/server/numo/conversations";
import { beginNumoTurn, executeNumoTurn } from "@/lib/server/numo/turns";
import { numoJobDeadline } from "@/lib/server/numo/job-deadline";
import { openConversationWithHomeBrief } from "@/lib/server/numo/home-brief-opening";
import { routineContinuationForConversation } from "@/lib/server/routine-occurrences";
import { ensureNumoRequestConversation } from "@/lib/server/numo/request-conversation";
import { aiConsentRefusal } from "@/lib/server/ai-consent";

export const runtime = "nodejs";
export const maxDuration = 300;

const ASSISTANT_CHAT_RATE_LIMIT = { limit: 20 };

function settledTurnResponse(conversationId: string, turnId: string, status: string) {
  const body = [
    `event: conversation_id\ndata: ${JSON.stringify({ conversationId, turnId })}\n`,
    `event: done\ndata: ${JSON.stringify({ status })}\n`,
    "",
  ].join("\n");
  return new Response(body, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
      "X-Numo-Conversation-Id": conversationId,
      "X-Numo-Turn-Id": turnId,
    },
  });
}

const NUMO_INTENT_SOURCES = new Set([
  "home",
  "issue",
  "objective",
  "feedback",
  "page",
  "scratchpad",
  "pull_request",
  "bulk",
]);
const NUMO_INTENT_ACTIONS = new Set([
  "discuss",
  "implement",
  "plan",
  "verify",
  "custom",
  "review",
  "fix",
  "promote",
]);

function parseNumoIntent(raw: unknown): AssistantChatRequest["intent"] {
  if (!raw || typeof raw !== "object") return undefined;
  const intent = raw as Record<string, unknown>;
  if (
    !NUMO_INTENT_SOURCES.has(intent.source as string) ||
    !NUMO_INTENT_ACTIONS.has(intent.action as string)
  ) return undefined;
  return {
    source: intent.source as NonNullable<AssistantChatRequest["intent"]>["source"],
    action: intent.action as NonNullable<AssistantChatRequest["intent"]>["action"],
  };
}

/** What a pinned pill can refer to, and what an “@” can quote. THE
 * two tables are side by side because they follow each other: what is pinned to the
 * @ button is also quoted in the text. */
const PINNED_KINDS: ReadonlySet<string> = new Set([
  "issue",
  "project",
  "member",
  "objective",
  "page",
]);
const SELECTED_ITEM_KINDS: ReadonlySet<string> = new Set([
  "feedback",
  "routine",
  "objective",
  "page",
]);
const MENTION_TYPES: ReadonlySet<string> = new Set([
  "member",
  "project",
  "issue",
  "objective",
  "page",
]);

/** Validate the untrusted client-sent page context (prompt-only trust: every
 *  write it could lead to is access-gated in executeTool / lib/server). */
function parsePageContext(raw: unknown): AssistantPageContext | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;
  if (obj.documentation && typeof obj.documentation === "object") {
    const documentation = obj.documentation as Record<string, unknown>;
    const locale = typeof documentation.locale === "string" ? supportedLocaleForTag(documentation.locale) : null;
    const selfHosting = documentation.selfHosting === undefined ? undefined : parseSelfHostingHelpContext(documentation.selfHosting);
    if (selfHosting === null) return null;
    if (locale && (documentation.articleId === null || typeof documentation.articleId === "string" && /^[a-z0-9-]{1,100}$/.test(documentation.articleId))) {
      return { documentation: { articleId: documentation.articleId as string | null, locale, ...(selfHosting ? { selfHosting } : {}) } };
    }
  }
  const pick = (key: string): string | undefined =>
    typeof obj[key] === "string" && (obj[key] as string).length <= 500
      ? (obj[key] as string)
      : undefined;
  // Bulk selection: a board hands over up to a few dozen tickets. Same string
  // budget per entry, and a hard cap so a forged payload can't bloat the prompt.
  const pickList = (key: string): string[] | undefined => {
    const raw = obj[key];
    if (!Array.isArray(raw)) return undefined;
    const list = raw
      .filter((v): v is string => typeof v === "string" && v.length <= 500)
      .slice(0, 50);
    return list.length > 0 ? list : undefined;
  };
  // Context pinned by hand (@ button of the composer): some entries,
  // short wording. The ids are only quoted in the prompt — each tool
  // goes back through the user's RLS, so nothing opens here.
  const pinned = ((): AssistantPinnedContext[] | undefined => {
    if (!Array.isArray(obj.pinned)) return undefined;
    const list = obj.pinned
      .filter((v): v is Record<string, unknown> => !!v && typeof v === "object")
      .filter(
        (v) =>
          PINNED_KINDS.has(v.kind as string) &&
          typeof v.id === "string" &&
          v.id.length <= 100 &&
          typeof v.label === "string" &&
          v.label.length <= 200,
      )
      .slice(0, 20)
      .map((v) => ({
        kind: v.kind as AssistantPinnedContext["kind"],
        id: v.id as string,
        label: v.label as string,
        ...(typeof v.projectId === "string" && v.projectId.length <= 100 ? { projectId: v.projectId } : {}),
        ...(typeof v.detail === "string" && v.detail.length <= 500
          ? { detail: v.detail }
          : {}),
        ...(typeof v.avatarSeed === "string" && v.avatarSeed.length <= 100
          ? { avatarSeed: v.avatarSeed }
          : {}),
        ...(typeof v.color === "string" && v.color.length <= 32
          ? { color: v.color }
          : {}),
        ...(typeof v.icon === "string" && v.icon.length <= 32
          ? { icon: v.icon }
          : {}),
      }));
    return list.length > 0 ? list : undefined;
  })();

  // Records selected together on a list surface (MIN-873): one kind, the
  // same cap as a board's ticket selection. Only quoted in the prompt; every
  // tool re-checks access.
  const selectedItems = ((): AssistantSelectedItem[] | undefined => {
    if (!Array.isArray(obj.selectedItems)) return undefined;
    const list = obj.selectedItems
      .filter((v): v is Record<string, unknown> => !!v && typeof v === "object")
      .filter(
        (v) =>
          SELECTED_ITEM_KINDS.has(v.kind as string) &&
          typeof v.id === "string" &&
          v.id.length <= 100 &&
          typeof v.label === "string" &&
          v.label.length <= 500,
      )
      .slice(0, 50)
      .map((v) => ({
        kind: v.kind as AssistantSelectedItemKind,
        id: v.id as string,
        label: v.label as string,
      }));
    const kind = list[0]?.kind;
    const sameKind = list.filter((item) => item.kind === kind);
    return sameKind.length > 0 ? sameKind : undefined;
  })();

  const ctx: AssistantPageContext = {
    projectId: pick("projectId"),
    inbox: obj.inbox === true ? true : undefined,
    settings:
      obj.settings === "account" || obj.settings === "project"
        ? obj.settings
        : undefined,
    admin:
      obj.admin === "accounts" || obj.admin === "costs" || obj.admin === "models" || obj.admin === "instance"
        ? obj.admin
        : undefined,
    pinned,
    onglet: obj.onglet === "my" || obj.onglet === "all" ? obj.onglet : undefined,
    issueId: pick("issueId"),
    issueIds: pickList("issueIds"),
    issueIdentifiers: pickList("issueIdentifiers"),
    issueTitles: pickList("issueTitles"),
    issueIdentifier: pick("issueIdentifier"),
    issueTitle: pick("issueTitle"),
    prNumber:
      typeof obj.prNumber === "number" && Number.isInteger(obj.prNumber) && obj.prNumber >= 0
        ? obj.prNumber
        : undefined,
    prState: pick("prState"),
    objectiveId: pick("objectiveId"),
    objectiveName: pick("objectiveName"),
    objectiveColor: pick("objectiveColor"),
    feedbackId: pick("feedbackId"),
    feedbackTitle: pick("feedbackTitle"),
    routineId: pick("routineId"),
    routineTitle: pick("routineTitle"),
    newRoutine: obj.newRoutine === true ? true : undefined,
    viewId: pick("viewId"),
    viewName: pick("viewName"),
    cycleId: pick("cycleId"),
    cycleLabel: pick("cycleLabel"),
    pageId: pick("pageId"),
    pageTitle: pick("pageTitle"),
    pageIcon: pick("pageIcon"),
    selectedItems,
    pullRequestId: pick("pullRequestId"),
    prHeadRef: pick("prHeadRef"),
    prBaseRef: pick("prBaseRef"),
    // A quoted editor selection: normalized and capped again here, whatever
    // the client did. It is only quoted in the prompt, as data.
    selection: ((): AssistantPageContext["selection"] => {
      const raw = obj.selection;
      if (!raw || typeof raw !== "object") return undefined;
      const text = normalizeSelectionText((raw as Record<string, unknown>).text);
      return text ? { text } : undefined;
    })(),
  };
  const hasAnything = Object.values(ctx).some((v) => v !== undefined);
  return hasAnything ? ctx : null;
}

/** The “@” written in the message, resolved on the client side. Same confidence as the
 * context: they are only used to name, never to provide access. */
function parseMentions(raw: unknown): AssistantMention[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((v): v is Record<string, unknown> => !!v && typeof v === "object")
    .filter(
      (v) =>
        MENTION_TYPES.has(v.type as string) &&
        typeof v.id === "string" &&
        v.id.length <= 100 &&
        typeof v.label === "string" &&
        v.label.length > 0 &&
        v.label.length <= 200,
    )
    .slice(0, 20)
    .map((v) => ({
      type: v.type as AssistantMention["type"],
      id: v.id as string,
      label: v.label as string,
      ...(typeof v.projectId === "string" && v.projectId.length <= 100 ? { projectId: v.projectId } : {}),
      ...(typeof v.avatarSeed === "string" && v.avatarSeed.length <= 100
        ? { avatarSeed: v.avatarSeed }
        : {}),
      ...(typeof v.color === "string" && v.color.length <= 32
        ? { color: v.color }
        : {}),
      ...(typeof v.icon === "string" && v.icon.length <= 32
        ? { icon: v.icon }
        : {}),
    }));
}

export async function POST(request: NextRequest) {
  // The mobile app asks before any AI work (MIN-907, guideline 5.1.2(i)).
  const consentRefusal = await aiConsentRefusal();
  if (consentRefusal) return consentRefusal;
  const requestStartedAt = performance.now();
  // Admission eats into this function's 300 s: the turn hands itself to a
  // new job before the limit (MIN-1010).
  const turnDeadlineAt = numoJobDeadline();
  // getAuthedUser rather than a direct getUser(): it is he who carries the gate
  // Global MFA (aal2) and 503 “instance unreachable” — a protected account
  // by TOTP should not be able to talk to the assistant in aal1 (MIN-118).
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;
  const { user, supabase } = auth;

  const rateLimit = checkSessionRateLimit(
    user.id,
    "assistant-chat",
    ASSISTANT_CHAT_RATE_LIMIT
  );
  if (!rateLimit.allowed) {
    return Response.json(
      { error: "Too many requests", retry_after: rateLimit.retryAfter },
      {
        status: 429,
        headers: { "Retry-After": String(rateLimit.retryAfter) },
      }
    );
  }

  let body: AssistantChatRequest;
  try {
    const parsed: unknown = await request.json();
    // Non-object body (null, string…): refused here rather than crashing further down.
    if (!parsed || typeof parsed !== "object") throw new Error("not an object");
    body = parsed as AssistantChatRequest;
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }

  // Coerced root fields: Wacky types should neither crash nor terminate
  // in a query. A uuid is 36 characters long — beyond 100, forged body.
  // A message past MAX_INLINE_MESSAGE_CHARS becomes a text attachment below
  // (MIN-916); otherwise sanitizeAssistantMessageContent cuts it with a marker.
  const projectId =
    typeof body.projectId === "string" && body.projectId ? body.projectId : undefined;
  const conversationId =
    typeof body.conversationId === "string" && body.conversationId
      ? body.conversationId
      : undefined;
  const newConversationId = body.newConversationId;
  if (newConversationId !== undefined &&
      (typeof newConversationId !== "string" || !NUMO_UUID.test(newConversationId) || conversationId)) {
    return Response.json({ error: "Invalid new conversation identity" }, { status: 400 });
  }
  if ((projectId?.length ?? 0) > 100 || (conversationId?.length ?? 0) > 100) {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }
  if (body.model !== undefined && body.model !== null &&
    (typeof body.model !== "string" || body.model.length > 300)) {
    return Response.json({ error: "Invalid model" }, { status: 400 });
  }
  if (body.provider !== undefined && body.provider !== null &&
    (typeof body.provider !== "string" || !/^[a-z0-9_-]{1,64}$/.test(body.provider))) {
    return Response.json({ error: "Invalid provider" }, { status: 400 });
  }
  if (body.reasoningLevel !== undefined && body.reasoningLevel !== null &&
    !isReasoningLevel(body.reasoningLevel)) {
    return Response.json({ error: "Invalid reasoning level" }, { status: 400 });
  }
  const message = typeof body.message === "string" ? body.message : "";
  let pageContext = parsePageContext(body.pageContext);
  if (body.pageContext && typeof body.pageContext === "object" && "documentation" in body.pageContext && !pageContext?.documentation) {
    return Response.json({ error: "Invalid documentation context" }, { status: 400 });
  }
  if (pageContext?.documentation && (projectId || body.skills || body.skillPaths || body.attachments || body.mentions)) {
    return Response.json({ error: "Documentation help does not accept workspace context or actions" }, { status: 400 });
  }
  if (projectId && !pageContext?.projectId) pageContext = { ...pageContext, projectId };
  let mentions = parseMentions(body.mentions);
  const numoIntent = parseNumoIntent(body.intent);
  const skillSelections = parseSelectedSkills(body.skills, body.skillPaths, projectId);
  if (skillSelections === null) {
    return Response.json({ error: "Invalid repository skills" }, { status: 400 });
  }
  if (!message.trim()) {
    return Response.json({ error: "message is required" }, { status: 400 });
  }
  let sanitizedUserMessage = sanitizeAssistantMessageContent(message);
  const rawRequestId = (body as AssistantChatRequest & { requestId?: unknown }).requestId;
  const requestId = typeof rawRequestId === "string" && NUMO_UUID.test(rawRequestId)
    ? rawRequestId
    : randomUUID();
  const timing = (phase: string) => console.info("[numo-chat] timing", {
    requestId, phase, elapsedMs: Math.round(performance.now() - requestStartedAt),
  });
  timing("authorized");
  const requestConversationId = conversationId ?? newConversationId;
  // Resolve conversation ownership before any unrelated Numo configuration or
  // context work. The ownership read is an RLS read keyed by the caller; it runs
  // beside the stopped-turn read, whose outcome still answers first.
  let convId = conversationId;
  const ownershipRead = convId
    ? Promise.resolve(supabase
        .from("conversations")
        .select("id, provider, model, reasoning_level")
        .eq("id", convId)
        .eq("user_id", user.id)
        .single())
    : null;
  if (requestConversationId) {
    const { data: stopped, error } = await getServiceClient().from("numo_assistant_turns")
      .select("id").eq("conversation_id", requestConversationId)
      .eq("user_id", user.id).eq("request_id", requestId)
      .eq("status", "stopped").maybeSingle();
    if (error) return Response.json({ error: "Unable to read Numo request authority" }, { status: 503 });
    if (stopped) return settledTurnResponse(requestConversationId, stopped.id as string, "stopped");
  }

  let existingConversation: {
    id: string;
    provider?: string | null;
    model?: string | null;
    reasoning_level?: string | null;
  } | null = null;
  if (ownershipRead) {
    const { data, error } = await ownershipRead;
    if (error || !data) {
      return Response.json({ error: "Conversation not found" }, { status: 404 });
    }
    existingConversation = data as {
      id: string;
      provider?: string | null;
      model?: string | null;
      reasoning_level?: string | null;
    };
  }

  // Plan usage budget (MIN-72) — pre-flight before a new Numo LLM call.
  try {
    if (pageContext?.documentation) await ensureUsageBudget(user.id);
    else await ensureUsageBudget(user.id, "assistant", "assistant_model");
    timing("budget_checked");
  } catch (err) {
    if (isPlanLimitError(err)) return planLimitResponse(err);
    throw err;
  }

  // Shell attachments: the client uploaded them under its own chat/ prefix;
  // the descriptors ride the request and live on the message's metadata.
  // FILES only — the shell has no link composer, and a chat attachment has no
  // DB row to carry a link's url anyway.
  const parsedResources = parseResourcesInput(
    body.attachments,
    `chat/${user.id}/`,
    MAX_CHAT_ATTACHMENTS,
  );
  if (parsedResources === null) {
    return Response.json({ error: "Invalid attachments" }, { status: 400 });
  }
  // A pasted text keeps its flag on the message (MIN-916), so its chip reads
  // "Pasted text" rather than the generated file name. Only the boolean is
  // taken from the raw descriptor, matched by its validated path.
  const pastedPaths = new Set<string>();
  for (const raw of Array.isArray(body.attachments) ? body.attachments as unknown[] : []) {
    const item = raw && typeof raw === "object" ? raw as Record<string, unknown> : {};
    if (item.pasted === true && typeof item.storage_path === "string") {
      pastedPaths.add(item.storage_path.trim());
    }
  }
  const attachments = parsedResources
    .filter((a): a is AttachmentInput => a.kind !== "link")
    .map((a) => pastedPaths.has(a.storage_path) ? { ...a, pasted: true } : a);

  const service = getServiceClient();
  const routineContinuation = convId
    ? await routineContinuationForConversation(convId, user.id)
    : null;
  const effectiveProjectId = routineContinuation?.routine.project_id ?? projectId;

  // Help follows the guide locale; other conversations use the app locale.
  // Resolved BEFORE the stream starts — next-intl needs the request context.
  const locale = supportedLocaleForTag(pageContext?.documentation?.locale) ?? await getLocale();
  // Same for error messages: the translator is captured here then called
  // from the stream, where the request context is no longer available.
  const tApi = await getTranslations({ locale, namespace: "ApiErrors" });

  // A long message (pasted logs, a document) is kept whole as a text file of
  // the conversation rather than cut (MIN-916). The composer already does this
  // for a paste; this covers every other client. Help conversations take no
  // files, so their message stays truncated with its marker.
  if (!pageContext?.documentation) {
    const tAssistant = await getTranslations({ locale, namespace: "Assistant" });
    const stamp = pastedTextStamp(new Date(),
      typeof body.timezone === "string" && body.timezone.length <= 64 ? body.timezone : undefined);
    const fileName = tAssistant("pastedTextFileName", { stamp });
    const converted = await longMessageAttachment(service, user.id, message, {
      fileName,
      note: tAssistant("pastedTextNote", { fileName }),
    });
    if (converted) {
      sanitizedUserMessage = converted.content;
      attachments.push({ ...converted.attachment, pasted: true });
    }
  }

  // Where Numo-created issues land without an explicit status — the user's
  // Account → Preferences choice (defaults to triage).
  const numoDefaultStatus = resolveNumoDefaultStatus(user.user_metadata);

  // Instance administration (MIN-829): an administrator's chat turn records
  // the session it was admitted from; the turn re-verifies it before offering
  // the admin tools. Public help and routine continuations never carry it.
  const adminSession = pageContext?.documentation || routineContinuation
    ? null
    : await adminGrantForRequest(user, auth.claims as Record<string, unknown> | undefined);

  // Fetch project (only when projectId is provided — project-scoped mode).
  // RLS does the access check: an invisible project reads as not found.
  if (projectId) {
    const { data } = await supabase
      .from("projects")
      .select("id")
      .eq("id", projectId)
      .is("deleted_at", null)
      .single();

    if (!data) {
      return Response.json({ error: "Project not found" }, { status: 404 });
    }
  }

  const validated = await validateMessageContext(supabase, pageContext, mentions);
  if (!validated) return Response.json({ error: "Some attached context is unavailable. Remove it or check your project access." }, { status: 404 });
  pageContext = validated.context;
  mentions = validated.mentions;

  const selectedSkills: RepositorySkill[] = [];
  try {
    for (const sourceProjectId of new Set(skillSelections.map((skill) => skill.projectId))) {
      // The repository loader uses service credentials: authorize its source first.
      const { data: sourceProject } = await supabase.from("projects").select("id")
        .eq("id", sourceProjectId).is("deleted_at", null).maybeSingle();
      if (!sourceProject) return Response.json({ error: "A selected skill's project is unavailable. Remove the skill or check your access." }, { status: 404 });
      const paths = skillSelections.filter((skill) => skill.projectId === sourceProjectId).map((skill) => skill.path);
      const loaded = await loadProjectRepositorySkills(sourceProjectId, paths);
      if (!loaded) return Response.json({ error: "One or more repository skills are no longer available" }, { status: 400 });
      selectedSkills.push(...loaded.map((skill) => ({ ...skill, projectId: sourceProjectId })));
    }
    if (selectedSkills.reduce((size, skill) => size + new TextEncoder().encode(skill.content).byteLength, 0) > MAX_SELECTED_SKILL_BYTES) {
      return Response.json({ error: "Selected skills are too large. Remove a skill and try again." }, { status: 400 });
    }
  } catch (error) {
    console.error("[repository-skills] selection failed:", (error as Error).message);
    return Response.json({ error: "Repository skills could not be loaded" }, { status: 502 });
  }

  // Resolve this before persisting a turn. On self-hosted instances without a
  // managed quota or a usable BYOK key, a failed request must not leave a
  // conversation stuck in the generating state. The selected values are
  // resolved before admission and then passed unchanged to the durable turn.
  let configuration;
  try {
    configuration = await resolveNumoTurnConfiguration({
      userId: user.id,
      ...(pageContext?.documentation ? { managedOnly: true } : {}),
      provider: pageContext?.documentation ? null : body.provider !== undefined ? body.provider : existingConversation?.provider,
      model: pageContext?.documentation ? null : body.model !== undefined ? body.model : existingConversation?.model,
      reasoningLevel: pageContext?.documentation ? null : body.reasoningLevel !== undefined
        ? body.reasoningLevel
        : existingConversation?.reasoning_level,
      // The Auto router reads the request, never the conversation (MIN-1097).
      routing: {
        signals: {
          text: sanitizedUserMessage,
          surface: routineContinuation ? "routine" : "chat",
          attachments: attachments.length + mentions.length + (pageContext ? 1 : 0),
          skills: selectedSkills.length,
        },
        projectId: effectiveProjectId ?? null,
      },
    });
    timing("configured");
  } catch (error) {
    if (isPlanLimitError(error)) return planLimitResponse(error);
    if (error instanceof ManagedAiUnavailableError) {
      return Response.json(
        { error: tApi("aiProviderUnavailable"), code: "ai_provider_unavailable" },
        { status: 503 },
      );
    }
    if (isNumoConversationConfigError(error)) {
      return numoConversationConfigErrorResponse(error, locale);
    }
    throw error;
  }

  // Summary of the title by a small model: launched without being expected (the sidebar has
  // already the truncated fallback), then waited before closing the flow — that's what
  // guarantees that it succeeds without delaying the first token of the response.
  let titleDone: Promise<void> | null = null;
  const titleController = new AbortController();
  // A title is read as text: each typed mention (MIN-872) as the name its
  // user sees, never the raw link.
  const [readerMessage, protectTitle] = await Promise.all([
    markdownForReader(user.id, sanitizedUserMessage),
    convId ? false : shouldProtectConversationTitle(service),
  ]);
  const titleText = mentionPlainText(readerMessage);
  let pendingTitle: { conversationId: string; fallback: string } | null = null;
  if (!convId) {
    const reservedConversationId = newConversationId ?? randomUUID();
    const title = fallbackShortTitle(titleText);
    const storedTitle = protectTitle
      ? await encodeConversationTitle(user.id, reservedConversationId, title)
      : title;
    let created;
    try {
      ({ created } = await ensureNumoRequestConversation({
        service, conversationId: reservedConversationId, userId: user.id,
        title: storedTitle, provider: configuration.persistedProvider, model: configuration.persistedModel,
        reasoningLevel: configuration.persistedReasoningLevel,
      }));
    } catch {
      return Response.json(
        { error: tApi("conversationCreateFailed") },
        { status: 500 }
      );
    }
    convId = reservedConversationId;
    if (created) pendingTitle = { conversationId: reservedConversationId, fallback: title };
    // Sent from under Numo's summary on Home (MIN-933): the summary opens the
    // new conversation as Numo's first message, so Numo answers in its
    // continuation. Only a version of this user's; a failure costs nothing
    // but that context.
    const homeBriefId = typeof body.homeBriefId === "string" && NUMO_UUID.test(body.homeBriefId)
      ? body.homeBriefId : null;
    if (created && homeBriefId && !pageContext?.documentation) {
      await openConversationWithHomeBrief(service, {
        userId: user.id, conversationId: reservedConversationId, briefId: homeBriefId,
      }).catch(() => console.error("[numo-home-brief] opening_failed"));
    }
  }
  const timezone =
    typeof body.timezone === "string" && body.timezone.length <= 64
      ? body.timezone
      : "";
  const finalConvId = convId!;
  const runId = newRunId();
  let turn;
  try {
    turn = await beginNumoTurn({
      conversationId: finalConvId,
      userId: user.id,
      requestId,
      runId,
      intent: {
        projectId: effectiveProjectId ?? null,
        locale,
        timezone,
        numoDefaultStatus,
        webSearchEnabled: true,
        memoryEnabled: resolveNumoMemoryEnabled(user.user_metadata),
        ...(adminSession ? { adminSession } : {}),
        ...(configuration.persistedProvider ? { provider: configuration.persistedProvider } : {}),
        ...(configuration.routing ? { routing: configuration.routing } : {}),
        ...(pageContext?.documentation ? { documentation: { articleId: pageContext.documentation.articleId,
          ...(pageContext.documentation.selfHosting ? { selfHosting: pageContext.documentation.selfHosting } : {}) } } : {}),
        ...(routineContinuation
          ? {
              routineId: routineContinuation.routine.id,
              routineOrigin: routineContinuation.occurrence.origin,
              routineProvenance: routineContinuation.occurrence.subject_id && routineContinuation.occurrence.subject_type && routineContinuation.occurrence.event_id ? { eventId: String(routineContinuation.occurrence.event_id), subjectId: routineContinuation.occurrence.subject_id, subjectType: routineContinuation.occurrence.subject_type, causeRoutineIds: routineContinuation.causeRoutineIds } : null,
              routineScheduledFor: routineContinuation.occurrence.scheduled_for,
              operationBudgetUsd: routineContinuation.remainingBudgetUsd,
              operationBudgetPercent:
                routineContinuation.routine.max_spend_percent,
            }
          : {}),
      },
      model: configuration.model,
      reasoningLevel: configuration.reasoningLevel,
      content: sanitizedUserMessage,
      context: pageContext,
      metadata: {
        ...(attachments.length > 0 ? { attachments } : {}),
        ...(mentions.length > 0 ? { mentions } : {}),
        ...(selectedSkills.length > 0 ? { skills: selectedSkills } : {}),
        ...(numoIntent ? { intent: numoIntent } : {}),
      },
    });
    timing("admitted");
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message.includes("conversation_busy")) {
      return Response.json(
        { error: "Conversation is still processing", code: "already_generating" },
        { status: 409 },
      );
    }
    console.error("Failed to begin Numo turn:", message);
    return Response.json({ error: tApi("messageSaveFailed") }, { status: 500 });
  }

  if (pendingTitle && turn.status !== "stopped") {
    const { conversationId: titleConversationId, fallback } = pendingTitle;
    titleDone = generateShortTitle({
      signal: titleController.signal,
      text: titleText,
      kind: "conversation",
      locale,
      usage: {
        feature: "numo_chat",
        userId: user.id,
        projectId,
        conversationId: titleConversationId,
        runId,
        numoTurnId: turn.id,
      },
    })
      .then(async (generated) => {
        if (titleController.signal.aborted || !generated || generated === fallback) return;
        const title = await shouldProtectConversationTitle(service)
          ? await encodeConversationTitle(user.id, titleConversationId, generated)
          : generated;
        await service
          .from("conversations")
          .update({ title })
          .eq("id", titleConversationId)
          .eq("user_id", user.id);
      })
      .catch((err) => {
        console.error("[numo-title] failed:", (err as Error).message);
      });
  }

  // The stream is a live projection. The execution service owns the durable
  // claim, checkpoints, tool ledger, and terminal state.
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const emitter = createSafeEmitter(controller, encoder);
      const forwardedMilestones = new Set<string>();
      const emit = emitter.emit.bind(emitter);
      emitter.emit = (event, data) => {
        if (["conversation_id", "reasoning_start", "content_delta", "done"].includes(event)
            && !forwardedMilestones.has(event)) {
          forwardedMilestones.add(event);
          timing(`first_${event}`);
        }
        emit(event, data);
      };
      // Identity is available at admission, before surface lookup, claiming,
      // history hydration or prompt preparation can delay the live response.
      emitter.emit("conversation_id", { conversationId: finalConvId, turnId: turn.id });
      try {
        const result = await executeNumoTurn({
          turnId: turn.id,
          readClient: supabase,
          liveEmitter: emitter,
          aiRuntime: configuration.runtime,
          deadlineAt: turnDeadlineAt,
        });
        let finalStatus = result.status === "not_claimed" ? turn.status : result.status;
        if (result.status === "not_claimed") {
          const { data: current } = await service.from("numo_assistant_turns")
            .select("status").eq("id", turn.id).maybeSingle();
          if (current?.status) finalStatus = current.status;
        }
        if (finalStatus === "stopped" || result.status === "not_claimed") titleController.abort();
        await titleDone;
        if (result.status === "not_claimed") {
          emitter.emit("conversation_id", { conversationId: finalConvId, turnId: turn.id });
          emitter.emit("done", { status: finalStatus });
          emitter.close();
        }
      } catch (err) {
        titleController.abort();
        const errorMessage = err instanceof Error ? err.message : tApi("unexpected");
        await titleDone;
        const { data: currentTurn } = await service
          .from("numo_assistant_turns")
          .select("status")
          .eq("id", turn.id)
          .maybeSingle();
        emitter.emit("error", {
          message: errorMessage,
          // Keep the browser reconciling from durable state even when the
          // status lookup fails with the same transient database outage.
          status: typeof currentTurn?.status === "string"
            ? currentTurn.status
            : turn.status,
        });
        emitter.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
      "X-Numo-Conversation-Id": finalConvId,
      "X-Numo-Turn-Id": turn.id,
    },
  });
}
