"use client";

import { useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { toast } from "sonner";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowDown01Icon, UserGroupIcon } from "@hugeicons/core-free-icons";
import { FormDialog } from "@/components/form-dialog";
import { ProjectOrb } from "@/components/project-orb";
import { PICKER_FIELD_TRIGGER, SearchMultiSelect } from "@/components/search-select";
import { canShareCodeMachine, type CodeDevice } from "@/lib/code-agent/remote";
import { useCodeProjectChoices } from "@/lib/code-agent/use-code-projects";
import { shareCodeDeviceApi } from "@/lib/code-sessions-api";
import { projectOrbSeed } from "@/lib/project-orb-colors";
import { useOfferedProject } from "@/lib/use-offered-projects";
import { cn } from "@/lib/utils";
import { useCodeMachineName } from "./code-machine";

/**
 * The projects a runner is shared with (MIN-1215): a searchable field over the
 * projects its owner can edit, in the order of the sidebar, none chosen until
 * they do. Members who can edit a chosen project run code agents on the runner
 * there; the surface says what that lets them do (`shareHelp`).
 *
 * A project the owner hid is not offered (MIN-1343), unless the runner was
 * already shared with it when the field opened: they must see that share to
 * end it.
 */
export function CodeMachineShareProjects({ value, onChange, disabled = false }: {
  value: string[];
  onChange: (projectIds: string[]) => void;
  disabled?: boolean;
}) {
  const t = useTranslations("CodeMachines");
  const tNav = useTranslations("Nav");
  const tField = useTranslations("IssueUI");
  const format = useFormatter();
  const { writable } = useCodeProjectChoices();
  const offered = useOfferedProject();
  const [sharedAtOpen] = useState(value);
  const listed = writable.filter((project) => offered(project.id) || sharedAtOpen.includes(project.id));
  const chosen = listed.filter((project) => value.includes(project.id));

  if (listed.length === 0) return <p className="text-sm text-muted-foreground">{t("shareNoProjects")}</p>;

  const summary = chosen.length > 0 ? format.list(chosen.map((project) => project.name)) : t("shareChoose");
  return (
    <SearchMultiSelect
      values={value}
      onChange={onChange}
      options={listed.map((project) => ({
        value: project.id,
        label: project.name,
        icon: <ProjectOrb seed={projectOrbSeed(project)} iconUrl={project.icon_url} className="size-4 shrink-0" />,
      }))}
      tooltip={chosen.length > 1 ? summary : undefined}
      contentClassName="w-(--radix-popover-trigger-width)"
      trigger={
        <button
          type="button"
          disabled={disabled}
          aria-label={tField("fieldValueAria", { field: tNav("projects"), value: summary })}
          className={cn(PICKER_FIELD_TRIGGER, "disabled:pointer-events-none disabled:opacity-50")}
        >
          <span className={cn("min-w-0 truncate", chosen.length === 0 && "text-muted-foreground")}>{summary}</span>
          <HugeiconsIcon icon={ArrowDown01Icon} className="size-4 shrink-0 text-muted-foreground" />
        </button>
      }
    />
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
      description={shareable ? t("shareHelp") : undefined}
      // What sharing allows on the computer stays in sight on a phone too.
      contentProps={{ "data-sheet-keeps-description": "" }}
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
