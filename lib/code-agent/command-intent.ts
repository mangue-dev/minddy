/**
 * What a shell command does, when it is one of the everyday ones a coding
 * agent runs to look around: `rg foo lib | head` searches, `sed -n 1,40p a.ts`
 * reads, `sed -i … a.ts` edits. The thread then says so instead of quoting the
 * command, which its line still unfolds whole.
 *
 * It answers null as soon as part of the command is not one it knows, writes
 * somewhere unexpected or hides another command: such a command is always
 * quoted, so a line never says less than what ran.
 */
export type CommandIntent =
  | { kind: "search"; query: string }
  | { kind: "read"; path: string }
  | { kind: "edit"; path: string }
  /** `path` is null for the folder the command runs in. */
  | { kind: "list"; path: string | null }
  | { kind: "folder"; path: string }
  | { kind: "wait"; seconds: number }
  | { kind: "git"; subject: "status" | "changes" | "history" };

type Token = { word: string } | { operator: string };

const OPERATORS = ["&&", "||", ">>", "<<", ";", "|", "&", ">", "<", "\n"];

/** Words and operators, quotes removed; null when the shell would run or expand something else. */
function tokenize(command: string): Token[] | null {
  const tokens: Token[] = [];
  let word: string | null = null;
  const flush = () => {
    if (word !== null) tokens.push({ word });
    word = null;
  };
  for (let index = 0; index < command.length; index++) {
    const char = command[index];
    if (char === "'") {
      const end = command.indexOf("'", index + 1);
      if (end < 0) return null;
      word = (word ?? "") + command.slice(index + 1, end);
      index = end;
    } else if (char === "\"") {
      word ??= "";
      for (index++; command[index] !== "\""; index++) {
        if (index >= command.length || command[index] === "`" || command.startsWith("$(", index)) return null;
        if (command[index] === "\\" && "\\\"$`".includes(command[index + 1] ?? " ")) index++;
        word += command[index];
      }
    } else if (char === "\\") {
      if (index + 1 >= command.length) return null;
      index++;
      if (command[index] !== "\n") word = (word ?? "") + command[index];
    } else if (char === "`" || char === "(" || char === ")" || (char === "#" && word === null)) {
      return null;
    } else if (char === " " || char === "\t") {
      flush();
    } else {
      const operator = OPERATORS.find((candidate) => command.startsWith(candidate, index));
      if (operator) {
        // The descriptor of a redirection (`2>`) belongs to it.
        if (operator[0] === ">" && word !== null && /^\d$/.test(word)) word = null;
        flush();
        tokens.push({ operator });
        index += operator.length - 1;
      } else {
        word = (word ?? "") + char;
      }
    }
  }
  flush();
  return tokens;
}

interface Step {
  words: string[];
  /** The step reads the output of the one before it. */
  piped: boolean;
}

/** The commands of a line, in order; null when one sends its output to a file. */
function stepsOf(tokens: readonly Token[]): Step[] | null {
  const steps: Step[] = [];
  let step: Step = { words: [], piped: false };
  for (let index = 0; index < tokens.length; index++) {
    const token = tokens[index];
    if ("word" in token) {
      step.words.push(token.word);
      continue;
    }
    if (token.operator === ">" || token.operator === ">>") {
      const next = tokens[index + 1];
      // `2>&1` merges the two outputs; `/dev/null` drops one.
      if (next && "operator" in next && next.operator === "&") {
        const target = tokens[index + 2];
        if (!target || !("word" in target) || !/^\d$/.test(target.word)) return null;
        index += 2;
      } else if (next && "word" in next && next.word === "/dev/null") {
        index++;
      } else {
        return null;
      }
      continue;
    }
    if (token.operator === "<" || token.operator === "<<" || token.operator === "&") return null;
    if (step.words.length > 0) steps.push(step);
    step = { words: [], piped: token.operator === "|" };
  }
  if (step.words.length > 0) steps.push(step);
  return steps;
}

/** The arguments that are not options; `valued` lists the options followed by their value. */
function operands(args: readonly string[], valued: ReadonlySet<string> = new Set()): string[] {
  const found: string[] = [];
  let options = true;
  for (let index = 0; index < args.length; index++) {
    const arg = args[index];
    if (options && arg === "--") options = false;
    else if (options && arg.length > 1 && arg.startsWith("-")) {
      if (valued.has(arg)) index++;
    } else found.push(arg);
  }
  return found;
}

const SEARCH_VALUED = new Set([
  "-A", "-B", "-C", "-m", "-g", "-t", "-T", "-f", "-d", "-j", "-M", "--glob", "--iglob", "--type", "--type-not",
  "--max-count", "--max-depth", "--include", "--exclude", "--exclude-dir", "--context", "--sort", "--color",
]);
const COUNT_VALUED = new Set(["-n", "-c", "--lines", "--bytes"]);

/** Commands that only shape or announce what another one prints. */
const SHAPING = new Set(["head", "tail", "sort", "uniq", "wc", "cut", "tr", "nl", "column", "cat", "grep", "egrep", "rg", "jq"]);
const SILENT = new Set(["echo", "printf", "true", ":", "pwd"]);

const files = (paths: readonly string[]) => paths.join(", ");

function searchIntent(args: readonly string[]): CommandIntent | null {
  // These run a command or write for each match.
  if (args.some((arg) => arg.startsWith("--pre"))) return null;
  if (args.includes("--files")) return { kind: "list", path: operands(args, SEARCH_VALUED)[0] ?? null };
  const named = args.findIndex((arg) => arg === "-e" || arg === "--regexp");
  const query = named >= 0 ? args[named + 1] : operands(args, SEARCH_VALUED)[0];
  return query ? { kind: "search", query } : null;
}

function findIntent(args: readonly string[]): CommandIntent | null {
  if (args.some((arg) => /^-(?:exec|ok|delete|fprint|fls)/.test(arg))) return null;
  const named = args.findIndex((arg) => /^-(?:i?name|i?path|i?regex)$/.test(arg));
  if (named >= 0 && args[named + 1]) return { kind: "search", query: args[named + 1] };
  const path = args[0] && !args[0].startsWith("-") ? args[0] : null;
  return { kind: "list", path: path === "." ? null : path };
}

function sedIntent(args: readonly string[]): CommandIntent | null {
  const inPlace = args.findIndex((arg) => /^(?:-[nErs]*i|--in-place)/.test(arg));
  const scripted = args.some((arg) => arg === "-e" || arg === "-f" || arg.startsWith("--expression"));
  // macOS takes the backup's suffix as its own argument: `sed -i '' …`.
  const rest = args.filter((arg, index) => !(index === inPlace + 1 && inPlace >= 0 && arg === ""));
  const paths = operands(rest, new Set(["-e", "-f"])).slice(scripted ? 0 : 1);
  if (paths.length === 0) return null;
  if (inPlace >= 0) return { kind: "edit", path: files(paths) };
  // Printing lines is reading; a script that writes (`w file`) or runs (`e`) is quoted.
  const script = operands(rest)[0] ?? "";
  return !scripted && /^[\d,$;p\s]+$/.test(script) ? { kind: "read", path: files(paths) } : null;
}

function gitIntent(args: readonly string[]): CommandIntent | null {
  const rest = [...args];
  while (rest[0] === "--no-pager" || rest[0] === "-C") rest.splice(0, rest[0] === "-C" ? 2 : 1);
  if (rest.some((arg) => arg.startsWith("--output") || arg === "--ext-diff")) return null;
  switch (rest[0]) {
    case "status": return { kind: "git", subject: "status" };
    case "diff": return { kind: "git", subject: "changes" };
    case "log": case "show": case "blame": return { kind: "git", subject: "history" };
    case "grep": return searchIntent(rest.slice(1));
    default: return null;
  }
}

const SLEEP_UNITS: Record<string, number> = { "": 1, s: 1, m: 60, h: 3600 };

function stepIntent([name, ...args]: readonly string[]): CommandIntent | null {
  switch (name) {
    case "grep": case "egrep": case "fgrep": case "rg": case "ag":
      return searchIntent(args);
    case "find":
      return findIntent(args);
    case "sed":
      return sedIntent(args);
    case "cat": case "bat": case "nl": case "wc": case "less": {
      const paths = operands(args);
      return paths.length > 0 ? { kind: "read", path: files(paths) } : null;
    }
    case "head": case "tail": {
      const paths = operands(args, COUNT_VALUED);
      return paths.length > 0 ? { kind: "read", path: files(paths) } : null;
    }
    case "ls": case "tree":
      return { kind: "list", path: operands(args).filter((path) => path !== ".").join(", ") || null };
    case "cd":
      return args.length === 1 ? { kind: "folder", path: args[0] } : null;
    case "sleep": {
      const match = /^(\d+(?:\.\d+)?)([smh]?)$/.exec(args.length === 1 ? args[0] : "");
      return match ? { kind: "wait", seconds: Number(match[1]) * SLEEP_UNITS[match[2]] } : null;
    }
    case "git":
      return gitIntent(args);
    default:
      return null;
  }
}

/** Moving to a folder or waiting says nothing next to what follows. */
const isPreparation = (intent: CommandIntent) => intent.kind === "folder" || intent.kind === "wait";

export function commandIntent(command: string): CommandIntent | null {
  const tokens = tokenize(command.trim());
  const steps = tokens && stepsOf(tokens);
  if (!steps) return null;
  const intents: CommandIntent[] = [];
  for (const { words, piped } of steps) {
    // `| head -20` only cuts what comes before it.
    if (piped && (SHAPING.has(words[0]) || (words[0] === "sed" && sedIntent([...words.slice(1), "-"])?.kind === "read"))) {
      continue;
    }
    if (piped) return null;
    if (SILENT.has(words[0])) continue;
    const intent = stepIntent(words);
    if (!intent) return null;
    intents.push(intent);
  }
  const main = intents.filter((intent) => !isPreparation(intent));
  if (main.length === 0) return intents.at(-1) ?? null;
  // Several kinds of work have no single name, except an edit among reads.
  const edits = main.filter((intent) => intent.kind === "edit");
  const shown = edits.length > 0 ? edits : main;
  const [first] = shown;
  if (shown.some((intent) => intent.kind !== first.kind)) return null;
  if (first.kind === "read" || first.kind === "edit") {
    return { kind: first.kind, path: files([...new Set(shown.map((intent) => (intent as { path: string }).path))]) };
  }
  if (first.kind === "search") {
    return { kind: "search", query: files([...new Set(shown.map((intent) => (intent as { query: string }).query))]) };
  }
  return shown.length === 1 ? first : null;
}
