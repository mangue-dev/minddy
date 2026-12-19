"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { UserGroupIcon } from "@hugeicons/core-free-icons";
import { FormDialog } from "@/components/form-dialog";
import { ProjectOrb } from "@/components/project-orb";
import { Checkbox } from "@/components/ui/checkbox";
import { useAuthOptional } from "@/lib/auth-context";
import { canShareCodeMachine, type CodeDevice } from "@/lib/code-agent/remote";
import { shareCodeDeviceApi } from "@/lib/code-sessions-api";
import { projectOrbSeed } from "@/lib/project-orb-colors";
import { useProjects } from "@/lib/projects-context";
import { capabilitiesForProject } from "@/lib/use-project-capabilities";
import { useCodeMachineName } from "./code-machine";

/**
 * The projects a runner is shared with (MIN-1215): the projects its owner can
 * edit, each with a checkbox, none checked until they choose. Members who can
 * edit a checked project run code agents on the runner there; what that lets
 * them do on the machine is said above the list.
 */
export function CodeMachineShareProjects({ value, onChange, disabled = false }: {
  value: readonly string[];
  onChange: (projectIds: string[]) => void;
  disabled?: boolean;
}) {
  const t = useTranslations("CodeMachines");
  const userId = useAuthOptional()?.user?.id ?? null;
  const { projects } = useProjects();
  const editable = projects.filter((project) => capabilitiesForProject(project, userId).canWrite);

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <p className="text-sm text-muted-foreground">{t("shareHelp")}</p>
      {editable.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("shareNoProjects")}</p>
      ) : (
        <ul className="flex max-h-64 flex-col overflow-y-auto">
          {editable.map((project) => {
            const id = `code-machine-share-${project.id}`;
            const checked = value.includes(project.id);
            return (
              <li key={project.id}>
                <label htmlFor={id} className="flex min-w-0 cursor-pointer items-center gap-2.5 rounded-md px-1 py-1.5 text-sm hover:bg-muted">
                  <Checkbox
                    id={id}
                    checked={checked}
                    disabled={disabled}
                    onCheckedChange={(next) => onChange(next === true
                      ? [...value, project.id]
                      : value.filter((projectId) => projectId !== project.id))}
                  />
                  <ProjectOrb seed={projectOrbSeed(project)} iconUrl={project.icon_url} className="size-4 shrink-0" />
                  <span className="min-w-0 truncate">{project.name}</span>
                </label>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/** Changes the projects one of the person's runners is shared with, from Settings. */
export function ShareMachineDialog({ device, onClose, onSaved }: {
  device: CodeDevice;
  onClose: () => void;
  onSaved: () => void;
}) {
  const t = useTranslations("CodeMachines");
  const tc = useTranslations("Common");
  const name = useCodeMachineName();
  const [projectIds, setProjectIds] = useState<string[]>(device.sharedProjectIds);
  const [busy, setBusy] = useState(false);
  const shareable = canShareCodeMachine(device);

  const submit = async () => {
    setBusy(true);
    try {
      await shareCodeDeviceApi(device.id, projectIds);
      onSaved();
      onClose();
    } catch {
      toast.error(t("shareFailed"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <FormDialog
      open
      onOpenChange={(open) => !open && onClose()}
      icon={UserGroupIcon}
      title={t("shareTitle", { name: name(device) })}
      onSubmit={submit}
      submitLabel={tc("save")}
      submitting={busy}
      submitDisabled={!shareable}
      formClassName="flex flex-col gap-4"
    >
      {shareable ? (
        <CodeMachineShareProjects value={projectIds} onChange={setProjectIds} disabled={busy} />
      ) : (
        <p className="text-sm text-muted-foreground">{t("shareUpdateFirst")}</p>
      )}
    </FormDialog>
  );
}
