import type { NextRequest } from "next/server";
import { randomUUID } from "node:crypto";
import { getAuthedUser } from "@/lib/server/api-auth";
import {
  getNumoConversation,
  getNumoConversationConfig,
  listNumoConversations,
  MAX_NUMO_CONVERSATIONS_PAGE_SIZE,
  NUMO_CONVERSATIONS_PAGE_SIZE,
  NUMO_UUID,
} from "@/lib/server/numo/conversations";
import { isReasoningLevel } from "@/lib/agent-reasoning";
import {
  isNumoConversationConfigError,
  resolveNumoTurnConfiguration,
  assertNumoChoiceAllowed,
} from "@/lib/server/assistant/conversation-config";
import { isPlanLimitError, planLimitResponse } from "@/lib/server/plan-limit-error";
import { numoConversationConfigErrorResponse } from "@/lib/server/assistant/conversation-config-response";
import { getTranslations } from "next-intl/server";
import { encodeConversationTitle, shouldProtectConversationTitle } from
  "@/lib/server/numo/conversation-title-content";
import { aiConsentRefusal } from "@/lib/server/ai-consent";

export async function GET(request: NextRequest) {
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;
  const projectId = request.nextUrl.searchParams.get("projectId");
  if (projectId && !NUMO_UUID.test(projectId)) return Response.json({ error: "Invalid project ID" }, { status: 400 });
  const requestedLimit = request.nextUrl.searchParams.get("limit");
  const limit = requestedLimit === null ? NUMO_CONVERSATIONS_PAGE_SIZE : Number(requestedLimit);
  if (!Number.isInteger(limit) || limit < 1 || limit > MAX_NUMO_CONVERSATIONS_PAGE_SIZE) {
    return Response.json({ error: "Invalid conversation limit" }, { status: 400 });
  }
  try {
    return Response.json(await listNumoConversations(auth.supabase, projectId, limit));
  } catch {
    return Response.json({ error: "Unable to read conversations" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  // The mobile app asks before any AI work (MIN-907, guideline 5.1.2(i)).
  const consentRefusal = await aiConsentRefusal();
  if (consentRefusal) return consentRefusal;
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;
  let body: { title?: string | null; projectId?: string | null; provider?: string | null; model?: string | null; reasoningLevel?: string | null };
  try {
    body = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body)
      || Object.keys(body).some((key) => !["title", "projectId", "provider", "model", "reasoningLevel"].includes(key))
      || (body.provider != null && (typeof body.provider !== "string" || !/^[a-z0-9_-]{1,64}$/.test(body.provider)))
      || (body.title != null && (typeof body.title !== "string" || body.title.length > 200))
      || (body.projectId != null && (typeof body.projectId !== "string" || !NUMO_UUID.test(body.projectId)))
      || (body.model != null && (typeof body.model !== "string" || body.model.length > 300))
      || (body.reasoningLevel != null && !isReasoningLevel(body.reasoningLevel))) throw new Error();
  } catch {
    return Response.json({ error: "Invalid conversation" }, { status: 400 });
  }
  let configuration;
  if (Object.hasOwn(body, "provider") || Object.hasOwn(body, "model") || Object.hasOwn(body, "reasoningLevel")) {
    try {
      configuration = await resolveNumoTurnConfiguration({
        userId: auth.user.id,
        provider: body.provider,
        model: body.model,
        reasoningLevel: body.reasoningLevel,
        catalogOnly: true,
      });
      assertNumoChoiceAllowed(configuration, body);
    } catch (error) {
      if (isPlanLimitError(error)) return planLimitResponse(error);
      if (isNumoConversationConfigError(error)) {
        return numoConversationConfigErrorResponse(error);
      }
      const t = await getTranslations("ApiErrors");
      return Response.json({ error: t("numoConfigCheckFailed") }, { status: 503 });
    }
  }
  if (body.projectId) {
    const { data, error } = await auth.supabase.from("projects").select("id")
      .eq("id", body.projectId).is("deleted_at", null).maybeSingle();
    if (error) return Response.json({ error: "Unable to read project" }, { status: 500 });
    if (!data) return Response.json({ error: "Project not found" }, { status: 404 });
  }
  const id = randomUUID();
  const title = body.title?.trim() || null;
  const storedTitle = await shouldProtectConversationTitle()
    ? await encodeConversationTitle(auth.user.id, id, title) : title;
  const { data, error } = await auth.supabase.from("conversations").insert({
    id, user_id: auth.user.id, title: storedTitle, project_id: body.projectId ?? null,
    ...(configuration?.persistedProvider ? { provider: configuration.persistedProvider } : {}),
    ...(configuration?.persistedModel !== null && configuration?.persistedModel !== undefined
      ? { model: configuration.persistedModel }
      : {}),
    ...(configuration?.persistedReasoningLevel !== null && configuration?.persistedReasoningLevel !== undefined
      ? { reasoning_level: configuration.persistedReasoningLevel }
      : {}),
  }).select("id").single();
  if (error || !data) return Response.json({ error: "Unable to create conversation" }, { status: 500 });
  try {
    const [conversation, config] = await Promise.all([
      getNumoConversation(auth.supabase, data.id),
      getNumoConversationConfig(auth.supabase, data.id),
    ]);
    return Response.json(
      conversation && config
        ? { ...conversation, provider: config.provider, model: config.model, reasoning_level: config.reasoningLevel }
        : conversation,
      { status: 201 },
    );
  } catch {
    return Response.json({ error: "Unable to read conversation" }, { status: 500 });
  }
}
