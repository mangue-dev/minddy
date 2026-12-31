"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { CodeSimpleIcon } from "@hugeicons/core-free-icons";
import { FormDialog } from "@/components/form-dialog";
import { RowsSkeleton } from "@/components/loading-skeletons";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useCodeProjectChoices, withCodeProject } from "@/lib/code-agent/use-code-projects";
import { usePendingCodeLaunch, type CodeLaunchRequest } from "@/lib/code-launch-context";
import { useIsSendShortcut } from "@/lib/keyboard/use-send-shortcut";
import { useSubmitShortcut } from "@/lib/keyboard/use-submit-shortcut";
import { allowInputAutoFocus } from "@/lib/mobile-sheet-focus";
import { DIALOG_EXIT_MS } from "@/lib/use-dialog-close-content";
import { AddMachineWizard } from "./add-machine-wizard";
import { useWithoutFolderChoice } from "./code-composer-memory";
import { useCodeMachineName } from "./code-machine";
import { CodeMachineUpdate } from "./code-machine-update";
import { CodeAccountRow, CodeCliRow, CodeModelRows, CodePermissionRows } from "./code-model-picker";
import { CodeNoMachine } from "./code-no-machine";
import { useCodePlaceRows } from "./code-place-picker";
import { CODE_AGENTS_SETTINGS_HREF, CodeStartProblem } from "./code-start-problem";
import { useCodeStartSettings } from "./use-code-start-settings";

/**
 * Gives the focus back when a launch is cancelled: the dialog has no trigger of
 * its own to return it to. What had it may be gone with its menu, or have been
 * blurred by its form; the surface underneath then takes it, so its keys answer.
 */
function returnFocus(opener: Element | null) {
  const surfaces = document.querySelectorAll<HTMLElement>('[role="dialog"][data-state="open"]');
  const target = opener instanceof HTMLElement && opener.isConnected && opener !== document.body
    ? opener : surfaces[surfaces.length - 1];
  target?.focus({ preventScroll: true });
}

/**
 * What an agent starts with, asked wherever one is launched (MIN-1331): the
 * computer, the project and its folder, the harness, its permissions, the
 * model and its reasoning. It opens on the last choices, which it shares with
 * the composer of a new conversation, so confirming takes one key. Launching
 * hands the choices to the request, whose conversation opens in the assistant.
 *
 * Mounted once (`CodeLaunchProvider`); nothing of it runs while it is closed.
 */
export function CodeLaunchDialog() {
  const { request, round, close } = usePendingCodeLaunch();
  // Kept while the dialog fades out.
  const [last, setLast] = useState<CodeLaunchRequest | null>(null);
  useEffect(() => {
    if (request) {
      setLast(request);
      return;
    }
    const timer = window.setTimeout(() => setLast(null), DIALOG_EXIT_MS);
    return () => window.clearTimeout(timer);
  }, [request]);
  const shown = request ?? last;
  return shown ? <CodeLaunchForm key={round} request={shown} open={request !== null} onClose={close} /> : null;
}

function CodeLaunchForm({ request, open, onClose }: { request: CodeLaunchRequest; open: boolean; onClose: () => void }) {
  const t = useTranslations("CodeAgent");
  const tAgent = useTranslations("Agent");
  const tDelivery = useTranslations("PromptDelivery");
  const { chooseProject = false, asksInstructions = false, origin, fromFork, action, subject } = request;
  const [projectId, setProjectId] = useState(request.projectId);
  const [instructions, setInstructions] = useState("");
  const [adding, setAdding] = useState(false);
  const [folderLeft, leaveFolder] = useWithoutFolderChoice(null, projectId);
  const { writable, offered } = useCodeProjectChoices();
  const machineName = useCodeMachineName();
  const isSend = useIsSendShortcut("form");
  const submitShortcut = useSubmitShortcut();
  const content = useRef<HTMLDivElement>(null);
  const [opener] = useState(() => document.activeElement);
  const launched = useRef(false);
  const submitButton = () => content.current?.querySelector<HTMLButtonElement>('button[type="submit"]:enabled');

  const settings = useCodeStartSettings({
    projectId,
    projects: withCodeProject(offered, writable.find((project) => project.id === projectId)),
    onProjectChange: chooseProject ? setProjectId : undefined,
    origin, fromFork, folderLeft, leaveFolder,
    onAddMachine: () => setAdding(true),
  });
  const { machine, bridge, local, remoteDevice, statuses, cli, agentName, blocked, agent, canLeaveFolder } = settings;
  const { rows: placeRows, dialogs: placeDialogs } = useCodePlaceRows(settings.place);

  // A way to fix what is missing leads to the settings: the dialog does not stay over them.
  const pathname = usePathname();
  const openedAt = useRef(pathname);
  useEffect(() => {
    if (pathname !== openedAt.current) onClose();
  }, [pathname, onClose]);

  const noMachine = !machine.chosenId && !bridge;
  const ready = !noMachine && agent !== null && blocked === null && settings.repoLoaded
    && (!asksInstructions || instructions.trim() !== "");
  // Still reading the computer when it opened: the focus waited on the dialog itself.
  useEffect(() => {
    if (ready && content.current && document.activeElement === content.current) submitButton()?.focus();
  }, [ready]);
  const launch = () => {
    if (!ready || !open) return;
    launched.current = true;
    onClose();
    void request.launch({ projectId, withoutFolder: settings.withoutFolder, instructions: instructions.trim() });
  };

  return (
    <>
      <FormDialog
        open={open}
        onOpenChange={(next) => {
          if (!next) onClose();
        }}
        icon={CodeSimpleIcon}
        title={tDelivery("launchAgent")}
        description={action || subject ? (
          <>
            {action ? <span className="block">{action}</span> : null}
            {subject ? <span className="line-clamp-2 wrap-anywhere">{subject}</span> : null}
          </>
        ) : undefined}
        className="sm:max-w-md"
        contentProps={{
          ref: content,
          onKeyDownCapture: submitShortcut.onKeyDownCapture,
          // Enter launches with the settings shown; written instructions come first.
          onOpenAutoFocus: (event) => {
            if (asksInstructions || !allowInputAutoFocus()) return;
            event.preventDefault();
            (submitButton() ?? content.current)?.focus();
          },
          onCloseAutoFocus: (event) => {
            event.preventDefault();
            // Launched: the conversation that opens takes it.
            if (!launched.current) returnFocus(opener);
          },
        }}
        formProps={{ ref: submitShortcut.ref }}
        submitLabel={t("launch")}
        submitDisabled={!ready}
        onSubmit={launch}
        dictation={asksInstructions ? {
          context: "agent_instruction",
          onTranscription: (text) => setInstructions((value) => `${value}${value ? " " : ""}${text}`),
        } : undefined}
      >
        {asksInstructions ? (
          <Textarea
            autoFocus={allowInputAutoFocus()}
            value={instructions}
            onChange={(event) => setInstructions(event.target.value)}
            onKeyDown={(event) => {
              if (!isSend(event)) return;
              event.preventDefault();
              launch();
            }}
            placeholder={t("launchInstructionsPlaceholder")}
            rows={4}
            aria-label={tAgent("customPromptTitle")}
          />
        ) : null}
        {noMachine ? (
          machine.loaded
            ? <CodeNoMachine machines={machine.machines} onAdd={() => setAdding(true)} />
            : <RowsSkeleton rows={4} className="gap-3 py-2" />
        ) : (
          <div>
            {placeRows}
            <div className="mt-3 flex flex-col gap-1 border-t border-border pt-3">
              {!statuses ? <RowsSkeleton rows={3} className="gap-3 py-2" /> : agent ? (
                <>
                  <CodeCliRow {...agent} />
                  <CodeAccountRow {...agent} />
                  <CodeModelRows {...agent} />
                  <CodePermissionRows {...agent} />
                </>
              ) : (
                <div className="flex flex-col items-start gap-3 pl-1 text-sm">
                  <p className="text-muted-foreground">{t("noCli")}</p>
                  <Button asChild variant="outline" size="sm">
                    <Link href={CODE_AGENTS_SETTINGS_HREF}>{t("openSettings")}</Link>
                  </Button>
                </div>
              )}
            </div>
          </div>
        )}
        {/* A model to choose is said by its own row. */}
        {!noMachine && cli && blocked && blocked !== "no_model" ? (
          <CodeStartProblem
            reason={blocked}
            cli={cli}
            agentName={agentName}
            projectId={projectId}
            remote={!local}
            runner={remoteDevice?.kind === "runner"
              ? { deviceId: remoteDevice.id, machineName: machineName(remoteDevice) } : null}
            onWithoutFolder={canLeaveFolder ? () => leaveFolder(true) : undefined}
          />
        ) : null}
        <CodeMachineUpdate device={remoteDevice} />
      </FormDialog>
      {placeDialogs}
      {adding ? <AddMachineWizard open onOpenChange={setAdding} /> : null}
    </>
  );
}
