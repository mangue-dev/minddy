import type { CodeAgentCapabilities, CodeAgentCli } from "@/lib/code-agent/capabilities";
import type { CodeAnswer } from "@/lib/code-agent/desktop";
import type { CodeEventInput } from "@/lib/code-agent/events";
import type { CodeCliFile } from "@/lib/code-agent/images";
import type { CodeMcpServer } from "@/lib/code-agent/mcp-server";
import type { CodeCliUsage } from "@/lib/code-agent/usage";

/**
 * The interface every CLI adapter implements (MIN-1132). An adapter starts
 * its CLI through the CLI's rich protocol and translates everything the CLI
 * reports into the internal event format; the session manager numbers the
 * events and delivers them. Adding a CLI means writing one adapter.
 */

/** An event as an adapter emits it: the manager stamps `seq`, and `at` when it is missing. */
export type CodeAdapterEvent = CodeEventInput;

export interface CodeModelOptions {
  model: string | null;
  effort: string | null;
  /**
   * The CLI's fast mode, only for a model that offers it. Absent on a turn:
   * the session keeps the mode it runs in.
   */
  fast?: boolean;
}

export interface CodeTurnOptions extends CodeModelOptions {
  /**
   * A mode the adapter declared in `permissionModes`, to switch to before the
   * turn when the session is in another; null leaves the session's as it is.
   */
  permissionMode: string | null;
}

export interface CodeAdapterStartOptions extends CodeModelOptions {
  /** The folder the CLI works in. */
  cwd: string;
  /** The CLI's own session to continue. */
  resumeId: string | null;
  /**
   * Another CLI session to copy, when there is none to continue: the run
   * starts in a session of its own that knows all that one says, which goes on
   * untouched, in the middle of a turn included (a side chat, MIN-1279). A
   * copy that fails refuses the start.
   */
  forkId?: string | null;
  /** The folder the files the person sends are saved in, which the CLI may read. */
  filesDir: string | null;
  /** minddy's MCP server, given to this session only; null when it is out of reach. */
  mcp: CodeMcpServer | null;
  /**
   * The session must reach no MCP server but `mcp`: none of the machine's own
   * servers, plugins or account connectors (a teammate's conversation on a
   * shared runner, MIN-1215). An adapter that cannot keep them out refuses to start.
   */
  mcpAlone?: boolean;
  /**
   * The folders whose own CLI settings (hooks, MCP servers, plugins,
   * permissions, environment) must not load, for they run commands before
   * anyone is asked: the working folder and its repository, on a runner whose
   * owner has not trusted them (repo-trust.ts, MIN-1275). Empty: they load as
   * in a terminal.
   */
  untrusted?: readonly string[];
  /**
   * With settings that load: whether they still may.
   * An adapter whose CLI loads a change while it runs asks before it does, and
   * keeps the change out when this says no; the manager starts the CLI again
   * before the next turn.
   */
  settingsHold?(): Promise<boolean>;
  /** What the agent is told about where it runs (agent-context.ts), added to its CLI's system prompt. */
  instructions: string | null;
  emit(event: CodeAdapterEvent): void;
  /** The CLI's process ended; the run accepts nothing more. */
  ended(): void;
}

export interface CodeAgentRun {
  /**
   * Starts a turn with the person's message, in the model, effort and
   * permission mode chosen for it. `text` already lists the files; the run
   * also hands them over in the form its CLI takes, when it takes one.
   */
  send(text: string, options: CodeTurnOptions, files: readonly CodeCliFile[]): Promise<void>;
  /**
   * Switches to a mode the adapter declared, a running turn included: from its
   * next action on. False when the CLI refused it, which the run reports as an
   * `error` event. Left out by an adapter whose CLI only takes one with a turn.
   */
  setPermissionMode?(mode: string): Promise<boolean>;
  /** Stops the running turn, keeping the session. */
  interrupt(): Promise<void>;
  /**
   * Stops one command the agent left in the background, by the id of the call
   * that started it; its end comes as a `background_command` event. False when
   * it no longer runs. Left out by an adapter whose CLI has no such commands.
   */
  stopCommand?(toolId: string): Promise<boolean>;
  /** Hands the person's answer to a question or an approval back to the CLI, as is. */
  respond(requestId: string, answer: CodeAnswer): Promise<void>;
  /**
   * Ends the CLI's process. `abrupt`: without letting it finish, for its last
   * words may run what the repository's settings say, which the machine's owner
   * no longer trusts.
   */
  close(abrupt?: boolean): Promise<void>;
}

export interface CodeAgentAdapter {
  readonly cli: CodeAgentCli;
  /** What the CLI can do and its models, read from the CLI itself; the folder's own settings only count when it is `trusted`. */
  capabilities(cwd: string, trusted: boolean): Promise<CodeAgentCapabilities>;
  /**
   * How much of the person's plan the CLI has used; null when it has no
   * plan with limits (an API key). A CLI that reports none leaves it out.
   */
  usage?(): Promise<CodeCliUsage | null>;
  start(options: CodeAdapterStartOptions): Promise<CodeAgentRun>;
}
