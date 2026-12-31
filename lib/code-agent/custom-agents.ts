/**
 * The agents a person adds to a machine themselves (MIN-1281): any program
 * that speaks the Agent Client Protocol on its standard streams. A name, a
 * command, its arguments. The command is a program of that machine: it is
 * written there, by the person, and never comes from the server or from
 * another device.
 *
 * Client-safe, and in the desktop shell's bundle: no zod here.
 */

export interface CustomAgentCommand {
  /** A program on the machine's PATH, or the path of one. */
  command: string;
  args: string[];
}

export const CUSTOM_AGENT_COMMAND_MAX = 1_000;
const ARGS_MAX = 50;

// oxlint-disable-next-line no-control-regex -- a command is shown before it is accepted: nothing in it may hide or move the rest
const CONTROL = /[\u0000-\u001f\u007f-\u009f\u2028\u2029\u202a-\u202e\u2066-\u2069]/;

function isPart(value: unknown): value is string {
  return typeof value === "string" && value.length <= CUSTOM_AGENT_COMMAND_MAX && !CONTROL.test(value);
}

/** A program's name, or its absolute path: a relative one would depend on the folder a conversation works in. */
function isProgram(command: string): boolean {
  return /^(?:\/|~\/|[a-z]:[\\/]|\\\\)/i.test(command) || (!/[\\/]/.test(command) && command !== "." && command !== "..");
}

export function parseCustomAgentCommand(value: unknown): CustomAgentCommand | null {
  if (!value || typeof value !== "object") return null;
  const { command, args } = value as Record<string, unknown>;
  if (!isPart(command) || !Array.isArray(args) || args.length > ARGS_MAX || !args.every(isPart)) return null;
  const program = command.trim();
  return program && isProgram(program) ? { command: program, args: [...args] } : null;
}

/**
 * The arguments typed on one line, parted by spaces, quotes keeping some
 * together. No other character is special: no shell reads them. Null when a
 * quote stays open.
 */
export function splitAgentArguments(line: string): string[] | null {
  const args: string[] = [];
  let current: string | null = null;
  let quote: string | null = null;
  for (const char of line.trim()) {
    if (quote) {
      if (char === quote) quote = null;
      else current += char;
    } else if (char === "\"" || char === "'") {
      quote = char;
      current ??= "";
    } else if (/\s/.test(char)) {
      if (current !== null) args.push(current);
      current = null;
    } else {
      current = (current ?? "") + char;
    }
  }
  if (quote) return null;
  if (current !== null) args.push(current);
  return args;
}

/** The command on one line, as the person would type it. */
export function customAgentLine({ command, args }: CustomAgentCommand): string {
  return [command, ...args].map((part) => {
    if (part && !/[\s"']/.test(part)) return part;
    return part.includes("\"") ? `'${part}'` : `"${part}"`;
  }).join(" ");
}
