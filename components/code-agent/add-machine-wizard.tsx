"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { HugeiconsIcon } from "@hugeicons/react";
import { CheckmarkCircle02Icon, RefreshIcon } from "@hugeicons/core-free-icons";
import { ReadOnlyCodeBlock } from "@/components/assistant/shared-code-renderer";
import { PlatformLogo, type PlatformLogoName } from "@/components/platform-logo";
import { IconButton } from "@/components/ui/icon-button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { WizardDialog, type WizardStep } from "@/components/wizard/wizard-dialog";
import { CODE_AGENT_CLI_LABELS, CODE_AGENT_CLIS } from "@/lib/code-agent/capabilities";
import {
  CODE_MACHINE_NAME_MAX, canShareCodeMachine, isCodeDeviceOnline, type CodeMachineIcon, type CodeMachinePlatform,
} from "@/lib/code-agent/remote";
import { runnerAgentPrompt, runnerCliLoginCommand, runnerInstallCommand } from "@/lib/code-agent/runner-install";
import type { RunnerPairingCode } from "@/lib/code-agent/runner-protocol";
import { useCodeMachines } from "@/lib/code-agent/use-code-machines";
import { createRunnerPairingApi, fetchRunnerPairingApi, shareCodeDeviceApi } from "@/lib/code-sessions-api";
import { CODE_DEVICES_KEY } from "@/lib/query-keys";
import { CodeMachineIconPicker } from "./code-machine";
import { CodeMachineShareProjects } from "./code-machine-share";
import { CodePickerRow, PICKER_SELECT_CLASS } from "./code-model-picker";

type StepId = "identity" | "install" | "wait" | "clis" | "share";
type Method = "command" | "prompt";

/** The systems a runner installs on, with their logos. */
const RUNNER_SYSTEMS: ReadonlyArray<{ value: CodeMachinePlatform; label: string; logo: PlatformLogoName }> = [
  { value: "darwin", label: "macOS", logo: "macos" },
  { value: "linux", label: "Linux", logo: "linux" },
  { value: "win32", label: "Windows", logo: "windows" },
];

/** Time between two checks that the machine paired. */
const PAIRING_POLL_MS = 2_000;

/**
 * Adds a machine to the account (MIN-1212): a Mac mini, a VPS, an old
 * computer, which then runs code agent conversations without a window.
 *
 * 1. Its name and icon.
 * 2. Its system and how to install: a command to paste in a terminal on the
 *    machine (or over SSH), or a prompt for an agent already there, both
 *    carrying a pairing code that works once, for 15 minutes. The code is
 *    part of the command: the wizard shows only until when it works.
 * 3. The wizard waits for the machine to pair and report itself.
 * 4. The CLIs it found, and the command that signs in each of the others,
 *    until at least one is ready.
 * 5. The projects whose team may use it (MIN-1215): none unless chosen.
 *
 * The pairing code is made when the second step opens, and made again on
 * demand. Closing the wizard once the machine paired keeps it: it is listed
 * with the others.
 */
export function AddMachineWizard({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const t = useTranslations("CodeMachines");
  const tCommon = useTranslations("Common");
  const client = useQueryClient();
  const [stepIndex, setStepIndex] = useState(0);
  const [name, setName] = useState("");
  const [icon, setIcon] = useState<CodeMachineIcon>("server");
  const [platform, setPlatform] = useState<CodeMachinePlatform>("linux");
  const [method, setMethod] = useState<Method>("command");
  const [pairing, setPairing] = useState<RunnerPairingCode | null>(null);
  const [creating, setCreating] = useState(false);
  const [expired, setExpired] = useState(false);
  const [paired, setPaired] = useState(false);
  const [shared, setShared] = useState<string[]>([]);
  const [sharing, setSharing] = useState(false);
  const [origin, setOrigin] = useState("");
  useEffect(() => setOrigin(window.location.origin), []);
  // A pairing code asked for after the wizard was closed or asked again is dropped.
  const round = useRef(0);

  const machines = useCodeMachines({ enabled: paired, precise: true });
  const device = pairing ? machines.all.find((candidate) => candidate.id === pairing.deviceId) ?? null : null;
  const online = device !== null && isCodeDeviceOnline(device);
  const ready = device?.clis ?? [];
  const shareable = device !== null && canShareCodeMachine(device);

  const finish = async () => {
    if (device && shared.length > 0) {
      setSharing(true);
      try {
        await shareCodeDeviceApi(device.id, shared);
      } catch {
        toast.error(t("shareFailed"));
        setSharing(false);
        return;
      }
      setSharing(false);
    }
    handleOpenChange(false);
  };

  const makeCode = async () => {
    const mine = ++round.current;
    setCreating(true);
    setExpired(false);
    try {
      const made = await createRunnerPairingApi({ name: name.trim() || null, icon });
      if (mine === round.current) setPairing(made);
    } catch {
      toast.error(t("pairingFailed"));
    } finally {
      if (mine === round.current) setCreating(false);
    }
  };

  // Until the machine paired: checked every few seconds while the wait shows.
  const waiting = open && stepIndex === 2 && pairing !== null && !paired;
  useEffect(() => {
    if (!waiting || !pairing) return;
    let current = true;
    const check = async () => {
      const state = await fetchRunnerPairingApi(pairing.deviceId).catch(() => null);
      if (!current || !state) return;
      if (state.status === "paired") {
        setPaired(true);
        void client.invalidateQueries({ queryKey: CODE_DEVICES_KEY });
      } else if (state.status === "expired") {
        setExpired(true);
      }
    };
    const timer = setInterval(() => void check(), PAIRING_POLL_MS);
    void check();
    return () => {
      current = false;
      clearInterval(timer);
    };
  }, [waiting, pairing, client]);

  // The machine reported itself: on to its CLIs.
  useEffect(() => {
    if (stepIndex === 2 && paired && online) setStepIndex(3);
  }, [stepIndex, paired, online]);

  const reset = () => {
    round.current += 1;
    setStepIndex(0);
    setName("");
    setIcon("server");
    setPlatform("linux");
    setMethod("command");
    setPairing(null);
    setCreating(false);
    setExpired(false);
    setPaired(false);
    setShared([]);
    setSharing(false);
  };
  const handleOpenChange = (next: boolean) => {
    if (!next) {
      reset();
      if (paired) void client.invalidateQueries({ queryKey: CODE_DEVICES_KEY });
    }
    onOpenChange(next);
  };

  const snippet = pairing && origin ? (method === "command"
    ? runnerInstallCommand(origin, platform, pairing.code)
    : runnerAgentPrompt(origin, platform, pairing.code)) : null;
  const expiresAt = pairing ? new Date(pairing.expiresAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : null;

  const steps: WizardStep<StepId>[] = [
    {
      id: "identity",
      title: t("wizardIdentityTitle"),
      subtitle: t("wizardIdentityDesc"),
      content: (
        <div className="flex items-center gap-2">
          <CodeMachineIconPicker value={icon} onChange={setIcon} />
          <Input
            value={name}
            maxLength={CODE_MACHINE_NAME_MAX}
            onChange={(event) => setName(event.target.value)}
            placeholder={t("namePlaceholder")}
            aria-label={t("nameLabel")}
          />
        </div>
      ),
    },
    {
      id: "install",
      title: t("wizardInstallTitle"),
      subtitle: method === "command" ? t("wizardInstallCommandDesc") : t("wizardInstallPromptDesc"),
      submitDisabled: !pairing || creating,
      content: (
        <div className="flex min-w-0 flex-col gap-4">
          <div className="flex flex-col gap-1">
            <CodePickerRow label={t("systemLabel")}>
              <Select value={platform} onValueChange={(next) => setPlatform(next as CodeMachinePlatform)}>
                <SelectTrigger size="sm" aria-label={t("systemLabel")} className={PICKER_SELECT_CLASS}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent align="end">
                  {RUNNER_SYSTEMS.map((system) => (
                    <SelectItem key={system.value} value={system.value}>
                      <span className="flex size-4 shrink-0 items-center justify-center" aria-hidden>
                        <PlatformLogo platform={system.logo} />
                      </span>
                      {system.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </CodePickerRow>
            <CodePickerRow label={t("methodLabel")}>
              <Select value={method} onValueChange={(next) => setMethod(next as Method)}>
                <SelectTrigger size="sm" aria-label={t("methodLabel")} className={PICKER_SELECT_CLASS}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent align="end">
                  <SelectItem value="command">{t("methodCommand")}</SelectItem>
                  <SelectItem value="prompt">{t("methodPrompt")}</SelectItem>
                </SelectContent>
              </Select>
            </CodePickerRow>
          </div>
          {snippet ? (
            <ReadOnlyCodeBlock
              code={snippet}
              language={method === "prompt" ? undefined : platform === "win32" ? "powershell" : "bash"}
              className="text-xs"
            />
          ) : (
            <div className="flex h-16 items-center justify-center"><Spinner /></div>
          )}
          {pairing ? (
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <span>{t("codeValidUntil", { time: expiresAt ?? "" })}</span>
              <Tooltip>
                <TooltipTrigger asChild>
                  <IconButton size="sm" aria-label={t("regenerateCode")} disabled={creating} onClick={() => void makeCode()}>
                    <HugeiconsIcon icon={RefreshIcon} className="size-3.5" />
                  </IconButton>
                </TooltipTrigger>
                <TooltipContent>{t("regenerateCode")}</TooltipContent>
              </Tooltip>
            </div>
          ) : null}
        </div>
      ),
    },
    {
      id: "wait",
      title: t("wizardWaitTitle"),
      subtitle: t("wizardWaitDesc"),
      hideSubmit: !expired,
      submitLabel: expired ? t("newCode") : undefined,
      content: expired ? (
        <p className="text-sm text-muted-foreground">{t("codeExpired")}</p>
      ) : (
        <div className="flex items-center gap-3 text-sm text-muted-foreground" role="status">
          <Spinner />
          {paired ? t("waitPaired") : t("waitPairing")}
        </div>
      ),
    },
    {
      id: "clis",
      title: t("wizardClisTitle"),
      subtitle: t("wizardClisDesc"),
      lockBack: true,
      submitLabel: shareable ? undefined : tCommon("close"),
      submitDisabled: ready.length === 0,
      content: (
        <ul className="flex flex-col divide-y divide-border">
          {/* An agent the person adds has a command of its own, given on that computer. */}
          {CODE_AGENT_CLIS.filter((cli) => cli !== "acp").map((cli) => {
            const isReady = ready.includes(cli);
            return (
              <li key={cli} className="flex min-w-0 flex-col gap-1.5 py-2.5 first:pt-0 last:pb-0">
                <div className="flex items-center justify-between gap-2 text-sm">
                  <span className="font-medium">{CODE_AGENT_CLI_LABELS[cli]}</span>
                  {isReady ? (
                    <span className="flex items-center gap-1 text-xs text-success">
                      <HugeiconsIcon icon={CheckmarkCircle02Icon} className="size-4" />
                      {t("cliReady")}
                    </span>
                  ) : (
                    <span className="text-xs text-muted-foreground">{t("cliNotReady")}</span>
                  )}
                </div>
                {isReady ? null : (
                  <ReadOnlyCodeBlock code={runnerCliLoginCommand(cli)} language="bash" className="text-xs" />
                )}
              </li>
            );
          })}
        </ul>
      ),
    },
    ...(shareable ? [{
      id: "share" as const,
      title: t("wizardShareTitle"),
      subtitle: t("shareHelp"),
      submitLabel: shared.length > 0 ? t("wizardDone") : tCommon("skip"),
      content: <CodeMachineShareProjects value={shared} onChange={setShared} disabled={sharing} />,
    }] : []),
  ];

  return (
    <WizardDialog
      open={open}
      onOpenChange={handleOpenChange}
      label={t("addMachine")}
      steps={steps}
      stepIndex={stepIndex}
      onStepIndexChange={setStepIndex}
      submitting={creating || sharing}
      dismissConfirm={stepIndex === 1 || stepIndex === 2 ? {
        title: t("dismissTitle"),
        confirmLabel: t("dismissConfirm"),
        cancelLabel: tCommon("cancel"),
      } : undefined}
      onSubmit={(id) => {
        if (id === "identity") {
          setStepIndex(1);
          // A fresh code carries the name and icon as they are now.
          void makeCode();
        } else if (id === "install") {
          setStepIndex(2);
        } else if (id === "wait") {
          setStepIndex(1);
          void makeCode();
        } else if (id === "clis" && shareable) {
          setStepIndex(4);
        } else {
          void finish();
        }
      }}
    />
  );
}
