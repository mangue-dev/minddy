import { CODE_SHARED_ON_REQUEST_CLIS, codeAccountsOf, isSharedOnRequest, type CodeSharedOnRequestCli } from "@/lib/code-agent/accounts";
import { CODE_AGENT_CLI_LABELS } from "@/lib/code-agent/capabilities";
import { parseCustomAgentCommand, type CustomAgentCommand } from "@/lib/code-agent/custom-agents";
import type { CodeCliStatus } from "@/lib/code-agent/desktop";
import { deleteCodeAccount, listCodeAccounts } from "@/lib/code-agent/engine/accounts";
import { addCustomAgent, shareCodeCli, shareCustomAgent } from "@/lib/code-agent/engine/custom-agents";
import { findCustomAgent, findOnPath } from "@/lib/code-agent/engine/detect";
import { findAccount } from "./accounts";

/**
 * The agents added to this machine by their command (MIN-1281), from its
 * terminal and nowhere else: whoever can write such a command runs programs
 * here, so minddy never takes one from another device.
 */

export const AGENT_USAGE = "minddy-runner agent add <name> <command> [arguments], minddy-runner agent share <name>, minddy-runner agent unshare <name>, minddy-runner agent remove <name>, or minddy-runner agent list";

/** `add "My agent" my-agent --acp`: the shell already parted the words, and each argument is kept as it is. */
export function parseAgentArguments(args: readonly string[]): { name: string; agent: CustomAgentCommand } {
  const [name = "", command, ...rest] = args;
  const agent = parseCustomAgentCommand({ command, args: rest });
  if (!name.trim() || !agent) throw new Error(`Usage: ${AGENT_USAGE}`);
  return { name: name.trim(), agent };
}

/** A program named alone, where this terminal finds it: the login shell the tools otherwise ask may know other folders. */
function onTerminalPath(command: string): string | null {
  return /[\\/]/.test(command) ? null : findOnPath(command, process.env);
}

/** The agents minddy finds by itself that are shared, then each added one with the command that starts it. */
export function agentLines(statuses: readonly CodeCliStatus[]): string[] {
  return [
    ...statuses.filter(({ cli, shared }) => shared && isSharedOnRequest(cli)).map(({ cli }) => `${CODE_AGENT_CLI_LABELS[cli]} (shared)`),
    ...(statuses.find(({ cli }) => cli === "acp")?.accounts ?? []).map(({ name, command, signedIn, shared }) =>
      `Agent "${name}": ${command ?? "no command"}${shared ? " (shared)" : ""}${signedIn === false ? " (program not found on this machine)" : ""}`),
  ];
}

/** `kimi`, `Kimi Code` or `Copilot`: an agent minddy finds by itself, by its command or its name. */
function foundAgent(name: string): CodeSharedOnRequestCli | null {
  const wanted = name.toLowerCase();
  if (wanted === "google antigravity") return "antigravity";
  return CODE_SHARED_ON_REQUEST_CLIS.find((cli) => cli === wanted || CODE_AGENT_CLI_LABELS[cli].toLowerCase() === wanted) ?? null;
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
  if (action === "share" || action === "unshare") {
    const name = rest.join(" ").trim();
    if (!name) throw new Error(`Usage: ${AGENT_USAGE}`);
    const held = findAccount(listCodeAccounts(config, "acp"), name);
    const shares = action === "share";
    const cli = held ? null : foundAgent(name);
    if (cli) {
      const label = CODE_AGENT_CLI_LABELS[cli];
      shareCodeCli(config, cli, shares);
      console.log(shares
        ? `${label} is shared: the members of the projects this machine is shared with can run it, with its account here and without the MCP servers you set up in it. Check that its provider's terms allow it.`
        : `${label} is no longer shared. Conversations other members have running with it go on until they stop.`);
      return;
    }
    if (!held) throw new Error(`No agent that can be shared is called "${name}" here.`);
    if (!shareCustomAgent(config, held, shares)) throw new Error(`The command of "${held.name}" could not be read. Remove the agent, then add it again.`);
    console.log(shares
      ? `"${held.name}" is shared: the members of the projects this machine is shared with can run it, with its account here and the MCP servers set up in it.`
      : `"${held.name}" is no longer shared. Conversations other members have running with it go on until they stop.`);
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
  const program = onTerminalPath(agent.command) ?? await findCustomAgent(agent);
  if (!program) throw new Error(`${agent.command} was not found on this machine.`);
  // Kept by its full path: the service that runs it may not have this terminal's PATH.
  const added = addCustomAgent(config, name, { ...agent, command: program });
  if (!added) throw new Error("This agent could not be added: its name has 40 characters at most, and a machine takes 10 agents.");
  console.log(`"${added.name}" is added. Sign in to it on this machine if it needs it. minddy offers it within a minute.`);
}
