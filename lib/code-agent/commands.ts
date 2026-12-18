/**
 * The "/" commands a code conversation offers (MIN-1205): the CLI's own,
 * minus what minddy already does elsewhere or what only makes sense in a
 * terminal. Each CLI lists them differently and runs them differently; this
 * module holds what they share.
 *
 * Client-safe. Imports no zod: the desktop bundle includes it.
 */

export interface CodeAgentCommand {
  /** Typed after the "/", as the CLI knows it (`compact`, `review`, `vercel:deploy`). */
  name: string;
  description: string;
  /** What the command takes after its name, when the CLI says (`[instructions]`). */
  argumentHint?: string;
}

/** A CLI may list hundreds: the person's skills and plugins come with it. */
export const CODE_COMMANDS_MAX = 500;
const DESCRIPTION_MAX = 300;

/**
 * Commands every CLI runs that are worth typing in minddy. The others are
 * left out: settings minddy shows on its own (model, effort, permissions,
 * MCP servers, context, tasks), session moves that would break the
 * conversation (clear, resume, rewind) and terminal chores (config, login,
 * doctor, theme…).
 */
export const CODE_KEPT_BUILTINS: ReadonlySet<string> = new Set([
  "compact", "init", "review", "code-review", "security-review",
]);

/** `/name args` written at the start of a message: the command and what follows it. */
export function codeCommandOf(text: string): { name: string; args: string } | null {
  const match = /^\/([\w.:@-]+)(?:\s+([\s\S]*))?$/.exec(text.trim());
  if (!match) return null;
  return { name: match[1], args: (match[2] ?? "").trim() };
}

/** A command as the CLI described it, kept within bounds; null when it has no name. */
export function codeCommand(name: unknown, description: unknown, argumentHint?: unknown): CodeAgentCommand | null {
  if (typeof name !== "string" || !/^[\w.:@-]+$/.test(name)) return null;
  const hint = typeof argumentHint === "string" ? argumentHint.trim() : "";
  return {
    name,
    description: typeof description === "string" ? description.split("\n")[0].trim().slice(0, DESCRIPTION_MAX) : "",
    ...(hint ? { argumentHint: hint.slice(0, DESCRIPTION_MAX) } : {}),
  };
}

/** Commands without duplicates, the kept built-ins first, at most `CODE_COMMANDS_MAX`. */
export function codeCommandList(commands: readonly (CodeAgentCommand | null)[]): CodeAgentCommand[] {
  const seen = new Set<string>();
  const unique = commands.filter((command): command is CodeAgentCommand => {
    if (!command || seen.has(command.name)) return false;
    seen.add(command.name);
    return true;
  });
  const builtin = unique.filter((command) => CODE_KEPT_BUILTINS.has(command.name));
  const own = unique.filter((command) => !CODE_KEPT_BUILTINS.has(command.name));
  return [...builtin, ...own].slice(0, CODE_COMMANDS_MAX);
}
