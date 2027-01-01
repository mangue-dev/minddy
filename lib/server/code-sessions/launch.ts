import "server-only";

import { declaredCodeAccounts, declaredCodeCapabilities, defaultCodeAccount, type CodeAccountChoice } from "@/lib/code-agent/accounts";
import {
  CODE_AGENT_CLI_LABELS, CODE_AGENT_CLIS, codePermissionModeForKind, type CodeAgentCli,
} from "@/lib/code-agent/capabilities";
import { CODE_PREFERENCES_META_KEY, parseCodePreferences } from "@/lib/code-agent/cli-preference";
import { issueCodeContext } from "@/lib/code-agent/code-draft";
import { codeModelFullName, needsCodeModel, restoreCodeChoice } from "@/lib/code-agent/model-options";
import {
  canRunCodeProject, CODE_COMMAND_TTL_MS, isCodeDeviceOnline, isCodeMachineUsableIn, type CodeCommandFailure,
  type CodeCommandState, type CodeDevice,
} from "@/lib/code-agent/remote";
import { shownCodeStatus } from "@/lib/code-agent/running-agents";
import { CODE_TITLE_SOURCE_MAX_CHARS, type CodeSession } from "@/lib/code-agent/sessions";
import { turnKindOf } from "@/lib/code-agent/turn-kind";
import { issueIdentifier } from "@/lib/issue-constants";
import { buildShortIssuePrompt, suggestedBranchName } from "@/lib/issue-prompt";
import type { IssueStatusValue } from "@/lib/issue-validation";
import { parsePlan } from "@/lib/plan";
import { resolvePromptCopyAutoStart, shouldAutoStartOnPromptCopy } from "@/lib/prompt-copy-auto-start";
import { afterOrNow } from "@/lib/server/after-safe";
import { updateIssueForAgent } from "@/lib/server/agent/issue-operations";
import { issueStore } from "@/lib/server/issue-store";
import { checkSessionRateLimit } from "@/lib/server/session-rate-limit";
import { getServiceClient } from "@/lib/supabase-service";
import { createCodeCommand, listCodeDevices, readCodeCommand } from "./remote";
import { archiveCodeSession, createCodeSession, listCodeSessions } from "./repository";
import { titleCodeSession, writesOwnCodeTitle } from "./title";

/**
 * Starts a code agent conversation for someone who asked Numo for one
 * (MIN-1435). It is the conversation the launch window starts from another
 * device: same session, same `start` command, same prompt for an issue, and
 * the person's last choices of agent, model, permissions and worktree, which
 * their account keeps.
 *
 * The launch window remembers the computer of each project on the device
 * alone. Here the person's latest conversation in the project says it, and
 * they are asked when it does not.
 */

/** What an issue's agent can be asked without words of the person's own. */
export const CODE_LAUNCH_TASKS = ["implement", "plan", "verify"] as const;
export type CodeLaunchTask = (typeof CODE_LAUNCH_TASKS)[number];

export interface CodeLaunch {
  userId: string;
  /** The caller checked that the person can write in it. */
  project: { id: string; key: string };
  issueId: string | null;
  /** On an issue without instructions. */
  task: CodeLaunchTask;
  /** What the person asked for; on an issue, it replaces the task. */
  instructions: string | null;
  /** A computer's name or id, when the person named one. */
  computer: string | null;
  /** An agent's name or CLI id, when the person named one. */
  agent: string | null;
  /** The person wants one more although an agent of theirs is at work on the issue. */
  another: boolean;
  locale: string;
}

export interface CodeLaunchRefusal {
  ok: false;
  code: string;
  message: string;
  details?: Record<string, unknown>;
}

export interface CodeLaunched {
  ok: true;
  sessionId: string;
  /** `starting`: the computer took the message and has not said that its agent runs yet. `cloning`: it gets the repository first. */
  state: "started" | "starting" | "cloning";
  agent: string;
  model: string | null;
  computer: string;
  /** The issue went to In progress, as it does when the person launches the agent themselves. */
  issueStarted: boolean;
}

const refused = (code: string, message: string, details?: Record<string, unknown>): CodeLaunchRefusal =>
  ({ ok: false, code, message, ...(details ? { details } : {}) });

/** How Numo names a computer; someone else's has no name of its own here. */
export function codeComputerName(device: CodeDevice): string {
  if (device.owner) return `${device.owner.name}'s computer`;
  return device.name ?? (device.kind === "runner" ? "Remote computer" : "Desktop app") + (device.platform ? ` (${device.platform})` : "");
}

const listed = (devices: readonly CodeDevice[]) => ({
  computers: devices.map((device) => ({ computer_id: device.id, name: codeComputerName(device), online: isCodeDeviceOnline(device) })),
});

const same = (left: string, right: string) => left.trim().toLowerCase() === right.trim().toLowerCase();

/** An agent ready on a computer. Each one its owner added (`acp`) is an agent of its own. */
interface ReadyAgent {
  cli: CodeAgentCli;
  name: string;
  accounts: CodeAccountChoice[];
}

function readyAgents(device: CodeDevice): ReadyAgent[] {
  return CODE_AGENT_CLIS.filter((cli) => device.clis.includes(cli)).flatMap((cli): ReadyAgent[] => {
    const accounts = declaredCodeAccounts(device.accounts, cli);
    return cli === "acp"
      ? accounts.map((account) => ({ cli, name: account.name ?? CODE_AGENT_CLI_LABELS.acp, accounts: [account] }))
      : [{ cli, name: CODE_AGENT_CLI_LABELS[cli], accounts }];
  });
}

const isAgent = (agent: ReadyAgent, wanted: string) =>
  same(agent.name, wanted) || (agent.cli !== "acp" && same(agent.cli, wanted));

/** The computer that runs the conversation, or what the person must settle first. */
function pickComputer(devices: readonly CodeDevice[], launch: CodeLaunch, recent: readonly CodeSession[]): CodeDevice | CodeLaunchRefusal {
  if (devices.length === 0) {
    return refused("no_computer", "The user has no computer connected to minddy. The code agent runs from the minddy desktop app, " +
      "or on a computer added in Settings → Code. Tell them.");
  }
  const { computer, agent } = launch;
  const named = computer ? devices.filter((device) => device.id === computer || same(codeComputerName(device), computer)) : devices;
  if (named.length === 0) return refused("unknown_computer", "The user has no computer with this name.", listed(devices));

  const online = named.filter((device) => isCodeDeviceOnline(device));
  if (online.length === 0) {
    return refused("computer_offline", "No computer that could run the agent is online. Ask the user to open minddy on one.", listed(named));
  }
  const ready = online.filter((device) => readyAgents(device).some((candidate) => !agent || isAgent(candidate, agent)));
  if (ready.length === 0) {
    const agents = [...new Set(online.flatMap((device) => readyAgents(device).map(({ name }) => name)))];
    return agents.length === 0
      ? refused("no_agent", "No code agent is installed and signed in on the user's computers online. They set one up in Settings → Code.")
      : refused("agent_missing", "This agent is not ready on the user's computers online. Ask whether another one will do.", { agents });
  }
  const fit = ready.filter((device) => canRunCodeProject(device, launch.project.id));
  if (fit.length === 0) {
    return refused("no_folder", "The project's folder is not linked on this computer. The user chooses it in Project settings → Code, " +
      "or gives you its full path for link_project_folder.", listed(ready));
  }
  const last = recent.find((session) => fit.some((device) => device.id === session.deviceId));
  if (last) return fit.find((device) => device.id === last.deviceId)!;
  const own = fit.filter((device) => device.owner === null);
  const candidates = own.length > 0 ? own : fit;
  return candidates.length === 1 ? candidates[0]!
    : refused("several_computers", "Several computers can run it. Ask the user which one, then pass its computer_id.", listed(candidates));
}

interface LaunchedIssue {
  id: string;
  identifier: string;
  title: string;
  status: IssueStatusValue;
  hasPlan: boolean;
}

async function readIssue({ userId, project }: CodeLaunch, issueId: string): Promise<LaunchedIssue | null> {
  const { data, error } = await issueStore(getServiceClient(), userId).select("id, number, title, status, plan, project_id")
    .eq("id", issueId).eq("project_id", project.id).is("deleted_at", null).maybeSingle();
  if (error) throw new Error("Unable to read the issue to launch an agent on");
  if (!data) return null;
  const row = data as unknown as { id: string; number: number; title: string; status: IssueStatusValue; plan: string | null };
  return {
    id: row.id, identifier: issueIdentifier(project.key, row.number), title: row.title, status: row.status,
    hasPlan: parsePlan(row.plan).tasks.length > 0,
  };
}

async function readUserMetadata(userId: string): Promise<Record<string, unknown>> {
  const { data, error } = await getServiceClient().auth.admin.getUserById(userId);
  if (error || !data.user) throw new Error("Unable to read the account's agent choices");
  return data.user.user_metadata ?? {};
}

const FAILURES: Record<CodeCommandFailure, readonly [code: string, message: string]> = {
  device_offline: ["computer_offline", "The computer did not answer. Ask the user to check that minddy is open on it."],
  not_running: ["launch_failed", "The agent could not start on this computer."],
  clone_failed: ["clone_failed", "The computer could not clone the project's repository: check its access to it."],
  busy: ["computer_busy", "This computer runs as many conversations as it can. Try again once one has ended."],
  not_shared: ["not_shared", "This computer is not shared with the user for this project and this agent."],
  no_repo: ["no_folder", "The project's folder is no longer found on this computer. The user chooses it again in Project settings → Code."],
  cli_missing: ["agent_missing", "This agent is no longer installed on the computer, or is signed out."],
  account_missing: ["account_missing", "The agent's account is no longer on this computer."],
  unsupported: ["computer_outdated", "minddy is too old on this computer: it must be updated first."],
  invalid_model: ["no_model", "The agent no longer offers the user's model. They choose another one when they launch it from an issue or the Agents page."],
  failed: ["launch_failed", "The agent could not start on this computer."],
  worktree_failed: ["worktree_failed", "The worktree of the conversation could not be made in the project's folder."],
  fork: ["launch_failed", "The agent could not start on this computer."],
};

const COMMAND_POLL_MS = 1_000;
/** A little over the time a command has to be taken: one still waiting by then has expired, and reads as failed. */
const COMMAND_WAIT_MS = CODE_COMMAND_TTL_MS + 5_000;

/**
 * Follows the command until the computer says how it went. One that took it
 * and is still at it after the wait counts as started, as in the launch
 * window. A read that failed is tried again: the agent may well be running.
 */
async function outcomeOf(userId: string, commandId: string, pollMs: number): Promise<CodeCommandState | null> {
  const deadline = Date.now() + COMMAND_WAIT_MS;
  for (;;) {
    await new Promise((resolve) => setTimeout(resolve, pollMs));
    const state = await readCodeCommand(userId, commandId).catch(() => null);
    if (state && (state.status === "done" || state.status === "failed" || state.cloning)) return state;
    if (Date.now() >= deadline) return state;
  }
}

/** Implementing an issue starts it, unless the person turned that off (MIN-20). */
async function startIssue(userId: string, issue: LaunchedIssue, metadata: Record<string, unknown>): Promise<boolean> {
  if (!resolvePromptCopyAutoStart(metadata) || !shouldAutoStartOnPromptCopy(issue.status)) return false;
  try {
    const { result } = await updateIssueForAgent({
      issueId: issue.id, actorId: userId, input: { status: "in_progress" }, viaAssistant: true,
    });
    return result?.ok === true;
  } catch (error) {
    // The agent is at work: its launch did not fail because of this.
    console.error("[code-launch] issue not started:", (error as Error).message);
    return false;
  }
}

/** Launches a minute for one person: far beyond anyone's requests, short of a model that loops. */
const LAUNCHES_PER_MINUTE = 10;

export async function launchCodeAgent(launch: CodeLaunch,
  { pollMs = COMMAND_POLL_MS }: { pollMs?: number } = {}): Promise<CodeLaunched | CodeLaunchRefusal> {
  const { userId, project, issueId } = launch;
  const instructions = launch.instructions?.trim() || null;
  if (!issueId && !instructions) {
    return refused("nothing_to_do", "Pass the issue to work on, or instructions that say what the user asked for.");
  }
  const rate = checkSessionRateLimit(userId, "numo-code-launch", { limit: LAUNCHES_PER_MINUTE });
  if (!rate.allowed) return refused("rate_limited", `Too many launches. Try again in ${Math.max(1, rate.retryAfter)} s.`);

  const [issue, devices, recent, metadata] = await Promise.all([
    issueId ? readIssue(launch, issueId) : null,
    listCodeDevices(userId),
    listCodeSessions(userId, { projectId: project.id, mine: true, limit: 20 }),
    readUserMetadata(userId),
  ]);
  if (issueId && !issue) return refused("issue_not_found", "Issue not found in this project.");

  // Two agents would do the same work on the same code.
  const now = Date.now();
  const working = issue && !launch.another ? recent.find((session) => session.issueId === issue.id
    && ["running", "waiting_input"].includes(shownCodeStatus(session, now))) : undefined;
  if (working) {
    return refused("already_working", "An agent of the user's is already at work on this issue. Tell them, and pass another: true only if they want a second one.",
      { conversation_id: working.id });
  }

  const device = pickComputer(devices.filter((candidate) => isCodeMachineUsableIn(candidate, project.id)), launch, recent);
  if ("ok" in device) return device;

  const preferences = parseCodePreferences(metadata[CODE_PREFERENCES_META_KEY]);
  const agents = readyAgents(device);
  const agent = (launch.agent ? agents.find((candidate) => isAgent(candidate, launch.agent!))
    : agents.find((candidate) => candidate.cli === preferences?.cli) ?? agents[0])!;
  const { cli } = agent;
  const accountId = defaultCodeAccount(agent.accounts,
    recent.find((session) => session.deviceId === device.id && session.cli === cli)?.accountId);
  const capabilities = declaredCodeCapabilities(device, cli, accountId);
  const stored = preferences?.models[cli] ?? null;
  const { model, effort } = restoreCodeChoice(capabilities, stored);
  if (needsCodeModel(capabilities, model)) {
    return refused("no_model", `The user has not chosen a model for ${agent.name} yet. They choose it when they launch it from an issue or the Agents page.`);
  }
  const choices = {
    model, effort, fastMode: stored?.fast === true,
    permissionMode: preferences?.permission ? codePermissionModeForKind(capabilities, preferences.permission)?.id ?? null : null,
  };

  const action = instructions ? "custom" as const : launch.task;
  const text = issue
    ? buildShortIssuePrompt(issue, action, { hasPlan: issue.hasPlan, ...(instructions ? { request: instructions } : {}) })
    : instructions!;
  const session = await createCodeSession(userId, {
    projectId: project.id, origin: issue ? "issue" : "free", issueId: issue?.id ?? null, cli, deviceId: device.id,
    title: (issue?.title ?? text.split("\n", 1)[0]!).trim().slice(0, 200) || null,
    turnKind: issue ? turnKindOf(action, { hasPlan: issue.hasPlan }) : null, accountId, ...choices,
  });
  if (!session.ok) {
    return session.reason === "account" ? refused(...FAILURES.not_shared)
      : refused("not_allowed", "The user cannot start an agent on this project or issue.");
  }

  const fail = async (reason: CodeCommandFailure): Promise<CodeLaunchRefusal> => {
    // Nothing reached the agent: the empty conversation goes away.
    await archiveCodeSession(session.row);
    return refused(...FAILURES[reason]);
  };
  let command: Awaited<ReturnType<typeof createCodeCommand>>;
  try {
    command = await createCodeCommand(session.row, {
      kind: "start", text, ...choices, worktree: preferences?.worktree === true,
      branch: issue ? suggestedBranchName(issue.identifier, issue.title) : null,
      context: issue
        ? issueCodeContext({ issueId: issue.id, projectId: project.id, identifier: issue.identifier, title: issue.title })
        : { projectId: project.id },
    });
  } catch (error) {
    await archiveCodeSession(session.row);
    throw error;
  }
  if (!command.ok) return fail(command.reason === "attachment" ? "failed" : command.reason);

  const outcome = await outcomeOf(userId, command.command.id, pollMs);
  if (outcome?.status === "failed") return fail(outcome.reason ?? "failed");

  if (!writesOwnCodeTitle(cli)) {
    afterOrNow(() => titleCodeSession({
      row: session.row, userId, message: text.slice(0, CODE_TITLE_SOURCE_MAX_CHARS), locale: launch.locale,
    }));
  }
  return {
    ok: true,
    sessionId: session.row.id,
    state: outcome?.status === "done" ? "started" : outcome?.cloning ? "cloning" : "starting",
    agent: agent.name,
    model: codeModelFullName(capabilities, model),
    computer: codeComputerName(device),
    issueStarted: issue !== null && action === "implement" && await startIssue(userId, issue, metadata),
  };
}
