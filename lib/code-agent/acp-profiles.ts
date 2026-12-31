import type { AcpSettings } from "./acp-settings";
import type { CodeAgentCli, CodeAgentPermissionMode, CodePermissionKind } from "./capabilities";

/**
 * What sets each ACP agent apart (MIN-1281). The protocol says how to talk to
 * an agent, not how to start it, which of its modes ask before they act, or
 * how to delete a conversation: that is all a profile holds. An agent of the
 * person's own has the plain one, which assumes nothing.
 *
 * The desktop shell bundles this file: no zod.
 */

export const ACP_CLIS = ["antigravity", "copilot", "kimi", "acp"] as const satisfies readonly CodeAgentCli[];
export type AcpCli = (typeof ACP_CLIS)[number];

export function isAcpCli(cli: CodeAgentCli): cli is AcpCli {
  return (ACP_CLIS as readonly string[]).includes(cli);
}

/** Values of the agent's own settings, by category or id. A value starting with "#" is the end of a longer one. */
type AcpSettingValues = Readonly<Record<string, string>>;

export interface AcpMode {
  id: string;
  kind: CodePermissionKind;
  /** What the agent is set to. In full access minddy also allows whatever it still asks. */
  set: AcpSettingValues;
  /** Other states of the agent that amount to this mode, when it starts in one. */
  also?: readonly AcpSettingValues[];
}

export interface AcpProfile {
  cli: AcpCli;
  /** The arguments that make its command speak ACP on its standard streams. */
  args: readonly string[];
  modes: readonly AcpMode[];
  /** It names the model's messages, so one without a name is a notice of its CLI. */
  namesMessages?: boolean;
  /** A second `session/prompt` joins the running turn. The other agents say in `initialize` that they take `_session/steering`. */
  steersByPrompt?: boolean;
  /** `usage` in a prompt's answer counts that turn alone. The protocol lets it count the whole session. */
  usageByTurn?: boolean;
  /** The calls of its sub-agents are marked as theirs, or its sub-agents are at least told apart. */
  subagents?: boolean;
  /** The fields that add minddy's instructions to its system prompt. */
  systemPrompt?(instructions: string): Record<string, unknown>;
  /** The sign-in that takes a key from the environment, tried when the agent says it is signed out. */
  keyAuthMethod?: string;
  /** The arguments that delete a saved conversation, for one whose ACP server has no request for it. */
  deleteArgs?(nativeSessionId: string): string[];
  /** The folder of the person's home where it keeps more of each conversation, by its id, which deleting one leaves there. */
  leftoverFolder?: string;
}

export const ACP_FULL_ACCESS = "full-access";

/** Its own default mode already edits the working folder without asking, so there is no mode that asks first. */
const antigravity: AcpProfile = {
  cli: "antigravity",
  args: ["acp"],
  modes: [
    { id: "auto", kind: "auto", set: { mode: "accept-edits" }, also: [{ mode: "default" }, { mode: "auto" }] },
    { id: ACP_FULL_ACCESS, kind: "full_access", set: { mode: "accept-edits" } },
  ],
  steersByPrompt: true,
  usageByTurn: true,
  keyAuthMethod: "gemini-api-key",
  systemPrompt: (instructions) => ({ _meta: { antigravity: { systemPrompt: { append: instructions } } } }),
  deleteArgs: (nativeSessionId) => ["conversations", "clean", "--yes", nativeSessionId],
  // The transcript, the plans and the files sent to it.
  leftoverFolder: ".gemini/antigravity-cli/brain",
};

const copilot: AcpProfile = {
  cli: "copilot",
  args: ["--acp", "--stdio"],
  modes: [
    { id: "ask", kind: "ask", set: { mode: "#agent", allow_all: "off" } },
    { id: "auto", kind: "auto", set: { mode: "#agent", allow_all: "auto" } },
    { id: ACP_FULL_ACCESS, kind: "full_access", set: { mode: "#agent", allow_all: "off" }, also: [{ allow_all: "on" }] },
  ],
  namesMessages: true,
  subagents: true,
};

const kimi: AcpProfile = {
  cli: "kimi",
  args: ["acp"],
  modes: [
    { id: "ask", kind: "ask", set: { mode: "default" } },
    { id: "auto", kind: "auto", set: { mode: "yolo" } },
    { id: ACP_FULL_ACCESS, kind: "full_access", set: { mode: "yolo" }, also: [{ mode: "auto" }] },
  ],
  subagents: true,
};

/**
 * An agent minddy knows nothing of. The mode it starts in is the person's own
 * choice in its settings: minddy names it Auto, since it cannot promise that
 * it asks before every change.
 */
const custom: AcpProfile = {
  cli: "acp",
  args: [],
  modes: [
    { id: "auto", kind: "auto", set: {} },
    { id: ACP_FULL_ACCESS, kind: "full_access", set: {} },
  ],
};

export const ACP_PROFILES: Readonly<Record<AcpCli, AcpProfile>> = { antigravity, copilot, kimi, acp: custom };

/** The value of a setting a mode stands for; null when this version of the agent does not offer it. */
function valueIn(settings: AcpSettings, name: string, wanted: string): string | null {
  return settings.of(name)?.values.find(({ value }) => value === wanted || (wanted.startsWith("#") && value.endsWith(wanted)))?.value ?? null;
}

/** The changes that put the agent in a mode, or null when it cannot be. */
export function acpModeChanges(mode: AcpMode, settings: AcpSettings): Array<{ setting: string; value: string }> | null {
  const changes: Array<{ setting: string; value: string }> = [];
  for (const [setting, wanted] of Object.entries(mode.set)) {
    const value = valueIn(settings, setting, wanted);
    if (value === null) return null;
    if (settings.of(setting)?.current !== value) changes.push({ setting, value });
  }
  return changes;
}

/** The modes this version of the agent, and this account, really offer. */
export function acpPermissionModes(profile: AcpProfile, settings: AcpSettings): CodeAgentPermissionMode[] {
  return profile.modes.filter((mode) => acpModeChanges(mode, settings) !== null).map(({ id, kind }) => ({ id, kind }));
}

/** The mode the agent's own settings amount to. The state minddy uses for full access is another mode's as well: it reads as that one. */
export function acpModeNow(profile: AcpProfile, settings: AcpSettings): string | null {
  const holds = (values: AcpSettingValues) => Object.entries(values).every(([setting, wanted]) =>
    settings.of(setting)?.current !== null && settings.of(setting)?.current === valueIn(settings, setting, wanted));
  const states = profile.modes.flatMap((mode) => [
    ...(mode.kind === "full_access" ? [] : [{ mode, values: mode.set }]),
    ...(mode.also ?? []).map((values) => ({ mode, values })),
  ]);
  return states.find(({ values }) => holds(values))?.mode.id ?? null;
}
