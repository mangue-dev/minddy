/**
 * The commands an agent left in the background, as a session's events tell
 * them (MIN-1334). Type imports only from the events: the desktop shell
 * bundles this, without the validator.
 */
import { announcedServerUrls, DevServerAddresses, isDevServerCommand, mayPrintServerUrl } from "./dev-server";
import { orderedCodeEvents } from "./event-order";
import type { CodeEvent, CodeEventOf, CodeServerPage } from "./events";
import { reportedTests, startedTests, type TestReport } from "./test-runs";

/** A command the agent left in the background, as its row shows it (MIN-1334). */
export interface CodeBackgroundCommand {
  command: string;
  state: CodeEventOf<"background_command">["state"];
  /** What it printed, once it ended, when the CLI reports it. */
  output?: string;
  truncated?: boolean;
  /** The command is a local server (MIN-1375): its address, null while unknown, and its home page once it was read. */
  server?: { url: string | null; page?: CodeServerPage };
  /** The command runs tests (MIN-1380): how they went, null while unknown. */
  tests?: { report: TestReport | null };
}

/** What each result announces, read once: the commands are worked out again on every event. */
const announcedUrls = new WeakMap<CodeEvent, readonly string[]>();

function announcedBy(event: CodeEventOf<"tool_finished">): readonly string[] {
  let urls = announcedUrls.get(event);
  if (!urls) {
    urls = event.output?.includes("://") ? announcedServerUrls(event.output) : [];
    announcedUrls.set(event, urls);
  }
  return urls;
}

/**
 * The commands left in the background, by the call that started each. A
 * turn that is stopped does not end them: only their own end does, or that of
 * the CLI (`alive` is false, or it started again since).
 */
export function codeBackgroundCommands(events: readonly CodeEvent[], alive: boolean): Map<string, CodeBackgroundCommand> {
  const commands = new Map<string, CodeBackgroundCommand>();
  if (!events.some((event) => event.type === "background_command")) return commands;
  const started = new Map<string, string>();
  const printing = new Set<string>();
  const printed = new Map<string, readonly string[]>();
  const servers = new DevServerAddresses();
  const pages = new Map<string, CodeServerPage>();
  const testCalls = new Set<string>();
  /** The report of each test run in the background; null until something says it. */
  const testReports = new Map<string, TestReport | null>();
  const stopAll = () => {
    for (const [toolId, command] of commands) {
      if (command.state === "running") command.state = "interrupted";
      servers.ended(toolId);
    }
  };
  for (const event of orderedCodeEvents(events)) {
    if (event.type === "tool_started") {
      const { tool } = event;
      started.set(event.toolId, tool.kind === "command" ? tool.command
        : tool.kind === "read" ? tool.path : tool.kind === "search" ? tool.query : event.name);
      if (mayPrintServerUrl(tool)) printing.add(event.toolId);
      if (startedTests(event) !== null) testCalls.add(event.toolId);
    } else if (event.type === "tool_finished") {
      if (!printing.has(event.toolId)) continue;
      const urls = announcedBy(event);
      printed.set(event.toolId, urls);
      servers.announced(urls);
      // Claude Code writes what the command prints to a file, which the agent reads afterwards.
      const unread = [...testReports].filter(([, report]) => report === null);
      if (unread.length === 1 && !testCalls.has(event.toolId)) testReports.set(unread[0][0], reportedTests(event));
    } else if (event.type === "text") {
      servers.mentioned(event.text);
    } else if (event.type === "background_command" && event.page) {
      pages.set(event.toolId, event.page);
    } else if (event.type === "background_command") {
      const command = started.get(event.toolId) ?? "";
      if (event.state !== "running") servers.ended(event.toolId);
      else if (isDevServerCommand(command)) servers.started(event.toolId, command, printed.get(event.toolId));
      if (testCalls.has(event.toolId)) testReports.set(event.toolId, reportedTests(event) ?? testReports.get(event.toolId) ?? null);
      commands.set(event.toolId, {
        command, state: event.state,
        ...(event.output ? { output: event.output } : {}), ...(event.truncated ? { truncated: true } : {}),
      });
    } else if (event.type === "resumed") stopAll();
  }
  if (!alive) stopAll();
  for (const [toolId, url] of servers.entries()) {
    const command = commands.get(toolId);
    const page = pages.get(toolId);
    if (command) command.server = { url, ...(page ? { page } : {}) };
  }
  for (const [toolId, report] of testReports) {
    const command = commands.get(toolId);
    if (command) command.tests = { report };
  }
  return commands;
}

/** Whether a command left in the background still runs, assuming the CLI does. */
export function hasBackgroundCommand(events: readonly CodeEvent[]): boolean {
  return [...codeBackgroundCommands(events, true).values()].some((command) => command.state === "running");
}
