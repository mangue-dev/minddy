import { readFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";

import { parseCustomAgentCommand, type CustomAgentCommand } from "@/lib/code-agent/custom-agents";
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

/** The program as the machine names it: `~` is the home folder of whoever runs it. */
export function customAgentProgram({ command }: CustomAgentCommand): string {
  return command.startsWith("~/") ? path.join(os.homedir(), command.slice(2)) : command;
}
