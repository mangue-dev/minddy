import "server-only";

import { NextResponse } from "next/server";
import { getTranslations } from "next-intl/server";

import type { AiKeyMode } from "@/lib/server/ai-runtime";
import { ProviderRequestError } from "@/lib/server/ai-provider-errors";
import { isPlanLimitError, planLimitResponse } from "@/lib/server/plan-limit-error";

/**
 * Why a dictation pass failed, as a stable `code` beside a localized `error`
 * the dictation hooks show as is (MIN-1193). Every failure used to read
 * "Numo couldn't process the dictation", which told nobody what to do:
 * - `plan_limit` family: the usage budget (`planLimitResponse`, its own codes);
 * - `rate_limited`: the provider is throttling, a later take will pass;
 * - `model_unavailable`: the model of the account's own key no longer
 *   answers, and only its owner can change it. The shared AI's model falls
 *   back to its built-in one instead (`fetchAiChat`), so it never ends here;
 * - `failed`: anything else, with the generic message.
 */
export type DictationFailureCode = "rate_limited" | "model_unavailable" | "failed";

export async function dictationFailureResponse(
  error: unknown,
  keyMode: AiKeyMode | null,
): Promise<Response> {
  if (isPlanLimitError(error)) return planLimitResponse(error);
  const status = error instanceof ProviderRequestError ? error.status : null;
  if (status === 429) {
    const t = await getTranslations("ApiErrors");
    return NextResponse.json(
      { error: t("dictationRateLimited"), code: "rate_limited" satisfies DictationFailureCode },
      { status: 503 },
    );
  }
  if (status === 404 && keyMode === "byok") {
    const t = await getTranslations("ApiErrors");
    return NextResponse.json(
      { error: t("dictationModelUnavailable"), code: "model_unavailable" satisfies DictationFailureCode },
      { status: 502 },
    );
  }
  return NextResponse.json(
    { error: "Dictation processing failed", code: "failed" satisfies DictationFailureCode },
    { status: 502 },
  );
}
