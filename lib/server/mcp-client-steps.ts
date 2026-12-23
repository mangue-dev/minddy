import "server-only";
import { getTranslations } from "next-intl/server";
import type { Locale } from "@/i18n/config";
import type { McpAgent } from "@/lib/mcp-agents";
import type { McpClientPage } from "@/lib/mcp-client-pages";

/**
 * The three steps of a client's setup: its artifact, its own gesture, the
 * sign-in. Read by `/mcp`, by each client page and by their Markdown export.
 */
export async function mcpSetupSteps(client: McpAgent, page: Pick<McpClientPage, "namespace">, locale: Locale) {
  const [t, tp] = await Promise.all([
    getTranslations({ locale, namespace: "Mcp" }),
    getTranslations({ locale, namespace: page.namespace }),
  ]);
  return [
    { title: t(`start_${client.kind}`), body: tp("step1_body") },
    { title: tp("step2_title"), body: tp("step2_body") },
    { title: t("signIn_title"), body: t("signIn_body") },
  ];
}
