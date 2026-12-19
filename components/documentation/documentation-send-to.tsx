"use client";

import type { ComponentType } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowDown01Icon, Copy01Icon, SentIcon } from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import ClaudeColor from "@lobehub/icons/es/Claude/components/Color";
import MistralColor from "@lobehub/icons/es/Mistral/components/Color";
import OpenAI from "@lobehub/icons/es/OpenAI/components/Mono";
import PerplexityColor from "@lobehub/icons/es/Perplexity/components/Color";
import type { Locale } from "@/i18n/config";
import { documentationMarkdownPath } from "@/lib/documentation-delivery";
import {
  DOCUMENTATION_ASSISTANT_IDS, DOCUMENTATION_ASSISTANTS, documentationAssistantLink, documentationMarkdownUrl,
  type DocumentationAssistant,
} from "@/lib/documentation-send";

// Each logo from its own module, as in `ModelLogo`: the brand index would pull
// every variant, and the whole picker's logos have no place on a manual page.
const LOGOS: Record<DocumentationAssistant, ComponentType<{ size?: number; className?: string }>> = {
  claude: ClaudeColor,
  chatgpt: OpenAI,
  "le-chat": MistralColor,
  perplexity: PerplexityColor,
};

/**
 * "Send to" on a manual article (MIN-1219): opens the article in a web
 * assistant, or copies its Markdown as this instance serves it, for an agent
 * in a terminal or an assistant that can't reach the link.
 */
export function DocumentationSendTo({ articleId, locale }: { articleId: string; locale: Locale }) {
  const t = useTranslations("Documentation");
  const tCommon = useTranslations("Common");
  const prompt = t("sendToPrompt", { url: documentationMarkdownUrl(articleId, locale) });

  // The clipboard write starts in the click, with the text to come, as the
  // page "Copy page content" does: Safari refuses a write after an await.
  const copyMarkdown = () => {
    const markdown = fetch(documentationMarkdownPath(articleId, locale), { headers: { Accept: "text/markdown" } })
      .then(response => {
        if (!response.ok) throw new Error(String(response.status));
        return response.text();
      });
    let written: Promise<void>;
    if (typeof ClipboardItem === "undefined") written = markdown.then(text => navigator.clipboard.writeText(text));
    else {
      const blob = markdown.then(text => new Blob([text], { type: "text/plain" }));
      // The clipboard reports the failure through `written`: this one is handled there.
      blob.catch(() => {});
      written = navigator.clipboard.write([new ClipboardItem({ "text/plain": blob })]);
    }
    void written.then(() => toast.success(t("sendToCopied")), () => toast.error(tCommon("copyFailed")));
  };

  return <DropdownMenu>
    <DropdownMenuTrigger asChild>
      <Button variant="outline" size="sm">
        <HugeiconsIcon icon={SentIcon} className="size-4 shrink-0" aria-hidden />
        {t("sendTo")}
        <HugeiconsIcon icon={ArrowDown01Icon} className="size-4 shrink-0 text-muted-foreground" aria-hidden />
      </Button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="start" className="w-60">
      {DOCUMENTATION_ASSISTANT_IDS.map(id => {
        const Logo = LOGOS[id];
        return <DropdownMenuItem key={id} asChild>
          <a href={documentationAssistantLink(id, prompt)} target="_blank" rel="noopener noreferrer">
            <Logo size={16} className="pointer-events-none shrink-0" />
            {DOCUMENTATION_ASSISTANTS[id].label}
          </a>
        </DropdownMenuItem>;
      })}
      <DropdownMenuSeparator />
      <DropdownMenuItem onSelect={copyMarkdown}>
        <HugeiconsIcon icon={Copy01Icon} aria-hidden />
        {t("sendToCopyMarkdown")}
      </DropdownMenuItem>
    </DropdownMenuContent>
  </DropdownMenu>;
}
