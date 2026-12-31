"use client";

import { useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { Folder01Icon } from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import { EmptyScene } from "@/components/empty-scene";
import { CODE_AGENT_CLI_LABELS, type CodeAgentCli } from "@/lib/code-agent/capabilities";
import type { CodeCommandFailure } from "@/lib/code-agent/remote";
import { CodeFolderBrowser, useHereRepoFolderChooser } from "./code-folder-browser";
import { SETTINGS_SECTION_PARAM, SETTINGS_SECTIONS } from "@/lib/settings-sections";

/** Account → Code, on the code agents card. */
export const CODE_AGENTS_SETTINGS_HREF =
  `/settings?${new URLSearchParams({ tab: "code", [SETTINGS_SECTION_PARAM]: SETTINGS_SECTIONS.accountCodeAgents })}`;

/**
 * A project without its folder on this computer (MIN-1132): the
 * app's empty state, with the actions that let the agent start: choosing the
 * folder, or doing without one (MIN-1308). Shown
 * above a new conversation's composer, and above an issue's conversations.
 */
export function CodeRepoMissing({ projectId, onFixed, onWithoutFolder, className }: {
  projectId: string;
  onFixed?: () => void;
  /** Starts without the folder; absent when this computer's app cannot. */
  onWithoutFolder?: () => void;
  className?: string;
}) {
  const t = useTranslations("CodeAgent");
  const tSettings = useTranslations("Settings");
  const chooser = useHereRepoFolderChooser(projectId, onFixed);
  return (
    <EmptyScene size="compact" icon={Folder01Icon} title={t("repoMissingTitle")} className={className}>
      <Button type="button" size="sm" disabled={chooser.choosing} onClick={chooser.choose}>
        {tSettings("codeRepoChoose")}
      </Button>
      {onWithoutFolder ? (
        <Button type="button" variant="outline" size="sm" onClick={onWithoutFolder}>{t("continueWithoutFolder")}</Button>
      ) : null}
      {chooser.browser}
    </EmptyScene>
  );
}

/**
 * Why a code agent session cannot run here, and the one action that fixes
 * it (MIN-1132): a missing or signed-out CLI opens its settings, a project
 * without a folder on this computer offers to choose one (a new
 * conversation shows `CodeRepoMissing` instead). A CLI or git error is shown
 * in its own words. From another device (`remote`, MIN-1200), the fix is on
 * the computer that runs the session: the text says so, and only a runner's
 * folder can be chosen from here (MIN-1212), by browsing its folders. A new
 * conversation can also do without the folder (`onWithoutFolder`, MIN-1308).
 */
export function CodeStartProblem({
  reason,
  message,
  cli,
  agentName,
  projectId,
  remote = false,
  runner = null,
  onFixed,
  onWithoutFolder,
  opened = false,
}: {
  reason: CodeCommandFailure | "signed_out" | "folder_required" | "side_chat_unsupported";
  message?: string;
  cli: CodeAgentCli;
  /** What the agent is called, for one the person added; the CLI's name otherwise. */
  agentName?: string;
  /** Null for a conversation without a project (MIN-1308). */
  projectId: string | null;
  /** Driven from another device: what failed is on the computer that runs the session. */
  remote?: boolean;
  /** The runner that runs the session elsewhere, whose folders can be browsed from here. */
  runner?: { deviceId: string; machineName: string } | null;
  /** The folder was chosen: the next message can start the CLI. */
  onFixed?: () => void;
  /** Starts without the project's folder; absent when the computer cannot. */
  onWithoutFolder?: () => void;
  /** The conversation already has its agent: an added one that is gone cannot be replaced in it. */
  opened?: boolean;
}) {
  const t = useTranslations("CodeAgent");
  const tSettings = useTranslations("Settings");
  const chooser = useHereRepoFolderChooser(projectId, onFixed);
  const [browsing, setBrowsing] = useState(false);
  const name = agentName ?? CODE_AGENT_CLI_LABELS[cli];

  const text = {
    no_repo: remote ? t("remoteRepoMissing") : t("repoMissing"),
    cli_missing: remote ? t("remoteCliMissing", { cli: name }) : t("cliMissing", { cli: name }),
    account_missing: cli === "acp" && opened ? t("addedAgentGone") : t("accountMissing", { cli: name }),
    signed_out: remote ? t("remoteCliMissing", { cli: name }) : t(cli === "acp" ? "cliMissing" : "cliSignedOut", { cli: name }),
    device_offline: t("remoteDeviceOffline"),
    not_running: t("remoteNotRunning", { cli: name }),
    unsupported: t("cliUnsupported", { cli: name }),
    folder_required: t("withoutFolderUnsupported"),
    side_chat_unsupported: t("sideChatUnsupported"),
    invalid_model: t("modelUnavailable", { cli: name }),
    failed: t("startFailed", { cli: name }),
    worktree_failed: t("worktreeFailed"),
    fork: t("worktreeFork"),
    clone_failed: t("cloneFailed"),
    busy: t("machineBusy"),
    not_shared: t("machineNotShared"),
  }[reason];

  const action = remote ? (reason === "no_repo" && runner ? (
    <Button type="button" variant="outline" size="sm" onClick={() => setBrowsing(true)}>
      {tSettings("codeRepoChoose")}
    </Button>
  ) : null) : reason === "no_repo" ? (
    <Button type="button" variant="outline" size="sm" disabled={chooser.choosing} onClick={chooser.choose}>
      {tSettings("codeRepoChoose")}
    </Button>
  ) : cli === "acp" && opened && reason === "account_missing" ? null : reason === "cli_missing" || reason === "signed_out" || reason === "account_missing" ? (
    <Button asChild variant="outline" size="sm">
      <Link href={CODE_AGENTS_SETTINGS_HREF}>{t("openSettings")}</Link>
    </Button>
  ) : null;

  return (
    <div role="alert" className="flex flex-col gap-2 rounded-lg border border-border-shaded bg-surface-warning px-3 py-2 text-sm">
      <div className="flex items-center justify-between gap-3">
        <span>{text}</span>
        {action || (reason === "no_repo" && onWithoutFolder) ? (
          <span className="flex shrink-0 flex-wrap justify-end gap-2">
            {action}
            {reason === "no_repo" && onWithoutFolder ? (
              <Button type="button" variant="outline" size="sm" onClick={onWithoutFolder}>{t("continueWithoutFolder")}</Button>
            ) : null}
          </span>
        ) : null}
      </div>
      {message && (reason === "failed" || reason === "worktree_failed" || reason === "clone_failed") ? (
        <pre className="content-selectable max-h-40 overflow-auto font-mono text-xs whitespace-pre-wrap text-muted-foreground [overflow-wrap:anywhere]">
          {message}
        </pre>
      ) : null}
      {browsing && runner && projectId !== null ? (
        <CodeFolderBrowser
          open
          onOpenChange={setBrowsing}
          deviceId={runner.deviceId}
          machineName={runner.machineName}
          projectId={projectId}
          onLinked={() => onFixed?.()}
        />
      ) : null}
      {chooser.browser}
    </div>
  );
}
