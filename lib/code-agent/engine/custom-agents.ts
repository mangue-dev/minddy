import { readFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";

import { CODE_SHARED_ON_REQUEST_CLIS, type CodeSharedOnRequestCli } from "@/lib/code-agent/accounts";
import { parseCustomAgentCommand, type CustomAgentCommand } from "@/lib/code-agent/custom-agents";
import { record } from "@/lib/code-agent/desktop";
import { addCodeAccount, codeAccountPath, deleteCodeAccount, type CodeStoredAccount } from "./accounts";
import { writeFileAtomic } from "./atomic-file";

/**
 * Where the agents a person added are kept (MIN-1281): listed with the
 * accounts (accounts.ts), each with its command in its own folder.
 */

const FILE = "agent.json";

export function readCustomAgent(folder: string): CustomAgentCommand | null {
  try {
    return parseCustomAgentCommand(JSON.parse(readFileSync(path.join(folder, FILE), "utf8")));
  } catch {
    return null;
  }
}

/** Adds an agent to this machine. Null when its name or its command is not one, or there are too many. */
export function addCustomAgent(data: string, name: string, command: CustomAgentCommand): CodeStoredAccount | null {
  const parsed = parseCustomAgentCommand(command);
  const account = parsed && addCodeAccount(data, "acp", name);
  if (!parsed || !account) return null;
  try {
    writeFileAtomic(path.join(codeAccountPath(data, account), FILE), `${JSON.stringify(parsed, null, 2)}\n`);
  } catch (error) {
    // An agent without its command could not start.
    deleteCodeAccount(data, "acp", account.id);
    throw error;
  }
  return account;
}

/** Whether the members a machine is shared with may run the agent (MIN-1215): its owner says so on that machine. */
export function isCustomAgentShared(folder: string): boolean {
  try {
    return record(JSON.parse(readFileSync(path.join(folder, FILE), "utf8")))?.shared === true;
  } catch {
    return false;
  }
}

/** Shares an added agent with those members, or stops. False when its command does not read. */
export function shareCustomAgent(data: string, account: CodeStoredAccount, shared: boolean): boolean {
  const folder = codeAccountPath(data, account);
  const agent = readCustomAgent(folder);
  if (!agent) return false;
  writeFileAtomic(path.join(folder, FILE), `${JSON.stringify({ ...agent, ...(shared ? { shared } : {}) }, null, 2)}\n`);
  return true;
}

const SHARED_FILE = "shared-agents.json";

/** The CLIs of `CODE_SHARED_ON_REQUEST_CLIS` that this machine's owner shares. */
function sharedCodeClis(data: string): CodeSharedOnRequestCli[] {
  try {
    const clis = record(JSON.parse(readFileSync(path.join(data, SHARED_FILE), "utf8")))?.clis;
    return Array.isArray(clis) ? CODE_SHARED_ON_REQUEST_CLIS.filter((cli) => clis.includes(cli)) : [];
  } catch {
    return [];
  }
}

/** Whether those members may run one of them, which no command adds: its owner says so on that machine too. */
export function isCodeCliShared(data: string, cli: CodeSharedOnRequestCli): boolean {
  return sharedCodeClis(data).includes(cli);
}

export function shareCodeCli(data: string, cli: CodeSharedOnRequestCli, shared: boolean): void {
  const others = sharedCodeClis(data).filter((other) => other !== cli);
  writeFileAtomic(path.join(data, SHARED_FILE), `${JSON.stringify({ clis: shared ? [...others, cli] : others }, null, 2)}\n`);
}

/** The program as the machine names it: `~` is the home folder of whoever runs it. */
export function customAgentProgram({ command }: CustomAgentCommand): string {
  return command.startsWith("~/") ? path.join(os.homedir(), command.slice(2)) : command;
}
