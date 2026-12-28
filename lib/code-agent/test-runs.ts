/**
 * Which commands of an agent run tests, and how those went (MIN-1380). Both
 * are read from the conversation, the command and what it printed: the CLIs
 * say neither. Type imports only from the events: the desktop shell bundles
 * this, without the validator.
 */
import type { CodeEvent, CodeEventOf } from "./events";
import { programName, programOf, runnerTarget, SCRIPT_RUNNERS, statementsOf } from "./shell-statements";

/** What a test runner reported. */
export interface TestReport {
  passed: number;
  failed: number;
  skipped: number;
  /** Test files that failed without a failed test: they did not load. */
  failedFiles?: number;
  durationMs?: number;
  /** The names of the failed tests, the first ones, as the runner writes them. */
  failures?: string[];
}

export const TEST_FAILURES_MAX = 20;
export const TEST_FAILURE_NAME_MAX = 300;

/** A script of a package that runs tests: `test`, `test:unit`, `e2e`. */
const TEST_SCRIPT = /^(?:[\w-]+:)?(?:tests?|e2e)(?:[:-][\w:.-]+)?$/;
/** Programs that do nothing but run tests. */
const TEST_PROGRAMS = new Set([
  "jest", "mocha", "ava", "tap", "jasmine", "wtr", "web-test-runner", "pytest", "py.test", "tox", "nox", "rspec", "phpunit", "pest", "ctest",
]);
/** Programs that run tests when their first argument is one of these. */
const TEST_COMMANDS: Record<string, readonly string[]> = {
  playwright: ["test"],
  cypress: ["run"],
  karma: ["start"],
  ng: ["test"],
  nx: ["test"],
  "react-scripts": ["test"],
  cargo: ["test", "nextest"],
  go: ["test"],
  dotnet: ["test"],
  mix: ["test"],
  swift: ["test"],
  flutter: ["test"],
  dart: ["test"],
  rails: ["test", "test:all", "test:system"],
  rake: ["test", "spec"],
};
/** Options that make a runner say something instead of running a test. */
const NO_RUN = new Set(["--help", "-h", "--version", "--list", "--listTests", "--collect-only", "--co", "--showConfig"]);
/** Shell words that stand before a command, and programs that take one after their own options and numbers. */
const KEYWORDS = new Set(["if", "then", "else", "do", "while", "until", "!", "{"]);
const WRAPPERS = new Set(["timeout", "gtimeout", "nice", "caffeinate", "xvfb-run", "corepack"]);

/** The words of a statement from the program it runs, past what only launches it. */
function testProgramOf(words: readonly string[]): string[] {
  let rest = programOf(words);
  while (rest.length > 0 && (KEYWORDS.has(rest[0]) || WRAPPERS.has(rest[0]))) {
    let index = 1;
    if (WRAPPERS.has(rest[0])) while (index < rest.length && /^(?:-|[\d.]+[smhd]?$)/.test(rest[index])) index += 1;
    rest = programOf(rest.slice(index));
  }
  return rest;
}

function runsTests(words: readonly string[]): boolean {
  const [program, ...args] = testProgramOf(words);
  if (!program || args.some((arg) => NO_RUN.has(arg))) return false;
  const name = programName(program);
  if (SCRIPT_RUNNERS.has(name)) {
    const target = runnerTarget(args);
    return target.length > 0 && (TEST_SCRIPT.test(target[0]) || (target[0] === "t" && name.endsWith("npm")) || runsTests(target));
  }
  if (TEST_PROGRAMS.has(name)) return true;
  if (name in TEST_COMMANDS) {
    // `cargo +nightly test`
    return TEST_COMMANDS[name].includes(args.find((arg) => !arg.startsWith("+")) ?? "");
  }
  if (name === "vitest") return !["init", "list", "bench"].includes(args[0]);
  if (/^(?:mvnw?|xcodebuild)$/.test(name)) return args.some((arg) => arg === "test" || arg === "verify");
  if (/^gradlew?$/.test(name)) return args.some((arg) => /^(?:[\w:-]+:)?(?:test|\w+Test)$/.test(arg));
  if (/^(?:node|tsx)$/.test(name)) return args.includes("--test");
  if (/^(?:ba|z|da)?sh$/.test(name)) {
    const script = args.findIndex((arg) => /^-\w*c$/.test(arg));
    return script >= 0 && isTestCommand(args[script + 1] ?? "");
  }
  if (/^python[\d.]*$/.test(name)) {
    if (args[0] === "manage.py") return args[1] === "test";
    const module = args.indexOf("-m");
    return module >= 0 && (args[module + 1] === "unittest" || runsTests(args.slice(module + 1)));
  }
  if (/(?:^|\/)manage\.py$/.test(name)) return args[0] === "test";
  return name === "php" && args[0] === "artisan" && args[1] === "test";
}

/** Whether a command runs tests, alone or among other steps. */
export function isTestCommand(command: string): boolean {
  return statementsOf(command).some(({ words }) => runsTests(words));
}

type Count = "passed" | "failed" | "skipped" | "total";

const COUNTS: [RegExp, Count][] = [
  [/^pass(?:ed|ing)?$/i, "passed"],
  [/^(?:fail(?:ed|ing|ures?)?|errors?|cancelled)$/i, "failed"],
  [/^(?:skip(?:ped|s)?|pending|ignored|todo)$/i, "skipped"],
  [/^(?:tests?|tests run|examples?|runs?)$/i, "total"],
];
const WORD = String.raw`(pass(?:ed|ing)?|fail(?:ed|ing|ures?)?|errors?|cancelled|skip(?:ped|s)?|pending|ignored|todo|tests? run|tests?|examples?|runs?)\b`;
/** `2 failed`, and `Failures: 2`, `failures=2` or `fail 2`. */
const NUMBER_FIRST = new RegExp(String.raw`(\d+) ${WORD}`, "gi");
const WORD_FIRST = new RegExp(String.raw`\b${WORD}(?:\s*[:=]\s*|\s+)(\d+)`, "gi");

interface Runner {
  /** The lines that hold its totals. */
  totals: RegExp;
  /** A total by suite comes before the last one, which holds them all. */
  lastTotal?: true;
  /** The time it took, with its unit unless it is in milliseconds. */
  duration?: RegExp;
  /** The name of a failed test. */
  failure?: RegExp;
  /** The heading of its list of failed tests, when names before it may be those of whole suites. */
  failuresAfter?: string;
}

const RUNNERS: Runner[] = [
  { // Vitest
    totals: /^\s*Tests\s+(?:\d+ (?:failed|passed|skipped|todo)|no tests)\b/,
    duration: /^\s*Duration\s+([\d.]+)(ms|s|m)\b/,
    failure: /^\s*FAIL\s+(\S.*)$/,
  },
  { // Jest, Pest
    totals: /^\s*Tests:\s+\d+ (?:failed|passed|skipped|todo|total)\b/,
    duration: /^\s*Time:\s+([\d.]+) ?(ms|s|m)\b/,
    failure: /^\s*● (?!Test suite failed|Console|Validation|Deprecation)(\S.*)$/,
  },
  { // Node.js, as TAP or not
    totals: /^(?:ℹ|#) (?:tests|pass|fail|cancelled|skipped|todo) \d+$/,
    duration: /^(?:ℹ|#) duration_ms ([\d.]+)$/,
    failure: /^\s*(?:✖|not ok \d+ -) (\S.*?)(?: \([\d.]+ms\))?$/,
    failuresAfter: "✖ failing tests:",
  },
  { // Cargo
    totals: /^test result: /,
    duration: /^test result: .*finished in ([\d.]+)(s)\b/,
    failure: /^test (\S.*) \.\.\. FAILED$/,
  },
  { // Deno
    totals: /^(?:ok|FAILED) \| \d+ passed/,
    duration: /^(?:ok|FAILED) \| .*\((\d+)(ms|s|m)\)$/,
    failure: /^(\S.*) \.\.\. FAILED\b/,
  },
  { // pytest
    totals: /^(?:=+ )?\d+ (?:passed|failed|errors?|skipped|xfailed|xpassed|deselected|warnings?)\b.* in [\d.]+s\b/,
    duration: / in ([\d.]+)(s)\b/,
    failure: /^(?:FAILED|ERROR) (\S.*?)(?: - .*)?$/,
  },
  { // unittest, Django
    totals: /^(?:Ran \d+ tests? in |(?:OK|FAILED) \([a-z]+(?: [a-z]+)?=\d+)/,
    duration: /^Ran \d+ tests? in ([\d.]+)(s)\b/,
    failure: /^(?:FAIL|ERROR): (\S.*)$/,
  },
  { // .NET
    totals: /^\s*(?:Passed|Failed)!\s+- Failed:/,
    duration: /^\s*(?:Passed|Failed)!.*Duration: ([\d.]+) (ms|s|m)\b/,
    failure: /^\s+Failed (\S.*?)(?: \[.*\])?$/,
  },
  { // PHPUnit
    totals: /^(?:OK \(\d+ tests?, |Tests: \d+, Assertions: )/,
    duration: /^Time: [\d:]*?([\d.]+)(?: (ms|s))?,/,
    failure: /^\d+\) (\S.*)$/,
  },
  { // Maven
    totals: /^(?:\[\w+\] +)?Tests run: \d+(?!.*Time elapsed)/,
    lastTotal: true,
  },
  { // RSpec, Minitest, ExUnit
    totals: /^(?:\d+ \w+, )*\d+ (?:examples?|tests?|runs?), (?:.*, )?\d+ failures?\b/,
    duration: /^Finished in ([\d.]+)( seconds?)/,
    failure: /^(?:rspec (\S+ # .+)|\s+\d+\) (?:test )?(\S.*))$/,
  },
  { // Swift
    totals: /^\s*Executed \d+ tests?, with /,
    lastTotal: true,
    duration: /^\s*Executed .* in ([\d.]+) .*(s)econds$/,
    failure: /^Test Case '(.+)' failed\b/,
  },
];
/** Playwright, Mocha and Bun give each count its line, which a test could print too: read when no other runner spoke. */
const COUNT_LINES: Runner = {
  totals: /^\s*\d+ (?:pass(?:ed|ing)?|fail(?:ed|ing)?|skip(?:ped)?|pending|todo)(?: \([^)]*\))?$/,
  duration: /^(?:\s*\d+ pass(?:ed|ing) \(|Ran \d+ tests? .*\[)([\d.]+)(ms|s|m)[)\]]/,
  failure: /^\s*(?:\d+\) |\(fail\) )(\S.*?)(?: [─-]{3,})?(?: \[[\d.]+ms\])?$/,
};
/** Files that failed to load: `Test Files  1 failed`, `Test Suites: 1 failed`. */
const FAILED_FILES = /^\s*Test (?:Files\s+|Suites:\s+)(\d+) failed\b/;

const UNIT_MS: Record<string, number> = { ms: 1, s: 1_000, m: 60_000 };

function countsOf(lines: readonly string[]): Record<Exclude<Count, "total">, number> {
  const counts = { passed: 0, failed: 0, skipped: 0, total: 0 };
  let passes = false;
  for (const line of lines) {
    const pairs = [...line.matchAll(NUMBER_FIRST)].map(([, number, word]) => [word, number]);
    if (pairs.length === 0) pairs.push(...[...line.matchAll(WORD_FIRST)].map(([, word, number]) => [word, number]));
    for (const [word, number] of pairs) {
      const count = COUNTS.find(([pattern]) => pattern.test(word))?.[1];
      if (!count) continue;
      counts[count] += Number(number);
      if (count === "passed") passes = true;
    }
  }
  const { passed, failed, skipped, total } = counts;
  return { passed: passes ? passed : Math.max(0, total - failed - skipped), failed, skipped };
}

function runnerReport(runner: Runner, lines: readonly string[]): TestReport | null {
  let totals = lines.filter((line) => runner.totals.test(line));
  if (totals.length === 0) return null;
  if (runner.lastTotal) totals = totals.slice(-1);
  let times = lines.flatMap((line) => {
    const match = runner.duration?.exec(line);
    return match ? [Number(match[1]) * (UNIT_MS[match[2]?.trim().replace(/^seconds?$/, "s") ?? "ms"] ?? 1)] : [];
  });
  if (runner.lastTotal) times = times.slice(-1);
  const durationMs = Math.round(times.reduce((sum, time) => sum + time, 0));
  const names = lines.slice(runner.failuresAfter ? lines.indexOf(runner.failuresAfter) + 1 : 0).flatMap((line) => {
    const match = runner.failure?.exec(line);
    return match ? [(match[1] ?? match[2]).trim()] : [];
  });
  return { ...countsOf(totals), ...(durationMs > 0 ? { durationMs } : {}), failures: names };
}

/** `go test -v` names each test; without it, it says nothing of how many ran. */
function goReport(lines: readonly string[]): TestReport | null {
  const named = (state: string) => lines.flatMap((line) => new RegExp(`^--- ${state}: (\\S+)`).exec(line)?.[1] ?? []);
  const failures = named("FAIL");
  const passed = named("PASS").length;
  const skipped = named("SKIP").length;
  return failures.length + passed + skipped > 0 ? { passed, failed: failures.length, skipped, failures } : null;
}

/** Swift Testing: `Test run with 29 tests in 6 suites passed after 2.995 seconds`, each line after a symbol. */
function swiftReport(lines: readonly string[]): TestReport | null {
  const runs = lines.flatMap((line) => {
    const match = /\bTest run with (\d+) tests? .*(passed|failed) after ([\d.]+) seconds/.exec(line);
    return match ? [{ total: Number(match[1]), failed: match[2] === "failed", durationMs: Math.round(Number(match[3]) * 1_000) }] : [];
  });
  if (runs.length === 0) return null;
  const failures = lines.flatMap((line) => /^\S+\s+Test (?!run with )(\S.*?) failed after [\d.]+ seconds/.exec(line)?.[1] ?? []);
  // Tests failed, and nothing says how many.
  if (failures.length === 0 && runs.some((run) => run.failed)) return null;
  return {
    passed: Math.max(0, runs.reduce((sum, run) => sum + run.total, 0) - failures.length), failed: failures.length, skipped: 0,
    durationMs: runs.reduce((sum, run) => sum + run.durationMs, 0), failures,
  };
}

/** How the tests went, from what the command printed; null when it does not say. A command that ran several suites adds them up. */
export function readTestReport(output: string): TestReport | null {
  // oxlint-disable-next-line no-control-regex -- the escape character that opens a terminal color
  const lines = output.replace(/\u001b\[[\d;]*m/g, "").split(/\r?\n/).map((line) => line.trimEnd());
  const reports = RUNNERS.flatMap((runner) => runnerReport(runner, lines) ?? []);
  if (reports.length === 0) reports.push(...[runnerReport(COUNT_LINES, lines) ?? goReport(lines) ?? swiftReport(lines) ?? []].flat());
  const failedFiles = lines.reduce((sum, line) => sum + Number(FAILED_FILES.exec(line)?.[1] ?? 0), 0);
  if (reports.length === 0 && failedFiles === 0) return null;
  const sum = (count: "passed" | "failed" | "skipped" | "durationMs") => reports.reduce((all, report) => all + (report[count] ?? 0), 0);
  const failed = sum("failed");
  const durationMs = sum("durationMs");
  // A runner names a suite after its failed tests, and some name each test twice.
  const failures = [...new Set(reports.flatMap((report) => report.failures ?? []))]
    .slice(0, Math.min(failed || failedFiles, TEST_FAILURES_MAX)).map((name) => name.slice(0, TEST_FAILURE_NAME_MAX));
  return {
    passed: sum("passed"), failed, skipped: sum("skipped"),
    ...(failed === 0 && failedFiles > 0 ? { failedFiles } : {}),
    ...(durationMs > 0 ? { durationMs } : {}),
    ...(failures.length > 0 ? { failures } : {}),
  };
}

/**
 * The report to keep with a result whose end is cut, where test runners write
 * their totals; nothing for any other result, whose output still says it.
 */
export function cutTestReport(command: string | undefined, output: string, truncated: boolean | undefined): { tests?: TestReport } {
  const tests = truncated && command && isTestCommand(command) ? readTestReport(output) : null;
  return tests ? { tests } : {};
}

/** A command that runs tests, and how they went once it said. */
export interface CodeTestRun {
  command: string;
  report: TestReport | null;
}

/** Read once by event: a conversation is worked out again on every one of them. */
const testCommands = new WeakMap<CodeEvent, boolean>();
const reports = new WeakMap<CodeEvent, TestReport | null>();

/** The command an event starts, when it runs tests. */
export function startedTests(event: CodeEventOf<"tool_started">): string | null {
  if (event.tool.kind !== "command") return null;
  let tests = testCommands.get(event);
  if (tests === undefined) testCommands.set(event, tests = isTestCommand(event.tool.command));
  return tests ? event.tool.command : null;
}

/** How the tests went, as the end of a command tells it. */
export function reportedTests(event: CodeEventOf<"tool_finished"> | CodeEventOf<"background_command">): TestReport | null {
  let report = reports.get(event);
  if (report === undefined) reports.set(event, report = event.tests ?? (event.output ? readTestReport(event.output) : null));
  return report;
}

/** The commands that run tests, by call; those of the sub-agents included. */
export function codeTestRuns(events: readonly CodeEvent[]): Map<string, CodeTestRun> {
  const runs = new Map<string, CodeTestRun>();
  for (const event of events) {
    if (event.type === "tool_started") {
      const command = startedTests(event);
      if (command !== null && !runs.has(event.toolId)) runs.set(event.toolId, { command, report: null });
    } else if (event.type === "tool_finished") {
      const run = runs.get(event.toolId);
      if (run) run.report = reportedTests(event);
    }
  }
  return runs;
}

export type TestRunState = "running" | "passed" | "failed" | "done" | "error" | "interrupted";

/**
 * Where a run stands. What the runner reported wins over how the command
 * ended: `vitest | tail` succeeds when tests fail. Without a report, only the
 * end of the command is known.
 */
export function testRunState(command: "running" | "done" | "error" | "interrupted", report: TestReport | null): TestRunState {
  if (command === "running") return command;
  if (report && (report.failed > 0 || report.failedFiles)) return "failed";
  if (command === "done" && report && report.passed > 0) return "passed";
  return command;
}
