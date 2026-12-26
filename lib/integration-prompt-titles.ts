import type { Locale } from "@/i18n/config";

/**
 * The first line of each integration prompt (lib/server/integration-prompt.ts),
 * apart from the rest so that a conversation can tell the prompt it was sent
 * (lib/minddy-prompt.ts). The French titles are what the French prompt says.
 */
export const INTEGRATION_PROMPT_TITLES: Record<Locale, Record<"board" | "api" | "issues", string>> = {
  en: {
    board: "Integrate minddy feedback into this application",
    api: "Integrate minddy feedback into this application (server-to-server API)",
    issues: "Send issues to minddy from this application",
  },
  fr: {
    board: "Intégrer le feedback minddy dans cette application",
    api: "Intégrer le feedback minddy dans cette application (API serveur-à-serveur)",
    issues: "Envoyer des tickets à minddy depuis cette application",
  },
  de: {
    board: "minddy-Feedback in diese Anwendung integrieren",
    api: "minddy-Feedback per Server-API integrieren",
    issues: "Tickets aus dieser Anwendung an minddy senden",
  },
  "pt-BR": {
    board: "Integrar o feedback do minddy a este aplicativo",
    api: "Integrar o feedback do minddy pela API do servidor",
    issues: "Enviar tarefas deste aplicativo para o minddy",
  },
  it: {
    board: "Integrare i feedback di minddy in questa applicazione",
    api: "Integrare i feedback di minddy tramite API server",
    issues: "Inviare ticket a minddy da questa applicazione",
  },
  es: {
    board: "Integrar los comentarios de minddy en esta aplicación",
    api: "Integrar los comentarios de minddy mediante la API del servidor",
    issues: "Enviar incidencias a minddy desde esta aplicación",
  },
};
