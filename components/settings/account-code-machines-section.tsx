"use client";

import { useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { HugeiconsIcon } from "@hugeicons/react";
import { Delete02Icon, Download04Icon, MoreHorizontalIcon, PencilEdit02Icon, UserGroupIcon } from "@hugeicons/core-free-icons";
import { CodeMachineGlyph, CodeMachineIconPicker, CodeMachineStatusDot, useCodeMachineName } from "@/components/code-agent/code-machine";
import { AddMachineWizard } from "@/components/code-agent/add-machine-wizard";
import { ShareMachineDialog } from "@/components/code-agent/code-machine-share";
import { FormDialog } from "@/components/form-dialog";
import { RowsSkeleton } from "@/components/loading-skeletons";
import { SettingsEmpty, SettingsGroup, SettingsListRow } from "@/components/settings/settings-ui";
import { Button } from "@/components/ui/button";
import { ConfirmDeleteDialog } from "@/components/ui/confirm-delete-dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { MetaList } from "@/components/ui/meta-list";
import { Spinner } from "@/components/ui/spinner";
import { CODE_AGENT_CLI_LABELS } from "@/lib/code-agent/capabilities";
import {
  CODE_MACHINE_NAME_MAX, defaultCodeMachineIcon, isCodeDeviceOnline, type CodeDevice, type CodeMachineIcon,
} from "@/lib/code-agent/remote";
import { isMachineBehind } from "@/lib/code-agent/runner-version";
import { useCodeDeviceId } from "@/lib/code-agent/use-code-desktop";
import { useCodeMachines } from "@/lib/code-agent/use-code-machines";
import { removeCodeDeviceApi, updateCodeDeviceApi, updateCodeRunnerApi } from "@/lib/code-sessions-api";
import { CODE_DEVICES_KEY } from "@/lib/query-keys";
import { SETTINGS_SECTIONS } from "@/lib/settings-sections";

/**
 * Account → Code → Computers (MIN-1212), on every device: each machine of the
 * account that runs code agents, the desktop app's installations and the
 * runners alike, online (green) or not (gray, with when it was last seen).
 * Its owner adds one (the wizard), renames it, changes its icon, shares a
 * runner with the team of chosen projects (MIN-1215), updates a runner that
 * is behind, and removes one, which cuts a runner's access at once. A desktop
 * installation updates with the app; only its version shows. Runners others
 * shared are not listed here: they show where they can be used.
 */
export function AccountCodeMachinesSection() {
  const t = useTranslations("CodeMachines");
  const tc = useTranslations("Common");
  const format = useFormatter();
  const client = useQueryClient();
  const { all: machines, loaded } = useCodeMachines({ precise: true });
  const all = machines.filter((device) => device.owner === null);
  const localId = useCodeDeviceId();
  const name = useCodeMachineName();
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<CodeDevice | null>(null);
  const [sharing, setSharing] = useState<CodeDevice | null>(null);
  const [toRemove, setToRemove] = useState<CodeDevice | null>(null);
  const [updating, setUpdating] = useState<string | null>(null);
  const now = Date.now();

  const refresh = () => client.invalidateQueries({ queryKey: CODE_DEVICES_KEY });

  const update = async (device: CodeDevice) => {
    setUpdating(device.id);
    try {
      await updateCodeRunnerApi(device.id);
      toast.success(t("updateSent", { name: name(device) }));
    } catch {
      toast.error(t("updateFailed"));
    } finally {
      setUpdating(null);
    }
  };

  const remove = async () => {
    if (!toRemove) return;
    try {
      await removeCodeDeviceApi(toRemove.id);
      toast.success(t("removed", { name: name(toRemove) }));
    } catch {
      toast.error(t("removeFailed"));
    } finally {
      void refresh();
    }
  };

  const subtitle = (device: CodeDevice) => {
    const online = isCodeDeviceOnline(device, now);
    return (
      <MetaList
        items={[
          online ? t("online") : t("seen", { when: format.relativeTime(new Date(device.seenAt), now) }),
          device.kind === "runner" ? t("kindRunner") : t("kindDesktop"),
          device.version && t("version", { version: device.version }),
          device.clis.length > 0 && device.clis.map((cli) => CODE_AGENT_CLI_LABELS[cli]).join(", "),
          device.sharedProjectIds.length > 0 && t("sharedWith", { count: device.sharedProjectIds.length }),
          // Online, the Update button says it.
          device.kind === "runner" && isMachineBehind(device.version) && !online && t("updateAvailable"),
        ]}
      />
    );
  };

  return (
    <>
      <SettingsGroup
        anchor={SETTINGS_SECTIONS.accountCodeMachines}
        title={t("title")}
        help={t("help")}
        action={(
          <Button type="button" variant="ghost" size="sm" onClick={() => setAdding(true)}>
            {t("addMachine")}
          </Button>
        )}
      >
        {!loaded ? (
          <RowsSkeleton rows={2} leading="avatar" secondLine rowClassName="py-3" />
        ) : all.length === 0 ? (
          <SettingsEmpty>{t("empty")}</SettingsEmpty>
        ) : all.map((device) => (
          <SettingsListRow
            key={device.id}
            avatar={(
              <span className="relative flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground">
                <CodeMachineGlyph device={device} />
                <CodeMachineStatusDot device={device} now={now} className="absolute -right-0.5 -bottom-0.5 size-2.5 ring-2 ring-card" />
              </span>
            )}
            title={device.id === localId ? t("thisComputer", { name: name(device) }) : name(device)}
            subtitle={subtitle(device)}
            action={(
              <>
                {device.kind === "runner" && isMachineBehind(device.version) && isCodeDeviceOnline(device, now) ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={updating === device.id}
                    onClick={() => void update(device)}
                  >
                    {updating === device.id ? <Spinner /> : <HugeiconsIcon icon={Download04Icon} className="size-4" />}
                    {t("update")}
                  </Button>
                ) : null}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button type="button" variant="ghost" size="icon-sm" aria-label={t("manage", { name: name(device) })}>
                      <HugeiconsIcon icon={MoreHorizontalIcon} className="size-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onSelect={() => setEditing(device)}>
                      <HugeiconsIcon icon={PencilEdit02Icon} />
                      {t("edit")}
                    </DropdownMenuItem>
                    {device.kind === "runner" ? (
                      <DropdownMenuItem onSelect={() => setSharing(device)}>
                        <HugeiconsIcon icon={UserGroupIcon} />
                        {t("share")}
                      </DropdownMenuItem>
                    ) : null}
                    <DropdownMenuItem variant="destructive" onSelect={() => setToRemove(device)}>
                      <HugeiconsIcon icon={Delete02Icon} />
                      {tc("remove")}
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </>
            )}
          />
        ))}
      </SettingsGroup>

      {adding ? <AddMachineWizard open onOpenChange={setAdding} /> : null}
      {sharing ? (
        <ShareMachineDialog
          device={sharing}
          onClose={() => setSharing(null)}
          onSaved={() => void refresh()}
        />
      ) : null}
      {editing ? (
        <EditMachineDialog
          device={editing}
          onClose={() => setEditing(null)}
          onSaved={() => void refresh()}
        />
      ) : null}
      <ConfirmDeleteDialog
        open={toRemove !== null}
        onOpenChange={(open) => !open && setToRemove(null)}
        title={t("removeTitle", { name: toRemove ? name(toRemove) : "" })}
        description={toRemove?.kind === "runner" ? t("removeRunnerDescription") : t("removeDesktopDescription")}
        confirmLabel={tc("remove")}
        cancelLabel={tc("cancel")}
        onConfirm={remove}
      />
    </>
  );
}

function EditMachineDialog({ device, onClose, onSaved }: {
  device: CodeDevice;
  onClose: () => void;
  onSaved: () => void;
}) {
  const t = useTranslations("CodeMachines");
  const tc = useTranslations("Common");
  const named = useCodeMachineName();
  const [name, setName] = useState(device.name ?? "");
  const [icon, setIcon] = useState<CodeMachineIcon>(device.icon ?? defaultCodeMachineIcon(device));
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true);
    try {
      await updateCodeDeviceApi(device.id, { name: name.trim() || null, icon });
      onSaved();
      onClose();
    } catch {
      toast.error(t("saveFailed"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <FormDialog
      open
      onOpenChange={(open) => !open && onClose()}
      icon={PencilEdit02Icon}
      title={t("editTitle")}
      onSubmit={submit}
      submitLabel={tc("save")}
      submitting={busy}
      formClassName="flex flex-col gap-4"
    >
      <div className="flex items-center gap-2">
        <CodeMachineIconPicker value={icon} onChange={setIcon} />
        <Input
          autoFocus
          value={name}
          maxLength={CODE_MACHINE_NAME_MAX}
          onChange={(event) => setName(event.target.value)}
          placeholder={named({ name: null, platform: device.platform })}
          aria-label={t("nameLabel")}
        />
      </div>
    </FormDialog>
  );
}
