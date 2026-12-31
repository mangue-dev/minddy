import { isAcpCli } from "./acp-profiles";
import { CODE_AGENT_CLI_LABELS, type CodeAgentCapabilities, type CodeAgentCli } from "./capabilities";

/**
 * Several accounts of one CLI on a machine (MIN-1280): two Claude
 * subscriptions, a personal and a work ChatGPT plan. The main account is the
 * one the person signed their CLI in with, in a terminal; its id is null
 * everywhere. The others are signed in from minddy, each in a folder of its
 * own on that machine (engine/accounts.ts), and exist there only.
 *
 * Client-safe, and in the desktop shell's bundle: no zod here.
 */

/**
 * The CLIs that take several accounts. OpenCode keeps every provider's sign-in
 * in one place already. The agents a person adds themselves (`acp`, MIN-1281)
 * are held the same way: each is an entry of that machine alone, with its name
 * and its folder, where its command is kept (engine/custom-agents.ts).
 */
export const CODE_ACCOUNT_CLIS = ["claude", "codex", "acp"] as const satisfies readonly CodeAgentCli[];
export type CodeAccountCli = (typeof CODE_ACCOUNT_CLIS)[number];

export function hasCodeAccounts(cli: CodeAgentCli): cli is CodeAccountCli {
  return (CODE_ACCOUNT_CLIS as readonly string[]).includes(cli);
}

/** Whether a CLI runs without an account being named. `acp` is no CLI by itself: only the agents added to it are. */
export function hasMainCodeAccount(cli: CodeAgentCli): boolean {
  return cli !== "acp";
}

/**
 * The CLIs a shared machine keeps from its members until its owner says
 * otherwise on it (MIN-1281): their providers may not let a plan be used by
 * other people. Claude Code and Codex come with the machine (MIN-1215).
 */
export const CODE_SHARED_ON_REQUEST_CLIS = ["antigravity", "copilot", "kimi"] as const satisfies readonly CodeAgentCli[];
export type CodeSharedOnRequestCli = (typeof CODE_SHARED_ON_REQUEST_CLIS)[number];

export function isSharedOnRequest(cli: CodeAgentCli): cli is CodeSharedOnRequestCli {
  return (CODE_SHARED_ON_REQUEST_CLIS as readonly string[]).includes(cli);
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
  /** False when it must sign in first, or when the command of an added agent is not found; null when its CLI could not say. */
  signedIn: boolean | null;
  /** An agent over ACP, minddy's or an added one, that its owner lets the members its machine is shared with run. */
  shared?: boolean;
}

/** The accounts ready on a machine, as it reports them to the account's other devices. */
export type CodeReadyAccounts = Partial<Record<CodeAgentCli, Array<Pick<CodeAccountChoice, "id" | "name" | "shared">>>>;

/**
 * Whether a member may run an agent on a machine shared with them: a CLI with
 * its own sign-in, never an account its owner added, and one that speaks ACP
 * once its owner shared it. OpenCode cannot leave the owner's MCP servers out.
 */
export function isAgentForMembers(ready: CodeReadyAccounts | undefined, cli: CodeAgentCli, accountId: string | null): boolean {
  if (isAcpCli(cli)) return (ready?.[cli] ?? []).some((account) => account.id === accountId && account.shared === true);
  return cli !== "opencode" && accountId === null;
}

/** The added agents a machine shares, for the members it is shared with (MIN-1215). */
export function sharedAddedAgents(ready: CodeReadyAccounts | undefined): Array<Pick<CodeAccountChoice, "id" | "name">> {
  return (ready?.acp ?? []).filter(({ shared }) => shared === true).map(({ id, name }) => ({ id, name }));
}

/** What a machine found of a CLI, as far as its accounts go. */
interface AccountStatus {
  cli: CodeAgentCli;
  installed: boolean;
  signedIn: boolean | null;
  shared?: boolean;
  accounts?: ReadonlyArray<{ id: string; name: string; signedIn: boolean | null; shared?: boolean }>;
}

/** Every account of a CLI on this computer, the main one first. */
export function codeAccountsOf(status: AccountStatus | null | undefined): CodeAccountChoice[] {
  if (!status) return [];
  return [...(hasMainCodeAccount(status.cli) ? [{ id: null, name: null, signedIn: status.signedIn, ...(status.shared ? { shared: true } : {}) }] : []),
    ...(status.accounts ?? []).map(({ id, name, signedIn, shared }) => ({ id, name, signedIn, ...(shared ? { shared } : {}) }))];
}

/** Every account of a CLI on a machine elsewhere: those it declared ready. */
export function declaredCodeAccounts(ready: CodeReadyAccounts | undefined, cli: CodeAgentCli): CodeAccountChoice[] {
  // A machine that declares none has the main account alone.
  return (ready?.[cli] ?? (hasMainCodeAccount(cli) ? [{ id: null, name: null }] : [])).map((account) => ({ ...account, signedIn: true }));
}

/** How an agent is called: an added one by the name its person gave it, a CLI by its own. */
export function codeAgentName(cli: CodeAgentCli, accounts: ReadonlyArray<Pick<CodeAccountChoice, "id" | "name">>, accountId: string | null): string {
  const added = cli === "acp" ? accounts.find((account) => account.id === accountId)?.name : null;
  return added ?? CODE_AGENT_CLI_LABELS[cli];
}

/**
 * What a machine elsewhere declared of a CLI, for one of its accounts. Its
 * first ready account speaks for all of them. Added agents share what minddy
 * can do with them but not their models: those of the others are not known.
 */
export function declaredCodeCapabilities(
  device: { capabilities: Partial<Record<CodeAgentCli, CodeAgentCapabilities>>; accounts?: CodeReadyAccounts } | null | undefined,
  cli: CodeAgentCli, accountId: string | null): CodeAgentCapabilities | null {
  const declared = device?.capabilities[cli] ?? null;
  if (!declared || cli !== "acp" || (device?.accounts?.acp?.[0]?.id ?? null) === accountId) return declared;
  return { ...declared, models: [], defaultModel: null };
}

/** What a heartbeat says of the CLIs and accounts ready on a machine. */
export function readyCodeClis(statuses: readonly AccountStatus[]): { clis: CodeAgentCli[]; accounts: CodeReadyAccounts } {
  const accounts: CodeReadyAccounts = {};
  const clis = statuses.filter((status) => status.installed).flatMap((status) => {
    const ready = codeAccountsOf(status).filter((account) => account.signedIn !== false);
    if (ready.length === 0) return [];
    // The main account alone goes without saying, unless it is shared.
    if (ready.length > 1 || ready[0]!.id !== null || ready[0]!.shared) accounts[status.cli] = ready.map(({ id, name, shared }) => ({ id, name, ...(shared ? { shared } : {}) }));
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
