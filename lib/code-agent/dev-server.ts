/**
 * Which commands an agent leaves in the background are local servers, and at
 * what address they answer (MIN-1375). Both are read from what the
 * conversation already holds: the CLIs say neither.
 */
import type { CodeTool } from "./events";

/** A script of a package that serves the app: `dev`, `start`, `dev:web`. */
const SERVER_SCRIPT = /^(?:dev|develop|start|serve|preview|storybook)(?::(?!build|check|test|stop)[\w:.-]+)?$/;

/** Package managers and task runners, whose first argument names what runs. */
const SCRIPT_RUNNERS = new Set(["npm", "pnpm", "yarn", "bun", "deno", "turbo", "make", "just", "task"]);
/** What stands between a runner and the script's name. */
const RUNNER_VERBS = new Set(["run", "run-script", "task", "exec", "dlx", "x"]);
/** The options of the runners whose value is the next word. */
const RUNNER_VALUE_FLAGS = new Set(["--filter", "-F", "--prefix", "-C", "--dir", "--cwd", "--workspace", "-w"]);

/** Tools that serve when their first argument is one of these; `""`: with no argument, or an option first. */
const SERVER_TOOLS: Record<string, readonly string[]> = {
  next: ["dev", "start"],
  vite: ["", "dev", "serve", "preview"],
  nuxt: ["dev", "start", "preview"],
  nuxi: ["dev", "preview"],
  astro: ["dev", "preview"],
  remix: ["dev", "vite:dev"],
  "react-router": ["dev"],
  "react-scripts": ["start"],
  "vue-cli-service": ["serve"],
  ng: ["serve"],
  nx: ["serve", "dev"],
  gatsby: ["develop", "serve"],
  webpack: ["serve"],
  storybook: ["dev"],
  expo: ["start"],
  wrangler: ["dev"],
  vercel: ["", "dev"],
  netlify: ["dev"],
  rails: ["s", "server"],
  flask: ["run"],
  fastapi: ["dev", "run"],
  streamlit: ["run"],
  hugo: ["serve", "server"],
  jekyll: ["serve"],
  symfony: ["serve", "server:start"],
};
/** Tools that do nothing but serve. */
const SERVERS = new Set(["webpack-dev-server", "http-server", "live-server", "json-server", "serve", "uvicorn", "gunicorn", "bin/dev"]);
/** Words that only launch the command after them. */
const LAUNCHERS = new Set(["npx", "bunx", "pnpx", "nohup", "exec", "env", "time", "command", "sudo", "cross-env", "dotenv", "bundle", "poetry", "uv", "pipenv"]);

const ASSIGNMENT = /^[A-Za-z_]\w*=/;

/** The words of a simple command, quotes removed. */
function wordsOf(statement: string): string[] {
  return (statement.match(/(?:"(?:\\.|[^"\\])*"|'[^']*'|[^\s"'])+/g) ?? [])
    .map((word) => word.replace(/"((?:\\.|[^"\\])*)"|'([^']*)'/g, (_, double?: string, single?: string) => double ?? single ?? ""));
}

interface Statement {
  words: string[];
  /** It ends with `&`: the shell goes on without waiting for it. */
  detached: boolean;
}

/** The commands of a script, one per statement: of a pipeline, only the first. */
function statementsOf(script: string): Statement[] {
  const text = script
    // The body of a heredoc is data.
    .replace(/<<-?\s*(["']?)(\w+)\1([^\n]*)\n[\s\S]*?(?:\n\s*\2(?=\s|$)|$)/g, "$3\n")
    .replace(/\\\n/g, " ")
    // Redirections, so that the `&` of `2>&1` and `&>` ends nothing.
    .replace(/(?:\d*|&)>{1,2}(?:&\d|\s*[^\s;&|()]+)/g, " ");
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
function programOf(words: readonly string[]): string[] {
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

function serves(words: readonly string[]): boolean {
  const [program, ...args] = programOf(words);
  if (!program) return false;
  const name = program.replace(/^(?:\.\/)?(?:.*\/)?node_modules\/\.bin\//, "").replace(/^\.\//, "").replace(/@[\w.-]+$/, "");
  if (SCRIPT_RUNNERS.has(name)) {
    let index = 0;
    while (index < args.length && (args[index].startsWith("-") || RUNNER_VERBS.has(args[index]))) {
      index += RUNNER_VALUE_FLAGS.has(args[index]) ? 2 : 1;
    }
    const target = args[index];
    return target !== undefined && (SERVER_SCRIPT.test(target) || serves(args.slice(index)));
  }
  if (SERVERS.has(name)) return true;
  if (name in SERVER_TOOLS) {
    const first = args[0] === undefined || args[0].startsWith("-") ? "" : args[0];
    return SERVER_TOOLS[name].includes(first) && !args.some((arg) => arg === "--help" || arg === "--version");
  }
  if (/^python[\d.]*$/.test(name)) {
    if (args.includes("runserver")) return true;
    const module = args[args.indexOf("-m") + 1];
    return args.includes("-m") && (module === "http.server" || (module !== undefined && serves(args.slice(args.indexOf("-m") + 1))));
  }
  if (/(?:^|\/)manage\.py$/.test(name)) return args[0] === "runserver";
  if (name === "php") return args.includes("-S") || (args[0] === "artisan" && args[1] === "serve");
  if (name === "mix") return args[0] === "phx.server";
  if (/^(?:node|nodemon|tsx|ts-node)$/.test(name)) {
    return args.some((arg) => /(?:^|[/.-])server\.[cm]?[jt]s$/.test(arg));
  }
  return false;
}

/** The statement of a command that serves, when the command lasts as long as the server does. */
function serverStatement(command: string): Statement | null {
  const statements = statementsOf(command);
  const index = statements.findIndex(({ words }) => serves(words));
  if (index < 0) return null;
  // `server & run-the-tests`: what lasts is what follows, unless it only waits for the server.
  const waits = statements.slice(index + 1).every(({ words }) => words[0] === "wait");
  return statements[index].detached && !(waits && index + 1 < statements.length) ? null : statements[index];
}

/** Whether a command left in the background is a local server. */
export function isDevServerCommand(command: string): boolean {
  return serverStatement(command) !== null;
}

const LOOPBACK = String.raw`(?:localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1?\])`;
const PORT_FLAG = /^(?:-p|--port|--http-port|-l|--listen|-b|--bind)$/;

function localUrl(port: string | undefined, scheme = "http", path = ""): string | null {
  const number = Number(port);
  if (!Number.isInteger(number) || number < 1 || number > 65_535) return null;
  return `${scheme}://localhost:${number}${path.replace(/\/+$/, "")}`;
}

/** The address a server's own command gives, by the port written in it. */
export function devServerCommandUrl(command: string): string | null {
  const statement = serverStatement(command);
  if (!statement) return null;
  const { words } = statement;
  for (const [index, word] of words.entries()) {
    const joined = /^(?:-p|--port=|--http-port=)(\d+)$/.exec(word)?.[1];
    const separate = PORT_FLAG.test(word) ? /^(?:.*:)?(\d+)$/.exec(words[index + 1] ?? "")?.[1] : undefined;
    const url = localUrl(joined ?? separate);
    if (url) return url;
  }
  const args = programOf(words);
  // `http.server 8765`, `runserver 0.0.0.0:8000`, `php -S localhost:8000`.
  const named = args.findIndex((word) => word === "http.server" || word === "runserver" || word === "-S");
  const positional = named >= 0 ? /^(?:.*:)?(\d+)$/.exec(args[named + 1] ?? "")?.[1] : undefined;
  const variable = words.map((word) => /^PORT=(\d+)$/.exec(word)?.[1]).find(Boolean);
  return localUrl(positional ?? variable);
}

/** The line a server prints once it answers: "- Local: http://localhost:3000", "Listening on http://127.0.0.1:8000". */
const BANNER = new RegExp(
  String.raw`(?:\blocal\b|\blistening\b|\brunning\b|\bready\b|\bstarted\b|\bserving\b|\bavailable\b)[^\n]{0,60}?`
    + String.raw`(https?)://${LOOPBACK}:(\d{1,5})((?:/[\w./~-]*)?)`, "gi");
/** Another server already holds the port: its address is not this one's. */
const OTHER_SERVER = /\b(?:already|existing|another|failed|in use)\b/i;

/** The addresses that servers announce in what a command printed. */
export function announcedServerUrls(output: string): string[] {
  // Colors cut the address in two.
  // oxlint-disable-next-line no-control-regex -- the escape character that opens a terminal color
  const text = output.replace(/\u001b\[[\d;]*m/g, "");
  const urls: string[] = [];
  for (const match of text.matchAll(BANNER)) {
    if (OTHER_SERVER.test(match[0])) continue;
    const url = localUrl(match[2], match[1].toLowerCase(), match[3]);
    if (url && !urls.includes(url)) urls.push(url);
  }
  return urls;
}

/** The first local address the agent names in a message, without the page it points at. */
export function mentionedServerUrl(text: string): string | null {
  const match = new RegExp(String.raw`(https?)://${LOOPBACK}:(\d{1,5})(?!\d)`, "i").exec(text);
  return match ? localUrl(match[2], match[1].toLowerCase()) : null;
}

/** A file a server's output was sent to, as opposed to one that talks about an address. */
const LOG_FILE = /\.(?:log|out|output|txt)$/i;

/** Whether a call's result may hold what a server printed: a command, an output the CLI reads, a log file. */
export function mayPrintServerUrl(tool: CodeTool): boolean {
  return tool.kind === "command" || tool.kind === "other" || (tool.kind === "read" && LOG_FILE.test(tool.path));
}

/**
 * The address of each server left in the background, from the most to the
 * least certain: the line the server printed, which the agent reads in its
 * output or its log, the port in its command, then the address the agent
 * names in a message while a single server lacks one.
 */
export class DevServerAddresses {
  private readonly servers = new Map<string, { url: string | null; announced: boolean; running: boolean }>();

  /** `printed`: the addresses the call that started it already returned. */
  started(id: string, command: string, printed: readonly string[] = []): void {
    this.servers.set(id, { url: printed[0] ?? devServerCommandUrl(command), announced: printed.length > 0, running: true });
  }

  ended(id: string): void {
    const server = this.servers.get(id);
    if (server) server.running = false;
  }

  announced(urls: readonly string[]): void {
    for (const url of urls) {
      const running = this.running();
      const server = running.find((candidate) => candidate.url && portOf(candidate.url) === portOf(url))
        ?? running.filter((candidate) => !candidate.announced).at(-1);
      if (!server || server.announced) continue;
      server.url = url;
      server.announced = true;
    }
  }

  mentioned(text: string): void {
    const running = this.running();
    const unknown = running.filter((server) => !server.url);
    const url = unknown.length === 1 ? mentionedServerUrl(text) : null;
    if (url && !running.some((server) => server.url && portOf(server.url) === portOf(url))) unknown[0].url = url;
  }

  /** The servers and their address, null while unknown. */
  entries(): [id: string, url: string | null][] {
    return [...this.servers].map(([id, { url }]) => [id, url]);
  }

  private running() {
    return [...this.servers.values()].filter((server) => server.running);
  }
}

function portOf(url: string): string {
  // `new URL` drops a scheme's default port.
  return /:(\d+)/.exec(url)?.[1] ?? "";
}

/** Whether an address is a web page of this computer. */
export function isLoopbackPage(address: string): boolean {
  if (!URL.canParse(address)) return false;
  const { protocol, hostname } = new URL(address);
  return (protocol === "http:" || protocol === "https:")
    && (hostname === "localhost" || hostname.endsWith(".localhost") || hostname === "[::1]" || /^127(?:\.\d{1,3}){3}$/.test(hostname));
}

/** An address as a person reads it: `localhost:3000`. */
export function devServerLabel(url: string): string {
  return url.replace(/^https?:\/\//, "");
}
