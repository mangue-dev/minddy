import type { NextRequest } from "next/server";
import { getServiceClient } from "@/lib/supabase-service";
import { getAuthedUser } from "@/lib/server/api-auth";
import { getNumoConversation, getNumoConversationConfig, getNumoConversationDetail, NUMO_UUID, validNumoPatch } from "@/lib/server/numo/conversations";
import { encodeConversationTitle, shouldProtectConversationTitle } from
  "@/lib/server/numo/conversation-title-content";
import {
  assertNumoChoiceAllowed,
  isNumoConversationConfigError,
  resolveNumoTurnConfiguration,
} from "@/lib/server/assistant/conversation-config";
import { isPlanLimitError, planLimitResponse } from "@/lib/server/plan-limit-error";
import { numoConversationConfigErrorResponse } from "@/lib/server/assistant/conversation-config-response";
import { getTranslations } from "next-intl/server";

type Context = { params: Promise<{ id: string }> };
export async function GET(request: NextRequest, { params }: Context) {
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;
  const { id } = await params;
  if (!NUMO_UUID.test(id)) return Response.json({ error: "Invalid conversation ID" }, { status: 400 });
  try {
    const detail = await getNumoConversationDetail(auth.supabase, id, auth.user.id);
    return detail ? Response.json(detail) : Response.json({ error: "Not found" }, { status: 404 });
  } catch {
    return Response.json({ error: "Unable to read conversation" }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest, { params }: Context) {
  const auth = await getAuthedUser(request);
  if (!auth.ok) return auth.response;
  const { id } = await params;
  let patch: unknown;
  try { patch = await request.json(); } catch { patch = null; }
  if (!NUMO_UUID.test(id) || !validNumoPatch(patch)) {
    return Response.json({ error: "Invalid conversation update" }, { status: 400 });
  }
  const hasConfigPatch = Object.hasOwn(patch, "provider") || Object.hasOwn(patch, "model")
    || Object.hasOwn(patch, "reasoningLevel");
  if (hasConfigPatch) {
    try {
      const config = await getNumoConversationConfig(auth.supabase, id);
      if (!config) {
        return Response.json(
          { error: "Conversation configuration is only available for assistant conversations" },
          { status: 400 },
        );
      }
      const configuration = await resolveNumoTurnConfiguration({
        userId: auth.user.id,
        provider: Object.hasOwn(patch, "provider") ? patch.provider : config.provider,
        model: Object.hasOwn(patch, "model") ? patch.model : config.model,
        reasoningLevel: Object.hasOwn(patch, "reasoningLevel")
          ? patch.reasoningLevel
          : config.reasoningLevel,
        catalogOnly: true,
      });
      // Only the values this request sends are refused: a choice stored
      // before MIN-954 is ignored, not an error.
      assertNumoChoiceAllowed(configuration, {
        model: Object.hasOwn(patch, "model") ? patch.model : null,
        reasoningLevel: Object.hasOwn(patch, "reasoningLevel") ? patch.reasoningLevel : null,
      });
    } catch (error) {
      if (isPlanLimitError(error)) return planLimitResponse(error);
      if (isNumoConversationConfigError(error)) {
        return numoConversationConfigErrorResponse(error);
      }
      const t = await getTranslations("ApiErrors");
      return Response.json({ error: t("numoConfigCheckFailed") }, { status: 503 });
    }
  }
  const service = getServiceClient();
  let storedPatch = patch;
  if (Object.hasOwn(patch, "title")) {
    try {
      const conversation = await getNumoConversation(auth.supabase, id);
      if (!conversation) return Response.json({ error: "Not found" }, { status: 404 });
      if (await shouldProtectConversationTitle(service)) {
        const title = typeof patch.title === "string"
          ? patch.title.trim() || null : null;
        storedPatch = { ...patch,
          title: await encodeConversationTitle(auth.user.id,
            conversation.legacy_id, title) };
      }
    } catch {
      return Response.json({ error: "Unable to protect conversation title" },
        { status: 503 });
    }
  }
  const { error } = await service.rpc("update_numo_conversation", { p_id: id, p_actor: auth.user.id, p_patch: storedPatch });
  if (error) return Response.json({ error: error.code === "P0002" ? "Not found" : "Unable to update conversation" },
    { status: error.code === "P0002" ? 404 : 500 });
  return new Response(null, { status: 204 });
}
