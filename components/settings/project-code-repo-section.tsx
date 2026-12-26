"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";

import { AddMachineWizard } from "@/components/code-agent/add-machine-wizard";
import { CodeFolderBrowser, useHereRepoFolderChooser } from "@/components/code-agent/code-folder-browser";
import { CodeFolderName } from "@/components/code-agent/code-folder-name";
import { CodeMachineAvatar, useCodeMachineName } from "@/components/code-agent/code-machine";
import { RowsSkeleton } from "@/components/loading-skeletons";
import { SettingsEmpty, SettingsGroup, SettingsListRow } from "@/components/settings/settings-ui";
import { Button } from "@/components/ui/button";
import { isCodeDeviceOnline, type CodeDevice } from "@/lib/code-agent/remote";
import { useCodeRepo } from "@/lib/code-agent/use-code-desktop";
import { useCodeMachineChoice } from "@/lib/code-agent/use-code-machine-choice";
import { SETTINGS_SECTIONS } from "@/lib/settings-sections";
import { useProjectCapabilities } from "@/lib/use-project-capabilities";

/**
 * Project → Code (MIN-1321): the folder where code agents work for this
 * project on each of the person's computers, a git repository or not
 * (MIN-1291). This computer and an online runner open minddy's folder
 * browser; another computer's desktop app takes no request from here, so its
 * folder only shows. Runners teammates shared are left out: their folders are
 * their owner's. Each row shows the folder's name, and its full path on hover.
 */
export function ProjectCodeRepoSection({ projectId }: { projectId: string }) {
  const t = useTranslations("Settings");
  const tCode = useTranslations("CodeMachines");
  const { machines, localId, loaded } = useCodeMachineChoice(projectId);
  const [adding, setAdding] = useState(false);
  const own = machines.filter((device) => device.owner === null);
  const here = own.find((device) => device.id === localId);
  const others = own.filter((device) => device !== here);

  return (
    <>
      <SettingsGroup
        anchor={SETTINGS_SECTIONS.projectCodeRepo}
        title={t("codeRepoLabel")}
        help={t("codeRepoHelp")}
        action={loaded && own.length === 0 ? (
          <Button type="button" variant="ghost" size="sm" onClick={() => setAdding(true)}>
            {tCode("addMachine")}
          </Button>
        ) : null}
      >
        {!loaded ? (
          <RowsSkeleton rows={1} leading="avatar" secondLine rowClassName="py-3" />
        ) : own.length === 0 ? (
          <SettingsEmpty>{tCode("empty")}</SettingsEmpty>
        ) : null}
        {loaded && here ? <ThisComputerRow key={here.id} device={here} projectId={projectId} /> : null}
        {loaded ? others.map((device) => <OtherComputerRow key={device.id} device={device} projectId={projectId} />) : null}
      </SettingsGroup>
      {adding ? <AddMachineWizard open onOpenChange={setAdding} /> : null}
    </>
  );
}

/** This computer, through the desktop app: what it links is known at once, without its next report. */
function ThisComputerRow({ device, projectId }: { device: CodeDevice; projectId: string }) {
  const t = useTranslations("Settings");
  const tCode = useTranslations("CodeMachines");
  const name = useCodeMachineName();
  const { repo, loaded, forget } = useCodeRepo(projectId);
  const chooser = useHereRepoFolderChooser(projectId);
  return (
    <>
      <SettingsListRow
        avatar={<CodeMachineAvatar device={device} />}
        title={tCode("thisComputer", { name: name(device) })}
        subtitle={repo ? <CodeFolderName name={repo.folderName} path={repo.path} className="w-fit max-w-full" />
          : loaded ? tCode("folderMissing") : null}
        action={loaded ? (
          <>
            {repo ? (
              <Button type="button" variant="ghost" size="sm" disabled={chooser.choosing} onClick={() => void forget()}>
                {t("codeRepoForget")}
              </Button>
            ) : null}
            <Button type="button" variant="outline" size="sm" disabled={chooser.choosing} onClick={chooser.choose}>
              {t(repo ? "codeRepoChange" : "codeRepoChoose")}
            </Button>
          </>
        ) : null}
      />
      {chooser.browser}
    </>
  );
}

/** A runner, whose folders are browsed from here while it is online, or another computer's desktop app. */
function OtherComputerRow({ device, projectId }: { device: CodeDevice; projectId: string }) {
  const t = useTranslations("Settings");
  const tCode = useTranslations("CodeMachines");
  const machineName = useCodeMachineName()(device);
  const { canWrite } = useProjectCapabilities(projectId);
  const [browsing, setBrowsing] = useState(false);
  const runner = device.kind === "runner";
  const folder = device.repoFolders[projectId];
  // A machine that predates folder names says only that one is linked.
  const linked = device.repoProjects.includes(projectId);
  const state = linked ? tCode("folderLinkedState")
    // A runner that clones the repository has a folder as soon as it needs one.
    : device.clones ? tCode("folderCloned")
    : runner ? tCode("folderMissing") : tCode("folderThere", { machine: machineName });
  // The server refuses a reader's choice.
  const canChoose = canWrite && runner;
  return (
    <>
      <SettingsListRow
        avatar={<CodeMachineAvatar device={device} />}
        title={machineName}
        subtitle={folder
          ? <CodeFolderName name={folder} path={device.repoPaths[projectId]} className="w-fit max-w-full" />
          : state}
        action={canChoose ? (
          <Button type="button" variant="outline" size="sm" disabled={!isCodeDeviceOnline(device)} onClick={() => setBrowsing(true)}>
            {t(linked ? "codeRepoChange" : "codeRepoChoose")}
          </Button>
        ) : null}
      />
      {browsing ? (
        <CodeFolderBrowser open onOpenChange={setBrowsing} deviceId={device.id} machineName={machineName} projectId={projectId} />
      ) : null}
    </>
  );
}
