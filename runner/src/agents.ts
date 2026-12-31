import { codeAccountsOf } from "@/lib/code-agent/accounts";
import { parseCustomAgentCommand, type CustomAgentCommand } from "@/lib/code-agent/custom-agents";
import type { CodeCliStatus } from "@/lib/code-agent/desktop";
import { deleteCodeAccount, listCodeAccounts } from "@/lib/code-agent/engine/accounts";
import { addCustomAgent } from "@/lib/code-agent/engine/custom-agents";
import { findCustomAgent } from "@/lib/code-agent/engine/detect";
import { findAccount } from "./accounts";

/**
 * The agents added to this machine by their command (MIN-1281), from its
 * terminal and nowhere else: whoever can write such a command runs programs
 * here, so minddy never takes one from another device.
 */

export const AGENT_USAGE = "minddy-runner agent add <name> <command> [arguments], minddy-runner agent remove <name>, or minddy-runner agent list";

/** `add "My agent" my-agent --acp`: the shell already parted the words, and each argument is kept as it is. */
export function parseAgentArguments(args: readonly string[]): { name: string; agent: CustomAgentCommand } {
  const [name = "", command, ...rest] = args;
  const agent = parseCustomAgentCommand({ command, args: rest });
  if (!name.trim() || !agent) throw new Error(`Usage: ${AGENT_USAGE}`);
  return { name: name.trim(), agent };
}

/** Each added agent, with the command that starts it. */
export function agentLines(statuses: readonly CodeCliStatus[]): string[] {
  return (statuses.find(({ cli }) => cli === "acp")?.accounts ?? []).map(({ name, command, signedIn }) =>
    `Agent "${name}": ${command ?? "no command"}${signedIn === false ? " (program not found on this machine)" : ""}`);
}

/** The names of the added agents that can run. */
export function readyAgentNames(statuses: readonly CodeCliStatus[]): string[] {
  return codeAccountsOf(statuses.find(({ cli }) => cli === "acp"))
    .flatMap(({ name, signedIn }) => name && signedIn !== false ? [name] : []);
}

export async function runAgentCommand(config: string, args: readonly string[], detect: () => Promise<CodeCliStatus[]>): Promise<void> {
  const [action, ...rest] = args;
  if (action === "list") {
    const lines = agentLines(await detect());
    console.log(lines.length > 0 ? lines.join("\n") : `No agent added. To add one that speaks the Agent Client Protocol: ${AGENT_USAGE}`);
    return;
  }
  if (action === "remove") {
    const name = rest.join(" ").trim();
    if (!name) throw new Error(`Usage: ${AGENT_USAGE}`);
    const held = findAccount(listCodeAccounts(config, "acp"), name);
    if (!held) throw new Error(`No agent is called "${name}" here.`);
    if (!deleteCodeAccount(config, "acp", held.id)) throw new Error(`"${held.name}" could not be removed.`);
    console.log(`"${held.name}" is removed. Its conversations no longer continue; the program stays on this machine.`);
    return;
  }
  if (action !== "add") throw new Error(`Usage: ${AGENT_USAGE}`);
  const { name, agent } = parseAgentArguments(rest);
  if (findAccount(listCodeAccounts(config, "acp"), name)) throw new Error(`An agent is already called "${name}" here.`);
  if (!await findCustomAgent(agent)) throw new Error(`${agent.command} was not found on this machine.`);
  const added = addCustomAgent(config, name, agent);
  if (!added) throw new Error("This agent could not be added: its name has 40 characters at most, and a machine takes 10 agents.");
  console.log(`"${added.name}" is added. Sign in to it on this machine if it needs it. minddy offers it within a minute.`);
}
