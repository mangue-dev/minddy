import type { ProjectAccess } from "@/lib/server/project-access";
import type { ToolContext, ToolExecution } from "./tools/context";
import { NUMO_TOOL_NAMES, type NUMO_TOOL_POLICY, type NumoToolName } from "./tool-policy";

/**
 * The server definition of a Numo tool: its schema, as the model reads it,
 * and the handler that runs it. Adding a tool takes one `defineNumoTool` in
 * `tools/` and one row in `tool-policy.ts`; the compiler refuses the build
 * while either is missing.
 *
 * - The policy row stays in `tool-policy.ts` because the thread display
 *   (`components/assistant/tool-call-display.tsx`) imports it, so it cannot
 *   share a module with server code.
 * - The order of `ASSISTANT_TOOLS` is the prefix a provider's prompt cache
 *   reuses: `numoToolRegistry` takes the order explicitly, and a tool it does
 *   not list follows in policy order.
 * - The dispatcher (`execute-tool.ts`) runs every gate, then looks the handler
 *   up here.
 */

export type AssistantToolDef<Name extends string = string> = {
  type: "function";
  function: {
    name: Name;
    description: string;
    parameters: {
      type: "object";
      properties: Record<string, unknown>;
      required?: string[];
    };
  };
};

type ToolArgs = Record<string, unknown>;
type ScopeOf<Name extends NumoToolName> = (typeof NUMO_TOOL_POLICY)[Name]["scope"];

/**
 * A handler takes the arguments the policy's scope resolves for it: a user
 * tool runs without a project, a project tool inside a resolved,
 * capability-gated project, and a tool that may also act for the user alone
 * gets null for both.
 */
export type NumoToolExecute<Name extends NumoToolName> =
  ScopeOf<Name> extends "project"
    ? (args: ToolArgs, ctx: ToolContext, projectId: string, access: ProjectAccess) => Promise<ToolExecution>
    : ScopeOf<Name> extends "project_or_personal"
      ? (args: ToolArgs, ctx: ToolContext, projectId: string | null, access: ProjectAccess | null) => Promise<ToolExecution>
      : (args: ToolArgs, ctx: ToolContext) => Promise<ToolExecution>;

export interface NumoTool<Name extends NumoToolName = NumoToolName> {
  name: Name;
  definition: AssistantToolDef<Name>;
  execute: NumoToolExecute<Name>;
}

export function defineNumoTool<const Name extends NumoToolName>(tool: NumoTool<Name>): NumoTool<Name> {
  return tool;
}

/** A handler as the dispatcher calls it, whatever its scope. */
export type ErasedNumoExecute = (
  args: ToolArgs,
  ctx: ToolContext,
  projectId: string | null,
  access: ProjectAccess | null,
) => Promise<ToolExecution>;

export interface NumoToolRegistry {
  /** Every handler, by name. */
  handlers: Record<NumoToolName, ErasedNumoExecute>;
  /** The definitions, in the order the model receives them. */
  definitions: AssistantToolDef<NumoToolName>[];
}

type Coverage<Tools extends readonly { name: string }[]> =
  [Exclude<NumoToolName, Tools[number]["name"]>] extends [never]
    ? unknown
    : { missingTools: Exclude<NumoToolName, Tools[number]["name"]> };

export function numoToolRegistry<const Tools extends readonly NumoTool[]>(
  tools: Tools & Coverage<Tools>,
  order: readonly NumoToolName[],
): NumoToolRegistry {
  const byName = new Map<NumoToolName, NumoTool>();
  for (const tool of tools as readonly NumoTool[]) {
    if (byName.has(tool.name)) throw new Error(`Numo tool defined twice: ${tool.name}`);
    byName.set(tool.name, tool);
  }
  const sequence = [...new Set([...order, ...NUMO_TOOL_NAMES])];
  return {
    handlers: Object.fromEntries(
      sequence.map((name) => [name, byName.get(name)!.execute as unknown as ErasedNumoExecute]),
    ) as Record<NumoToolName, ErasedNumoExecute>,
    definitions: sequence.map((name) => byName.get(name)!.definition),
  };
}
