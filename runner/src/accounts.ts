import { spawn } from "node:child_process";

import { hasCodeAccounts, CODE_ACCOUNT_CLIS, type CodeAccountCli } from "@/lib/code-agent/accounts";
import { CODE_AGENT_CLI_LABELS } from "@/lib/code-agent/capabilities";
import type { CodeCliStatus } from "@/lib/code-agent/desktop";
import { addCodeAccount, codeAccountEnv, listCodeAccounts, openCodeAccount, type CodeStoredAccount } from "@/lib/code-agent/engine/accounts";
import { findCodeCli } from "@/lib/code-agent/engine/detect";
import { removeCodeCliAccount } from "@/lib/code-agent/engine/login";
import { toolCommand, toolEnvironment } from "@/lib/code-agent/engine/tools";
import { runnerCliLoginCommand } from "@/lib/code-agent/runner-install";

/**
 * The accounts added to a CLI on this machine (MIN-1280), from its terminal:
 * the runner has no window, so its owner names them and signs them in here,
 * where the CLI's own sign-in takes over the terminal.
 */

export const ACCOUNT_USAGE = "minddy-runner account add|login|remove <claude|codex> <name>, or minddy-runner account list";

/** `add claude Work laptop` names the account "Work laptop", quoted or not. */
export function parseAccountArguments(args: readonly string[]): { cli: CodeAccountCli; name: string } {
  const [cli, ...words] = args;
  // An added agent is no account: `minddy-runner agent` keeps those (agents.ts).
  const known = CODE_ACCOUNT_CLIS.find((candidate) => candidate !== "acp" && candidate === cli?.toLowerCase());
  const name = words.join(" ").trim();
  if (!known || !name) throw new Error(`Usage: ${ACCOUNT_USAGE}`);
  return { cli: known, name };
}

/** The account a person names: names are theirs to repeat, so the last one is not guessed at. */
export function findAccount(accounts: readonly CodeStoredAccount[], name: string): CodeStoredAccount | null {
  const wanted = name.toLowerCase();
  const matches = accounts.filter((account) => account.name.toLowerCase() === wanted || account.id === wanted);
  if (matches.length > 1) {
    throw new Error(`Several accounts are called "${name}". Give the id of one instead: ${matches.map(({ id }) => id).join(", ")}.`);
  }
  return matches[0] ?? null;
}

/** Runs the CLI's sign-in in this terminal; true when it ended well. */
async function signIn(account: CodeStoredAccount): Promise<boolean> {
  const label = CODE_AGENT_CLI_LABELS[account.cli];
  const executable = await findCodeCli(account.cli);
  if (!executable) throw new Error(`${label} is not installed on this machine.`);
  const opened = await openCodeAccount(account.cli, account.id);
  if (!opened) throw new Error(`The folder of "${account.name}" could not be prepared.`);
  const env = { ...await toolEnvironment(), ...codeAccountEnv(account.cli, opened.folder) };
  const [, ...args] = runnerCliLoginCommand(account.cli).split(" ");
  const launch = toolCommand([executable, ...args], env);
  return new Promise((resolve, reject) => {
    const child = spawn(launch.command, launch.args, {
      stdio: "inherit", env, windowsVerbatimArguments: launch.windowsVerbatimArguments,
    });
    child.once("error", reject);
    child.once("close", (code) => resolve(code === 0));
  });
}

function signInCommand({ cli, name }: Pick<CodeStoredAccount, "cli" | "name">): string {
  return `minddy-runner account login ${cli} ${JSON.stringify(name)}`;
}

/** Each account added to a CLI, and what signs in the ones that are not. */
export function accountLines(statuses: readonly CodeCliStatus[]): string[] {
  return statuses.filter(({ cli }) => cli !== "acp").flatMap(({ cli, accounts = [] }) => accounts.map(({ name, email, signedIn }) => {
    const title = `${CODE_AGENT_CLI_LABELS[cli]}, account "${name}"${email ? ` (${email})` : ""}`;
    return signedIn === false && hasCodeAccounts(cli)
      ? `${title}: not signed in. Run: ${signInCommand({ cli, name })}`
      : `${title}: ${signedIn ? "signed in" : "its CLI could not say whether it is signed in"}.`;
  }));
}

export async function runAccountCommand(config: string, args: readonly string[], detect: () => Promise<CodeCliStatus[]>): Promise<void> {
  const [action, ...rest] = args;
  if (action === "list") {
    const lines = accountLines(await detect());
    console.log(lines.length > 0 ? lines.join("\n") : `No account added. Each CLI uses the one it is signed in with. To add another: ${ACCOUNT_USAGE}`);
    return;
  }
  if (action !== "add" && action !== "login" && action !== "remove") throw new Error(`Usage: ${ACCOUNT_USAGE}`);
  const { cli, name } = parseAccountArguments(rest);
  const label = CODE_AGENT_CLI_LABELS[cli];
  const held = findAccount(listCodeAccounts(config, cli), name);
  if (action === "remove") {
    if (!held) throw new Error(`${label} has no account called "${name}" here.`);
    if (!await removeCodeCliAccount(cli, held.id)) throw new Error(`"${held.name}" could not be removed.`);
    console.log(`"${held.name}" is signed out and removed. Its conversations no longer continue with it.`);
    return;
  }
  if (action === "add" && held) throw new Error(`${label} already has an account called "${held.name}". To sign it in again: ${signInCommand(held)}`);
  if (action === "login" && !held) throw new Error(`${label} has no account called "${name}" here.`);
  if (!await findCodeCli(cli)) throw new Error(`${label} is not installed on this machine.`);
  const account = held ?? addCodeAccount(config, cli, name);
  if (!account) throw new Error("This account could not be added: its name has 40 characters at most, and a CLI takes 10 accounts.");
  if (!await signIn(account)) throw new Error(`${label} did not sign in. To try again: ${signInCommand(account)}`);
  console.log(`"${account.name}" is ready. minddy offers it within a minute.`);
}
