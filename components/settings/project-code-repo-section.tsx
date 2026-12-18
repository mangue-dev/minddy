"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { SettingsGroup, SettingsRow } from "@/components/settings/settings-ui";
import { useCodeRepo } from "@/lib/code-agent/use-code-desktop";
import { SETTINGS_SECTIONS } from "@/lib/settings-sections";

/**
 * Project → Git, in the desktop app only (MIN-1132): the folder on this
 * computer that holds the project's repository, where code agents work. The
 * path stays on the device; the page only shows the folder's name.
 */
export function ProjectCodeRepoSection({ projectId }: { projectId: string }) {
  const t = useTranslations("Settings");
  const { bridge, repo, loaded, choose, forget } = useCodeRepo(projectId);
  const [busy, setBusy] = useState(false);

  if (!bridge || !loaded) return null;

  const pick = async () => {
    setBusy(true);
    try {
      const choice = await choose();
      if (choice?.status === "not_git") toast.error(t("codeRepoNotGit"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <SettingsGroup anchor={SETTINGS_SECTIONS.projectCodeRepo} title={t("codeRepoTitle")}>
      <SettingsRow
        label={t("codeRepoLabel")}
        hint={repo ? repo.folderName : t("codeRepoEmpty")}
        help={t("codeRepoHelp")}
        control={
          <div className="flex gap-2">
            {repo ? (
              <Button type="button" variant="ghost" size="sm" disabled={busy} onClick={() => void forget()}>
                {t("codeRepoForget")}
              </Button>
            ) : null}
            <Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => void pick()}>
              {t(repo ? "codeRepoChange" : "codeRepoChoose")}
            </Button>
          </div>
        }
      />
    </SettingsGroup>
  );
}
