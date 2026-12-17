/**
 * What a CLI adapter declares it can do (MIN-1132). The interface reads only
 * these capabilities, never the CLI's name: a control a CLI cannot honor is
 * not shown, and the model and thinking lists are the CLI's own.
 *
 * Client-safe.
 */

/** The CLIs minddy can drive. The id is stored on each session. */
export const CODE_AGENT_CLIS = ["claude", "codex", "opencode"] as const;
export type CodeAgentCli = (typeof CODE_AGENT_CLIS)[number];

/** Product names, shown as they are in every locale. */
export const CODE_AGENT_CLI_LABELS: Readonly<Record<CodeAgentCli, string>> = {
  claude: "Claude Code",
  codex: "Codex",
  opencode: "OpenCode",
};

export function isCodeAgentCli(value: unknown): value is CodeAgentCli {
  return typeof value === "string" && (CODE_AGENT_CLIS as readonly string[]).includes(value);
}

export interface CodeAgentModel {
  /** The id the CLI takes back (`opus`, `gpt-6-luna`, `openrouter/z-ai/glm-5`). */
  id: string;
  label: string;
  /**
   * The full id an alias stands for (`opus` → `claude-opus-5-5`): turns report
   * the full id, and the label still applies to it.
   */
  resolvedId?: string;
  /** Thinking levels the model accepts, in the CLI's order; empty when it has none. */
  efforts: string[];
  defaultEffort?: string | null;
  /** Set when the CLI serves several providers (OpenCode), to group the list. */
  provider?: { id: string; label: string };
}

export interface CodeAgentCapabilities {
  models: CodeAgentModel[];
  /** The model the CLI uses when none is chosen; null when it does not say. */
  defaultModel: string | null;
  /** A running turn can be stopped without ending the session. */
  interrupt: boolean;
  /** A saved conversation can be continued from the CLI's own session. */
  resume: boolean;
  /** The CLI asks questions through a tool the chat answers. */
  questions: boolean;
  /** The CLI asks permission before running a tool. */
  approvals: boolean;
  /** Sub-agent work is linked to the sub-agent that did it. */
  subagents: boolean;
  /** Claude Code workflows are recognized as their own item. */
  workflows: boolean;
  /**
   * A message sent while a turn runs joins that turn, which takes it at its
   * next step. Absent (an older desktop app) or false: minddy stops the turn
   * and sends the message once it ended.
   */
  steer?: boolean;
}

/** A model's label, or its raw id when the CLI no longer declares it. */
export function codeModelLabel(capabilities: Pick<CodeAgentCapabilities, "models"> | null | undefined,
  modelId: string | null | undefined): string | null {
  if (!modelId) return null;
  return capabilities?.models.find((model) => model.id === modelId)?.label ??
    capabilities?.models.find((model) => model.resolvedId === modelId)?.label ?? modelId;
}

/** Whether a model and thinking level are among what the CLI declared. */
export function isDeclaredCodeModel(capabilities: Pick<CodeAgentCapabilities, "models">,
  modelId: string, effort?: string | null): boolean {
  const model = capabilities.models.find((candidate) => candidate.id === modelId);
  if (!model) return false;
  return effort == null || model.efforts.includes(effort);
}
