"use client";

import {useEffect, useState} from "react";
import {useTranslations} from "next-intl";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";

import {useAuth} from "@/lib/auth-context";
import {SettingsGroup, SettingsRow} from "@/components/settings/settings-ui";
import {SETTINGS_SECTIONS} from "@/lib/settings-sections";
import {
  NOTIFICATION_CATEGORY_META_KEYS,
  NOTIFICATION_GROUPS,
  resolveNotificationPrefs,
} from "@/lib/notification-prefs";
import type {NotificationCategory, NotificationGroupId, NotificationPrefs} from "@/lib/notification-prefs";

/**
 * Account → Notifications (MIN-82): which triggers notify the account, one
 * card per group of `NOTIFICATION_GROUPS`. Same account-preferences pattern as
 * Cycles: everything in auth user_metadata, optimistic local state, write
 * through updateUserMetadata, revert + toast on failure. Turning a switch off
 * stops FUTURE notifications, it never erases existing ones.
 */
export function AccountNotificationsSection() {
  const t = useTranslations("NotificationSettings");
  const { user, updateUserMetadata } = useAuth();

  const [prefs, setPrefs] = useState<NotificationPrefs>(
    resolveNotificationPrefs(user?.user_metadata)
  );
  useEffect(() => {
    setPrefs(resolveNotificationPrefs(user?.user_metadata));
  }, [user]);

  const save = async (category: NotificationCategory, value: boolean) => {
    if (!user) return;
    const prev = prefs;
    setPrefs({ ...prefs, [category]: value }); // optimistic — revert on failure
    try {
      await updateUserMetadata({
        [NOTIFICATION_CATEGORY_META_KEYS[category]]: value,
      });
    } catch (e) {
      setPrefs(prev);
      toast.error((e as Error).message);
    }
  };

  const rows = (group: NotificationGroupId) =>
    NOTIFICATION_GROUPS.find(({ id }) => id === group)!.categories.map((category) => (
      <SettingsRow
        key={category}
        htmlFor={`notif-${category}`}
        label={t(`${category}Label`)}
        hint={t(`${category}Desc`)}
        control={
          <Switch
            id={`notif-${category}`}
            checked={prefs[category]}
            onCheckedChange={(v) => void save(category, v)}
            disabled={!user}
          />
        }
      />
    ));

  return (
    <>
      {/* What holds for every switch is said once, on the first card. */}
      <SettingsGroup anchor={SETTINGS_SECTIONS.accountNotifications} title={t("projectsTitle")} help={t("help")}>
        {rows("projects")}
      </SettingsGroup>
      <SettingsGroup
        anchor={SETTINGS_SECTIONS.accountNotificationsPullRequests}
        title={t("pullRequestsTitle")}
        help={t("pullRequestsHelp")}
      >
        {rows("pullRequests")}
      </SettingsGroup>
      <SettingsGroup anchor={SETTINGS_SECTIONS.accountNotificationsAgents} title={t("agentsTitle")}>
        {rows("agents")}
      </SettingsGroup>
    </>
  );
}
