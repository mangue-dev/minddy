/**
 * What a CLI adapter declares it can do (MIN-1132). The interface reads only
 * these capabilities, never the CLI's name: a control a CLI cannot honor is
 * not shown, and the model and thinking lists are the CLI's own.
 *
 * Client-safe.
 */

import type { CodeAgentCommand } from "./commands";

/**
 * The CLIs minddy can drive. The id is stored on each session, in a column
 * whose constraint lists them too: a new one comes with a migration.
 */
export const CODE_AGENT_CLIS = ["claude", "codex", "opencode", "antigravity", "copilot", "kimi", "acp"] as const;
export type CodeAgentCli = (typeof CODE_AGENT_CLIS)[number];

/** Product names, shown as they are in every locale. */
export const CODE_AGENT_CLI_LABELS: Readonly<Record<CodeAgentCli, string>> = {
  claude: "Claude Code",
  codex: "Codex",
  opencode: "OpenCode",
  antigravity: "Antigravity",
  copilot: "GitHub Copilot",
  kimi: "Kimi Code",
  // The agents a person adds themselves over the Agent Client Protocol; each also has the name they gave it.
  acp: "ACP",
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
  /** Tokens the model reads at most, when the CLI's model list says it (OpenCode). */
  contextWindow?: number;
  /** Set when the CLI serves several providers (OpenCode), to group the list. */
  provider?: { id: string; label: string };
  /**
   * The model also runs in the CLI's fast mode (Claude Code's fast mode,
   * Codex's "Fast" service tier): quicker answers, more usage.
   */
  fast?: boolean;
}

/**
 * The three permission modes the interface offers, whatever the CLI: each
 * CLI files its own modes under one of them, and the interface names a mode by
 * its kind, never by the CLI's own id.
 */
export const CODE_PERMISSION_KINDS = [
  /** The CLI asks before anything that only reads. */
  "ask",
  /** Routine actions run; the risky ones ask. */
  "auto",
  /** Everything runs without asking (Claude Code's "dangerously skip permissions"). */
  "full_access",
] as const;
export type CodePermissionKind = (typeof CODE_PERMISSION_KINDS)[number];

export function isCodePermissionKind(value: unknown): value is CodePermissionKind {
  return typeof value === "string" && (CODE_PERMISSION_KINDS as readonly string[]).includes(value);
}

export interface CodeAgentPermissionMode {
  /** The id the CLI takes and reports (`acceptEdits`, `full-access`). */
  id: string;
  kind: CodePermissionKind;
}

export interface CodeAgentCapabilities {
  models: CodeAgentModel[];
  /**
   * The CLI's permission modes, each filed under one of the three kinds.
   * Picking a kind switches to the first mode of that kind; the others are
   * modes the CLI may report, shown under their kind. Absent (an older desktop
   * app) or empty: the mode the CLI reports is shown, never changed.
   */
  permissionModes?: CodeAgentPermissionMode[];
  /**
   * A mode picked while a turn runs holds from the turn's next action. Absent
   * (an older desktop app) or false: it holds from the next turn.
   */
  livePermissionMode?: boolean;
  /**
   * Full access picked while a turn runs holds at once, although the other
   * modes wait for the next turn (Codex). Absent: `livePermissionMode` says all.
   */
  liveFullAccess?: boolean;
  /** The mode a new session starts in, when the CLI says before one starts. */
  defaultPermissionMode?: string | null;
  /** The model the CLI uses when none is chosen; null when it does not say. */
  defaultModel: string | null;
  /** A running turn can be stopped without ending the session. */
  interrupt: boolean;
  /**
   * A command left in the background can be stopped on its own (MIN-1334).
   * Absent (an older desktop app) or false: the chat offers no button for it.
   */
  stopCommand?: boolean;
  /** A saved conversation can be continued from the CLI's own session. */
  resume: boolean;
  /**
   * A conversation goes on with another of the CLI's accounts, from its next
   * turn (MIN-1280). Codex cannot: the reasoning it keeps opens only for the
   * organization it was written for. Absent (an older desktop app) or false.
   */
  switchAccount?: boolean;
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
  /**
   * The "/" commands worth offering in the composer (commands.ts): the
   * CLI's kept built-ins, then the person's own commands and skills.
   * Absent (an older desktop app): no menu, a typed command still goes.
   */
  commands?: CodeAgentCommand[];
}

/** The declared mode a CLI reports or takes under `id`; null when it declares none such. */
export function codePermissionModeOf(capabilities: Pick<CodeAgentCapabilities, "permissionModes"> | null | undefined,
  id: string | null | undefined): CodeAgentPermissionMode | null {
  if (!id) return null;
  return capabilities?.permissionModes?.find((mode) => mode.id === id) ?? null;
}

/** The mode picking a kind switches to: the first the CLI files under it. */
export function codePermissionModeForKind(capabilities: Pick<CodeAgentCapabilities, "permissionModes"> | null | undefined,
  kind: CodePermissionKind): CodeAgentPermissionMode | null {
  return capabilities?.permissionModes?.find((mode) => mode.kind === kind) ?? null;
}

/** Whether the person can change the mode of a session of this CLI. */
export function canChangeCodePermissionMode(capabilities: Pick<CodeAgentCapabilities, "permissionModes"> | null | undefined): boolean {
  return (capabilities?.permissionModes?.length ?? 0) > 0;
}

/**
 * Whether a turn runs in the CLI's fast mode: asked for, and offered by the
 * model in use (the chosen one, else the CLI's default). A model without it
 * leaves the choice kept for the next one.
 */
export function codeFastFor(capabilities: Pick<CodeAgentCapabilities, "models" | "defaultModel"> | null | undefined,
  modelId: string | null, fast: boolean | null | undefined): boolean {
  if (fast !== true || !capabilities) return false;
  const id = modelId ?? capabilities.defaultModel;
  return capabilities.models.some((model) => (model.id === id || model.resolvedId === id) && model.fast === true);
}

/** Whether a model and thinking level are among what the CLI declared. */
export function isDeclaredCodeModel(capabilities: Pick<CodeAgentCapabilities, "models">,
  modelId: string, effort?: string | null): boolean {
  const model = capabilities.models.find((candidate) => candidate.id === modelId);
  if (!model) return false;
  return effort == null || model.efforts.includes(effort);
}
