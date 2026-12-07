import "server-only";

import { getTranslations } from "next-intl/server";

import type { Locale } from "@/i18n/config";
import type { MessageKey } from "@/lib/i18n-keys";

import type {
  NumoConversationConfigError,
  NumoConversationConfigErrorCode,
} from "./conversation-config";

/** code → ApiErrors key, so the message reaches the user in their locale. */
const CONFIG_ERROR_KEYS: Record<NumoConversationConfigErrorCode, MessageKey<"ApiErrors">> = {
  invalid_model: "numoInvalidModel",
  invalid_reasoning: "numoInvalidReasoning",
  model_unavailable: "numoModelUnavailable",
  model_catalog_unavailable: "numoModelCatalogUnavailable",
  provider_unavailable: "numoProviderUnavailable",
  invalid_provider: "numoInvalidProvider",
  reasoning_unsupported: "numoReasoningUnsupported",
  model_locked: "numoModelLocked",
};

/**
 * Localized `{ error, code }` response for a conversation choice. Request
 * context only; `locale` overrides the request's locale (the help chat
 * answers in the guide's language).
 */
export async function numoConversationConfigErrorResponse(
  error: NumoConversationConfigError,
  locale?: Locale,
): Promise<Response> {
  const t = locale
    ? await getTranslations({ locale, namespace: "ApiErrors" })
    : await getTranslations("ApiErrors");
  return Response.json(
    { error: t(CONFIG_ERROR_KEYS[error.code], error.params), code: error.code },
    { status: error.status },
  );
}
