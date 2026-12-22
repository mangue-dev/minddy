"use client";

import { useTranslations } from "next-intl";

import { useHereRepoFolderChooser } from "@/components/code-agent/code-folder-browser";
import { CodeFolderName } from "@/components/code-agent/code-folder-name";
import { Button } from "@/components/ui/button";
import { SettingsGroup, SettingsRow } from "@/components/settings/settings-ui";
import { useCodeRepo } from "@/lib/code-agent/use-code-desktop";
import { SETTINGS_SECTIONS } from "@/lib/settings-sections";

/**
 * Project → Git, in the desktop app only (MIN-1132): the folder on this
 * computer that holds the project's repository, where code agents work,
 * chosen in minddy's folder browser. The page shows the folder's name, and
 * its full path on hover.
 */
export function ProjectCodeRepoSection({ projectId }: { projectId: string }) {
  const t = useTranslations("Settings");
  const { bridge, repo, loaded, forget } = useCodeRepo(projectId);
  const chooser = useHereRepoFolderChooser(projectId);

  if (!bridge || !loaded) return null;

  return (
    <SettingsGroup anchor={SETTINGS_SECTIONS.projectCodeRepo} title={t("codeRepoTitle")}>
      <SettingsRow
        label={t("codeRepoLabel")}
        hint={repo ? <CodeFolderName name={repo.folderName} path={repo.path} className="w-fit max-w-full" /> : t("codeRepoEmpty")}
        help={t("codeRepoHelp")}
        control={
          <div className="flex gap-2">
            {repo ? (
              <Button type="button" variant="ghost" size="sm" disabled={chooser.choosing} onClick={() => void forget()}>
                {t("codeRepoForget")}
              </Button>
            ) : null}
            <Button type="button" variant="outline" size="sm" disabled={chooser.choosing} onClick={chooser.choose}>
              {t(repo ? "codeRepoChange" : "codeRepoChoose")}
            </Button>
          </div>
        }
      />
      {chooser.browser}
    </SettingsGroup>
  );
}
