import type { CodeAgentCapabilities, CodeAgentCli } from "@/lib/code-agent/capabilities";
import type { CodeAnswer } from "@/lib/code-agent/desktop";
import type { CodeEventInput } from "@/lib/code-agent/events";
import type { CodeMcpServer } from "@/lib/code-agent/mcp-server";

/**
 * The interface every CLI adapter implements (MIN-1132). An adapter starts
 * its CLI through the CLI's rich protocol and translates everything the CLI
 * reports into the internal event format; the session manager numbers the
 * events and delivers them. Adding a CLI means writing one adapter.
 */

/** An event as an adapter emits it: the manager stamps `seq`, and `at` when it is missing. */
export type CodeAdapterEvent = CodeEventInput;

export interface CodeTurnOptions {
  model: string | null;
  effort: string | null;
}

export interface CodeAdapterStartOptions extends CodeTurnOptions {
  /** The folder the CLI works in. */
  cwd: string;
  /** The CLI's own session to continue. */
  resumeId: string | null;
  /** minddy's MCP server, given to this session only; null when it is out of reach. */
  mcp: CodeMcpServer | null;
  emit(event: CodeAdapterEvent): void;
  /** The CLI's process ended; the run accepts nothing more. */
  ended(): void;
}

export interface CodeAgentRun {
  /** Starts a turn with the person's message, in the model and effort chosen for it. */
  send(text: string, options: CodeTurnOptions): Promise<void>;
  /** Stops the running turn, keeping the session. */
  interrupt(): Promise<void>;
  /** Hands the person's answer to a question or an approval back to the CLI, as is. */
  respond(requestId: string, answer: CodeAnswer): Promise<void>;
  /** Ends the CLI's process. */
  close(): Promise<void>;
}

export interface CodeAgentAdapter {
  readonly cli: CodeAgentCli;
  /** What the CLI can do and its models, read from the CLI itself. */
  capabilities(cwd: string): Promise<CodeAgentCapabilities>;
  start(options: CodeAdapterStartOptions): Promise<CodeAgentRun>;
}
