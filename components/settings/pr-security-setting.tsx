"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { SettingsRow } from "@/components/settings/settings-ui";
import { Switch } from "@/components/ui/switch";
import { useProjects } from "@/lib/projects-context";
import { SETTINGS_SECTIONS } from "@/lib/settings-sections";
import type { Project } from "@/lib/types";
import { useAiRoleAvailable } from "@/lib/use-ai-availability";

/** Turns the security scan of the project's pull requests on or off (MIN-1329). */
export function PrSecuritySetting({ project, isOwner }: { project: Project; isOwner: boolean }) {
  const t = useTranslations("Settings");
  const { updateProject } = useProjects();
  const hasAi = useAiRoleAvailable("llm");
  const saved = project.pr_security_scan_enabled !== false;
  // Mirrored, so the switch flips at once; the project then settles it.
  const [enabled, setEnabled] = useState(saved);
  const [saving, setSaving] = useState(false);
  useEffect(() => setEnabled(saved), [saved]);

  const toggle = async (next: boolean) => {
    if (saving) return;
    setEnabled(next);
    setSaving(true);
    try {
      await updateProject(project.id, { pr_security_scan_enabled: next });
    } catch (error) {
      setEnabled(!next);
      toast.error((error as Error).message);
    } finally {
      setSaving(false);
    }
  };

  if (!hasAi) return null;
  return (
    <SettingsRow
      anchor={SETTINGS_SECTIONS.projectPrSecurity}
      htmlFor="pr-security-scan"
      label={t("prSecurityLabel")}
      hint={t("prSecurityHint")}
      help={t("prSecurityHelp")}
      control={
        <Switch
          id="pr-security-scan"
          checked={enabled}
          onCheckedChange={(next) => void toggle(next)}
          disabled={saving || !isOwner}
        />
      }
    />
  );
}
