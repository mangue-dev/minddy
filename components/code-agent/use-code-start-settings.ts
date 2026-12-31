"use client";

import type { ComponentProps } from "react";
import { writeCodeAccountPick, useCodeAccountPicks } from "@/lib/code-agent/account-choice";
import { codeAccountsOf, codeAgentName, declaredCodeAccounts, declaredCodeCapabilities, defaultCodeAccount } from "@/lib/code-agent/accounts";
import {
  codePermissionModeForKind, codePermissionModeOf,
} from "@/lib/code-agent/capabilities";
import {
  defaultCodeCli, writeCodeCliPreference, writeCodeModelPreference, writeCodePermissionPreference,
  writeCodeWorktreePreference,
} from "@/lib/code-agent/cli-preference";
import type { CodeStartingMemory } from "@/lib/code-agent/composer-memory";
import type { CodeCliStatus } from "@/lib/code-agent/desktop";
import { needsCodeModel, restoreCodeChoice } from "@/lib/code-agent/model-options";
import { canRunCodeProject, canRunCodeWithoutFolder, type CodeDevice } from "@/lib/code-agent/remote";
import type { CodeSessionOrigin } from "@/lib/code-agent/sessions";
import { useCodeCapabilities, useCodeClis, useCodePreferences, useCodeRepo } from "@/lib/code-agent/use-code-desktop";
import { useCodeMachineChoice } from "@/lib/code-agent/use-code-machine-choice";
import { useProjects } from "@/lib/projects-context";
import type { Project } from "@/lib/types";
import type { CodeModelPicker } from "./code-model-picker";
import type { CodePlaceProps } from "./code-place-picker";

/** What a machine elsewhere declared of its CLIs: only those ready are listed. */
function declaredStatuses(device: CodeDevice): CodeCliStatus[] {
  return device.clis.map((cli) => ({ cli, installed: true, version: null, signedIn: true }));
}

/**
 * The settings a code agent conversation starts with: the computer, the CLI
 * and its account, its model, reasoning and permission mode, the project's folder or a worktree
 * of it, and what still prevents a start. The composer of a new conversation
 * and the launch dialog (MIN-1331) both read and write them here, so a choice
 * made in one is what the other opens on: they are remembered on this device,
 * the computer for each project.
 *
 * `starting`: a conversation already on its way keeps what it was sent with.
 */
export function useCodeStartSettings({
  projectId, projects, onProjectChange, origin, fromFork = false, folderLeft, leaveFolder, starting = null,
  onChange, onAddMachine,
}: {
  /** Null for a conversation without a project (MIN-1308). */
  projectId: string | null;
  /** The projects to choose among; the project is fixed without `onProjectChange`. */
  projects?: readonly Project[];
  onProjectChange?: (projectId: string | null) => void;
  origin: CodeSessionOrigin;
  /** The pull request's head is in a fork. */
  fromFork?: boolean;
  /** The person asked to do without the project's folder. */
  folderLeft: boolean;
  leaveFolder: (withoutFolder: boolean) => void;
  starting?: CodeStartingMemory | null;
  /** After a change that may lift what prevented a start. */
  onChange?: () => void;
  onAddMachine: () => void;
}) {
  const { projects: allProjects } = useProjects();
  const machine = useCodeMachineChoice(projectId);
  const { bridge, statuses: localStatuses } = useCodeClis();
  const { local } = machine;
  // Elsewhere, the machine's last report says what it has.
  const remoteDevice = local ? null : machine.device;
  const statuses = local ? localStatuses : remoteDevice ? declaredStatuses(remoteDevice) : null;
  const { repo, loaded: localRepoLoaded } = useCodeRepo(projectId);
  const repoLoaded = local ? localRepoLoaded : true;
  const repoReady = local ? repo !== null : remoteDevice !== null && canRunCodeProject(remoteDevice, projectId);
  const canLeaveFolder = local ? bridge?.withoutFolder === true
    : remoteDevice !== null && canRunCodeWithoutFolder(remoteDevice);
  const withoutFolder = projectId === null || folderLeft
    || (origin === "free" && canLeaveFolder && repoLoaded && !repoReady);
  const preferences = useCodePreferences();
  const project = projectId === null ? null : allProjects.find((candidate) => candidate.id === projectId);

  const installed = (statuses ?? []).filter((status) => status.installed);
  // The CLI and model follow this computer's picks live, wherever they are made;
  // a conversation being started keeps the ones it was sent with.
  const cli = starting?.cli ?? (statuses ? defaultCodeCli(statuses, preferences.cli) : null);
  const selected = installed.find((status) => status.cli === cli) ?? null;
  // The accounts of that CLI on the chosen computer, and the one last used there (MIN-1280).
  const accountPicked = useCodeAccountPicks();
  const accounts = !cli ? [] : !local ? declaredCodeAccounts(remoteDevice?.accounts, cli)
    : codeAccountsOf(selected).filter((account) => account.id === null || bridge?.accounts);
  const accountPlace = cli ? { deviceId: machine.chosenId, cli, projectId } : null;
  const accountId = starting ? starting.accountId ?? null
    : defaultCodeAccount(accounts, accountPlace ? accountPicked(accountPlace) : undefined);
  const account = accounts.find((candidate) => candidate.id === accountId);
  const ownCapabilities = useCodeCapabilities(local ? cli : null, withoutFolder ? null : projectId, accountId);
  const capabilities = local ? ownCapabilities : cli ? declaredCodeCapabilities(remoteDevice, cli, accountId) : null;
  // The model last used with this CLI here, while the CLI still offers it.
  const choice = starting?.choice ?? restoreCodeChoice(capabilities, cli ? preferences.models[cli] ?? null : null);
  // Fast mode as last chosen with this CLI here; it applies where the model offers it.
  const fast = starting ? starting.choice.fast === true : cli ? preferences.models[cli]?.fast === true : false;
  // The kind of mode last picked on this computer, in this CLI's words.
  const permissionMode = starting ? starting.permissionMode
    : preferences.permission ? codePermissionModeForKind(capabilities, preferences.permission)?.id ?? null : null;
  // A folder without git has no worktree (MIN-1291); another computer does not say, and works in the folder then.
  const worktreePossible = !withoutFolder && (!local || repo?.git !== false);
  const worktree = preferences.worktree === true && worktreePossible;

  const blocked = !cli ? null
    : account?.signedIn === false ? "signed_out" as const
    : withoutFolder && !canLeaveFolder ? "folder_required" as const
    : !withoutFolder && repoLoaded && !repoReady ? "no_repo" as const
    // A fork's branch is not in this repository: only its folder can take the conversation.
    : fromFork && worktree ? "fork" as const
    : needsCodeModel(capabilities, choice.model) ? "no_model" as const : null;

  const fixed = starting !== null;
  const agent: ComponentProps<typeof CodeModelPicker> | null = cli ? {
    cli,
    clis: fixed ? undefined : installed.map((status) => status.cli),
    onCliChange: fixed ? undefined : (next) => {
      writeCodeCliPreference(next);
      onChange?.();
    },
    accounts,
    accountId,
    onAccountChange: fixed || !accountPlace ? undefined : (next) => {
      writeCodeAccountPick(accountPlace, next);
      onChange?.();
    },
    capabilities,
    model: choice.model,
    effort: choice.effort,
    onChange: (model, effort) => writeCodeModelPreference(cli, { model, effort, fast }),
    fast,
    onFastChange: fixed ? undefined : (next) =>
      writeCodeModelPreference(cli, { model: choice.model, effort: choice.effort, fast: next }),
    // Until one is picked, the mode the CLI starts in.
    permissionMode: permissionMode ?? capabilities?.defaultPermissionMode ?? null,
    onPermissionModeChange: fixed ? undefined : (mode) => {
      const kind = codePermissionModeOf(capabilities, mode)?.kind;
      if (kind) writeCodePermissionPreference(kind);
    },
    disabled: fixed,
  } : null;
  const place: CodePlaceProps = {
    project,
    projects,
    onProjectChange,
    machines: machine.machines,
    chosenId: machine.chosenId,
    localId: machine.localId,
    local,
    onMachineChange: (deviceId) => {
      machine.choose(deviceId);
      onChange?.();
    },
    onAddMachine,
    worktree,
    onWorktreeChange: worktreePossible ? (next) => {
      writeCodeWorktreePreference(next);
      onChange?.();
    } : undefined,
    withoutFolder,
    onWithoutFolderChange: canLeaveFolder && projectId !== null ? (next) => {
      leaveFolder(next);
      onChange?.();
    } : undefined,
    disabled: fixed,
  };

  return {
    machine, bridge, local, remoteDevice, project,
    /** Null until the chosen computer's CLIs are known. */
    statuses,
    installed, cli, selected, accountId,
    /** What the agent is called; empty without a CLI ready. */
    agentName: cli ? codeAgentName(cli, accounts, accountId) : "",
    capabilities, choice, fast, permissionMode,
    repoLoaded, canLeaveFolder, withoutFolder, worktree,
    /** What prevents a start, which only the person can fix; null when nothing does. */
    blocked,
    /** The agent's rows and pill; null without a CLI ready. */
    agent,
    /** The computer, project and folder's rows and pill. */
    place,
  };
}
