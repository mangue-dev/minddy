import type { Locale } from "@/i18n/config";
import { OFFICIAL_DOCUMENTATION_ORIGIN } from "@/lib/documentation-core.mjs";
import { documentationMarkdownPath } from "@/lib/documentation-delivery";

/**
 * "Send to" on a manual article (MIN-1219): opens a web assistant with a
 * prompt that names the article's Markdown, so the assistant reads the whole
 * procedure and walks the reader through it.
 *
 * The prompt names the official manual, not the page's own origin: an
 * assistant fetches the link from its own servers, which reach
 * www.minddy.app but not a self-hosted or local instance. Copying the
 * Markdown (the menu's last item) covers what the link cannot, such as an
 * agent in a server's terminal.
 */

export type DocumentationAssistant = "claude" | "chatgpt" | "le-chat" | "perplexity";

interface AssistantSpec {
  label: string;
  link: (prompt: string) => string;
}

// encodeURIComponent, never URLSearchParams: a space travels as %20, which
// every one of these sites reads as a space in the prompt.
const query = (base: string, name: string, value: string) => `${base}${name}=${encodeURIComponent(value)}`;

export const DOCUMENTATION_ASSISTANTS: Record<DocumentationAssistant, AssistantSpec> = {
  claude: { label: "Claude", link: (prompt) => query("https://claude.ai/new?", "q", prompt) },
  // hints=search lets ChatGPT browse to the link instead of answering from memory.
  chatgpt: { label: "ChatGPT", link: (prompt) => query("https://chatgpt.com/?hints=search&", "q", prompt) },
  "le-chat": { label: "Le Chat", link: (prompt) => query("https://chat.mistral.ai/chat?", "q", prompt) },
  perplexity: { label: "Perplexity", link: (prompt) => query("https://www.perplexity.ai/search?", "q", prompt) },
};

export const DOCUMENTATION_ASSISTANT_IDS = Object.keys(DOCUMENTATION_ASSISTANTS) as DocumentationAssistant[];

/** The article's Markdown on the official manual, in the reader's language. */
export function documentationMarkdownUrl(id: string, locale: Locale): string {
  return OFFICIAL_DOCUMENTATION_ORIGIN + documentationMarkdownPath(id, locale);
}

export function documentationAssistantLink(assistant: DocumentationAssistant, prompt: string): string {
  return DOCUMENTATION_ASSISTANTS[assistant].link(prompt);
}
