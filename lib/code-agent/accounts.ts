import type { CodeAgentCli } from "./capabilities";

/**
 * Several accounts of one CLI on a machine (MIN-1280): two Claude
 * subscriptions, a personal and a work ChatGPT plan. The main account is the
 * one the person signed their CLI in with, in a terminal; its id is null
 * everywhere. The others are signed in from minddy, each in a folder of its
 * own on that machine (engine/accounts.ts), and exist there only.
 *
 * Client-safe, and in the desktop shell's bundle: no zod here.
 */

/** The CLIs that take several accounts. OpenCode keeps every provider's sign-in in one place already. */
export const CODE_ACCOUNT_CLIS = ["claude", "codex"] as const satisfies readonly CodeAgentCli[];
export type CodeAccountCli = (typeof CODE_ACCOUNT_CLIS)[number];

export function hasCodeAccounts(cli: CodeAgentCli): cli is CodeAccountCli {
  return (CODE_ACCOUNT_CLIS as readonly string[]).includes(cli);
}

/** Accounts one machine adds to a CLI at most. */
export const CODE_ACCOUNTS_MAX = 10;
export const CODE_ACCOUNT_NAME_MAX = 40;

/** Made by the machine. It becomes a folder name, so nothing else is ever taken for one. */
export const CODE_ACCOUNT_ID = /^[0-9a-f]{12}$/;

export function parseCodeAccountId(value: unknown): string | null {
  return typeof value === "string" && CODE_ACCOUNT_ID.test(value) ? value : null;
}

/** A name on one line, or null. */
export function parseCodeAccountName(value: unknown): string | null {
  if (typeof value !== "string") return null;
  // oxlint-disable-next-line no-control-regex -- a terminal prints the name: it keeps no control character
  const name = value.replace(/[\u0000-\u001f\u007f-\u009f]+/g, " ").trim();
  return name && name.length <= CODE_ACCOUNT_NAME_MAX ? name : null;
}

/** An account a conversation can run with. `id` and `name` are null for the main one. */
export interface CodeAccountChoice {
  id: string | null;
  name: string | null;
  /** False when it must sign in first; null when its CLI could not say. */
  signedIn: boolean | null;
}

/** The accounts ready on a machine, as it reports them to the account's other devices. */
export type CodeReadyAccounts = Partial<Record<CodeAgentCli, Array<Pick<CodeAccountChoice, "id" | "name">>>>;

/** What a machine found of a CLI, as far as its accounts go. */
interface AccountStatus {
  cli: CodeAgentCli;
  installed: boolean;
  signedIn: boolean | null;
  accounts?: ReadonlyArray<{ id: string; name: string; signedIn: boolean | null }>;
}

/** Every account of a CLI on this computer, the main one first. */
export function codeAccountsOf(status: AccountStatus | null | undefined): CodeAccountChoice[] {
  if (!status) return [];
  return [{ id: null, name: null, signedIn: status.signedIn },
    ...(status.accounts ?? []).map(({ id, name, signedIn }) => ({ id, name, signedIn }))];
}

/** Every account of a CLI on a machine elsewhere: those it declared ready. */
export function declaredCodeAccounts(ready: CodeReadyAccounts | undefined, cli: CodeAgentCli): CodeAccountChoice[] {
  // A machine that declares none has the main account alone.
  return (ready?.[cli] ?? [{ id: null, name: null }]).map((account) => ({ ...account, signedIn: true }));
}

/** What a heartbeat says of the CLIs and accounts ready on a machine. */
export function readyCodeClis(statuses: readonly AccountStatus[]): { clis: CodeAgentCli[]; accounts: CodeReadyAccounts } {
  const accounts: CodeReadyAccounts = {};
  const clis = statuses.filter((status) => status.installed).flatMap((status) => {
    const ready = codeAccountsOf(status).filter((account) => account.signedIn !== false);
    if (ready.length === 0) return [];
    // The main account alone goes without saying.
    if (ready.length > 1 || ready[0]!.id !== null) accounts[status.cli] = ready.map(({ id, name }) => ({ id, name }));
    return [status.cli];
  });
  return { clis, accounts };
}

/**
 * The account a new conversation starts with: the one last used, for as long
 * as the machine has it, else the first one signed in.
 */
export function defaultCodeAccount(accounts: readonly CodeAccountChoice[], preferred: string | null | undefined): string | null {
  if (preferred !== undefined && accounts.some((account) => account.id === preferred)) return preferred;
  return (accounts.find((account) => account.signedIn !== false) ?? accounts[0])?.id ?? null;
}
