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
  /** The folder of the account it runs with (accounts.ts); null or absent: the CLI's own. */
  accountFolder?: string | null;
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
   * shared runner, MIN-1215). Those the repository itself declares may load. An
   * adapter that cannot keep them out refuses to start, but for an added agent
   * its owner shared knowing it (MIN-1281).
   */
  mcpAlone?: boolean;
  /**
   * The folders the CLI must take as trusted, for nobody is there to say so:
   * the working folder and its repository, on a runner (MIN-1345). A CLI
   * otherwise leaves out part of what a repository holds for it (Codex its
   * `.codex`, Claude Code its allowed commands) until it is accepted in a
   * terminal. Absent: the person's own answer in that terminal counts.
   */
  trustFolders?: readonly string[];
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
   *
   * `messageId`, a UUID, names the message in the `message_read` event the run
   * emits once the CLI gives it to its model (MIN-1406), when the CLI says so,
   * and in the `message_failed` one it emits when the CLI did not take it.
   * The manager works it out for a message that starts a turn.
   */
  send(text: string, options: CodeTurnOptions, files: readonly CodeCliFile[], messageId?: string): Promise<void>;
  /**
   * Switches to a mode the adapter declared, a running turn included: from its
   * next action on. False when the CLI refused it, which the run reports as an
   * `error` event; "next_turn" when this one only goes with the next turn.
   * Left out by an adapter whose CLI only takes one with a turn.
   */
  setPermissionMode?(mode: string): Promise<boolean | "next_turn">;
  /**
   * The mode in force: the one the CLI last took from the person, else the one
   * it started in. In full access, the manager allows what the CLI still asks.
   */
  permissionMode?(): string | null;
  /** Stops the running turn, keeping the session. */
  interrupt(): Promise<void>;
  /**
   * Stops one command the agent left in the background, by the id of the call
   * that started it; its end comes as a `background_command` event. False when
   * it no longer runs. Left out by an adapter whose CLI has no such commands.
   */
  stopCommand?(toolId: string): Promise<boolean>;
  /**
   * Moves what these calls started and the agent waits for, commands or
   * sub-agents, to the background, so that it reads the message waiting for it
   * (MIN-1406). They run on: a `background_command` event says so for a
   * command, the end of its call for a sub-agent. False when nothing could move
   * yet: the manager asks again. Rejects when the CLI will not do it.
   * Left out by an adapter whose CLI cannot.
   */
  backgroundCalls?(toolIds: readonly string[]): Promise<boolean>;
  /**
   * Whether the CLI will start a turn by itself later, at a time its agent
   * set: no event says so, and ending the process would cancel it. Left out
   * by an adapter whose CLI schedules nothing.
   */
  scheduled?(): boolean;
  /** Hands the person's answer to a question or an approval back to the CLI, as is. */
  respond(requestId: string, answer: CodeAnswer): Promise<void>;
  /** Ends the CLI's process. */
  close(): Promise<void>;
}

export interface CodeAgentAdapter {
  readonly cli: CodeAgentCli;
  /**
   * What the CLI can do and its models, read from the CLI itself in a folder,
   * whose own settings count. An account's plan may change its models.
   */
  capabilities(cwd: string, accountFolder?: string | null): Promise<CodeAgentCapabilities>;
  /**
   * How much of the person's plan the CLI has used; null when it has no
   * plan with limits (an API key). A CLI that reports none leaves it out.
   */
  usage?(accountFolder?: string | null): Promise<CodeCliUsage | null>;
  start(options: CodeAdapterStartOptions): Promise<CodeAgentRun>;
  /**
   * Deletes one of the CLI's saved sessions for good, with its sub-agents',
   * once no run uses it (MIN-1361). One already gone counts as deleted;
   * throws when it may still be there. Every account finds the same ones.
   */
  deleteSession(nativeSessionId: string): Promise<void>;
}
