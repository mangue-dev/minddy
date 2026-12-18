"use client";

import { useMemo } from "react";
import { useTranslations } from "next-intl";
import type { ComposerCommand } from "@/lib/assistant-slash-options";
import type { CodeAgentCapabilities } from "@/lib/code-agent/capabilities";
import type { MessageKey } from "@/lib/i18n-keys";

/** The kept built-ins (commands.ts), described in the reader's language whatever the CLI says. */
const BUILTIN_DESCRIPTIONS: Readonly<Record<string, MessageKey<"CodeAgent">>> = {
  compact: "commandCompact",
  init: "commandInit",
  review: "commandReview",
  "code-review": "commandCodeReview",
  "security-review": "commandSecurityReview",
};

/** The CLI's "/" commands for the composer (MIN-1205); undefined when the CLI lists none. */
export function useComposerCommands(capabilities: CodeAgentCapabilities | null | undefined): ComposerCommand[] | undefined {
  const t = useTranslations("CodeAgent");
  const commands = capabilities?.commands;
  return useMemo(() => {
    if (!commands?.length) return undefined;
    return commands.map((command) => {
      const key = BUILTIN_DESCRIPTIONS[command.name];
      return key ? { ...command, description: t(key) } : command;
    });
  }, [commands, t]);
}
