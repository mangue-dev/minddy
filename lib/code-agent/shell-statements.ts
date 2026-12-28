/**
 * The commands a shell script runs, one by one, for what tells a local server
 * (dev-server.ts) or a test run (test-runs.ts) from any other command.
 */

/** Package managers and task runners, whose first argument names what runs. */
export const SCRIPT_RUNNERS = new Set(["npm", "pnpm", "yarn", "bun", "deno", "turbo", "make", "just", "task"]);
/** What stands between a runner and the script's name. */
const RUNNER_VERBS = new Set(["run", "run-script", "task", "exec", "dlx", "x"]);
/** The options of the runners whose value is the next word. */
const RUNNER_VALUE_FLAGS = new Set(["--filter", "-F", "--prefix", "-C", "--dir", "--cwd", "--workspace", "-w"]);

/** Words that only launch the command after them. */
const LAUNCHERS = new Set(["npx", "bunx", "pnpx", "nohup", "exec", "env", "time", "command", "sudo", "cross-env", "dotenv", "bundle", "poetry", "uv", "pipenv"]);

const ASSIGNMENT = /^[A-Za-z_]\w*=/;

/** The words of a simple command, quotes removed. */
function wordsOf(statement: string): string[] {
  return (statement.match(/(?:"(?:\\.|[^"\\])*"|'[^']*'|[^\s"'])+/g) ?? [])
    .map((word) => word.replace(/"((?:\\.|[^"\\])*)"|'([^']*)'/g, (_, double?: string, single?: string) => double ?? single ?? ""));
}

export interface Statement {
  words: string[];
  /** It ends with `&`: the shell goes on without waiting for it. */
  detached: boolean;
}

/** The commands of a script, one per statement: of a pipeline, only the first. */
export function statementsOf(script: string): Statement[] {
  const text = script
    // The body of a heredoc is data.
    .replace(/<<-?\s*(["']?)(\w+)\1([^\n]*)\n(?:(?:[\s\S]*?\n)??\s*\2(?=\s|$)|[\s\S]*$)/g, "$3\n")
    .replace(/\\\n/g, " ")
    // Redirections, so that the `&` of `2>&1` and `&>` ends nothing; a `>` between quotes is not one.
    .replace(/("(?:\\.|[^"\\])*"|'[^']*')|(?:\d*|&)>{1,2}(?:&\d|\s*(?:"(?:\\.|[^"\\])*"|'[^']*'|[^\s;&|()"'])+)/g,
      (_, quoted?: string) => quoted ?? " ");
  const parts = text.match(/(?:"(?:\\.|[^"\\])*"|'[^']*'|[^"'\n;&|()])+|&&|\|\||[\n;&|()]|["']/g) ?? [];
  const statements: Statement[] = [];
  let piped = false;
  for (const part of parts) {
    if (part === "|") piped = true;
    else if (part === "&") {
      const last = statements.at(-1);
      if (last) last.detached = true;
      piped = false;
    } else if (/^(?:&&|\|\||[\n;()"'])$/.test(part)) piped = false;
    else {
      const words = wordsOf(part);
      if (words.length && !piped) statements.push({ words, detached: false });
    }
  }
  return statements;
}

/** The words of a command from the program it really runs. */
export function programOf(words: readonly string[]): string[] {
  let index = 0;
  while (index < words.length) {
    const word = words[index];
    if (LAUNCHERS.has(word)) {
      index += 1;
      // `bundle exec rails s`, `uv run flask run`, `npx -y vite`.
      while (index < words.length && (words[index].startsWith("-") || words[index] === "exec" || words[index] === "run")) index += 1;
    } else if (ASSIGNMENT.test(word)) index += 1;
    else break;
  }
  return words.slice(index);
}

/** The name of a program: without the folder of a package's binaries, nor a version. */
export function programName(program: string): string {
  return program.replace(/^(?:\.\/)?(?:.*\/)?node_modules\/\.bin\//, "").replace(/^\.\//, "").replace(/@[\w.-]+$/, "");
}

/** What a package manager or a task runner runs, from its arguments: the script or the program, then its own arguments. */
export function runnerTarget(args: readonly string[]): string[] {
  let index = 0;
  while (index < args.length && (args[index].startsWith("-") || RUNNER_VERBS.has(args[index]))) {
    index += RUNNER_VALUE_FLAGS.has(args[index]) ? 2 : 1;
  }
  return args.slice(index);
}
