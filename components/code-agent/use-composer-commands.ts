"use client";

import { useMemo } from "react";
import { useTranslations } from "next-intl";
import { workflowGlyph } from "@/components/workflows/workflow-icon";
import type { ComposerCommand } from "@/lib/assistant-slash-options";
import type { CodeAgentCapabilities } from "@/lib/code-agent/capabilities";
import type { MessageKey } from "@/lib/i18n-keys";
import type { WorkflowUse } from "@/lib/workflow-prompt";
import { useBuiltinWorkflows, useProjectWorkflows } from "@/lib/workflows/use-workflows";

/** The kept built-ins (commands.ts), described in the reader's language whatever the CLI says. */
const BUILTIN_DESCRIPTIONS: Readonly<Record<string, MessageKey<"CodeAgent">>> = {
  compact: "commandCompact",
  init: "commandInit",
  review: "commandReview",
  "code-review": "commandCodeReview",
  "security-review": "commandSecurityReview",
};

/**
 * What the composer's "/" menu offers: the workflows of the project and of
 * minddy, attached to the message with `onWorkflow` (MIN-1284), then the
 * CLI's own commands (MIN-1205).
 */
export function useComposerCommands(
  capabilities: CodeAgentCapabilities | null | undefined,
  projectId: string | null,
  onWorkflow: (use: WorkflowUse) => void,
): ComposerCommand[] {
  const t = useTranslations("CodeAgent");
  const commands = capabilities?.commands;
  const builtin = useBuiltinWorkflows();
  const { workflows: own } = useProjectWorkflows(projectId);
  return useMemo(() => [
    ...[...own, ...builtin].map((workflow) => ({
      name: workflow.title,
      description: workflow.summary,
      icon: workflowGlyph(workflow.icon),
      onSelect: () => onWorkflow({ kind: "follow", id: workflow.id, title: workflow.title }),
    })),
    ...(commands ?? []).map((command) => {
      const key = BUILTIN_DESCRIPTIONS[command.name];
      return key ? { ...command, description: t(key) } : command;
    }),
  ], [commands, t, own, builtin, onWorkflow]);
}
