"use client";

import { useTranslations } from "next-intl";
import { Switch } from "@/components/ui/switch";
import { SettingsGroup, SettingsRow } from "@/components/settings/settings-ui";
import { useAccountPreference } from "@/components/settings/use-account-preference";
import {
  CODE_AUTO_FIX_META_KEY, CODE_AUTO_MERGE_META_KEY, CODE_AUTO_OPEN_PR_META_KEY,
  resolveCodeAutoFix, resolveCodeAutoMerge, resolveCodeAutoOpenPr,
} from "@/lib/code-agent/pull-request-preferences";
import { SETTINGS_SECTIONS } from "@/lib/settings-sections";

/**
 * Account → Code, on every device (MIN-1315): the automatic options each pull
 * request opened during a conversation starts with. The labels are those of
 * the pull request's own menu, which still changes them. Before them, whether
 * the agent opens one by itself after implementing an issue (MIN-1346).
 */
export function AccountCodePullRequestsSection() {
  const t = useTranslations("Account");
  const tCode = useTranslations("CodeAgent");
  const tPr = useTranslations("PullRequests");
  const [autoMerge, setAutoMerge, ready] = useAccountPreference(CODE_AUTO_MERGE_META_KEY, resolveCodeAutoMerge);
  const [autoOpen, setAutoOpen] = useAccountPreference(CODE_AUTO_OPEN_PR_META_KEY, resolveCodeAutoOpenPr);
  const [autoFix, setAutoFix] = useAccountPreference(CODE_AUTO_FIX_META_KEY, resolveCodeAutoFix);

  return (
    <SettingsGroup
      anchor={SETTINGS_SECTIONS.accountCodePullRequests}
      title={t("codePullRequestsTitle")}
      help={t("codePullRequestsHelp")}
    >
      <SettingsRow
        htmlFor="account-code-auto-open-pr"
        label={t("codeAutoOpenPr")}
        hint={t("codeAutoOpenPrHint")}
        control={
          <Switch id="account-code-auto-open-pr" checked={autoOpen} disabled={!ready}
            onCheckedChange={(value) => void setAutoOpen(value)} />
        }
      />
      <SettingsRow
        htmlFor="account-code-auto-merge"
        label={tPr("autoMergeWhenReady")}
        hint={tCode("autoMergeHint")}
        control={
          <Switch id="account-code-auto-merge" checked={autoMerge} disabled={!ready}
            onCheckedChange={(value) => void setAutoMerge(value)} />
        }
      />
      <SettingsRow
        htmlFor="account-code-auto-fix"
        label={tCode("autoFix")}
        hint={tCode("autoFixHint")}
        control={
          <Switch id="account-code-auto-fix" checked={autoFix} disabled={!ready}
            onCheckedChange={(value) => void setAutoFix(value)} />
        }
      />
    </SettingsGroup>
  );
}
