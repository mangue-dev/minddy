import { describe, expect, it, vi } from "vitest";
import { createTranslator } from "next-intl";
import en from "@/messages/en.json";
import fr from "@/messages/fr.json";

// The request locale is French unless a call names another one.
vi.mock("next-intl/server", () => ({
  getTranslations: async (options: "ApiErrors" | { locale: "en" | "fr"; namespace: "ApiErrors" }) => {
    const locale = typeof options === "string" ? "fr" : options.locale;
    return createTranslator({ locale, messages: locale === "fr" ? fr : en, namespace: "ApiErrors" });
  },
}));

const { NumoConversationConfigError } = await import("./conversation-config");
const { numoConversationConfigErrorResponse } = await import("./conversation-config-response");

async function body(error: InstanceType<typeof NumoConversationConfigError>, locale?: "en") {
  const response = await numoConversationConfigErrorResponse(error, locale);
  return { status: response.status, json: (await response.json()) as { error: string; code: string } };
}

describe("numoConversationConfigErrorResponse", () => {
  it("answers in the request locale, not with the English log message", async () => {
    const error = new NumoConversationConfigError(
      "provider_unavailable",
      "The anthropic key is no longer available. Choose another provider.",
      422,
      { provider: "Anthropic" },
    );
    const { status, json } = await body(error);
    expect(status).toBe(422);
    expect(json.code).toBe("provider_unavailable");
    expect(json.error).toBe("Votre clé Anthropic n'est plus disponible. Choisissez un autre fournisseur.");
  });

  it("follows an explicit locale and fills the model name", async () => {
    const error = new NumoConversationConfigError("model_unavailable", "log text", 422, { model: "gpt-x" });
    const { json } = await body(error, "en");
    expect(json.error).toBe("The model “gpt-x” isn't available from this provider. Choose another model.");
  });

  it("keeps the status of the error", async () => {
    const error = new NumoConversationConfigError("model_catalog_unavailable", "log text", 503);
    const { status, json } = await body(error, "en");
    expect(status).toBe(503);
    expect(json.error).toBe("The model list couldn't be loaded. Try again in a moment.");
  });
});
