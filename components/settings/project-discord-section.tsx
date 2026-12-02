"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useFormatter, useTranslations } from "next-intl";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowDown01Icon as ChevronDown, LinkOffIcon as Link2Off } from "@hugeicons/core-free-icons";
import { AppIcon } from "@/components/icon";
import { SearchSelect } from "@/components/search-select";
import {
  SettingsEmpty,
  SettingsGroup,
  SettingsListRow,
  SettingsRow,
} from "@/components/settings/settings-ui";
import { Button } from "@/components/ui/button";
import { ConfirmDeleteDialog } from "@/components/ui/confirm-delete-dialog";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import type { DiscordFeedEvent, DiscordLinkView } from "@/lib/discord";
import {
  disconnectProjectDiscordApi,
  fetchProjectDiscordApi,
  projectDiscordQueryKey,
  startDiscordConnectApi,
  updateProjectDiscordApi,
} from "@/lib/discord-api";

/**
 * Discord card of the project's Integrations tab (MIN-948): connect a server,
 * pick the channel that receives issue activity, choose which events go out.
 * Owner only, like the rest of the tab. Renders nothing on an instance without
 * a Discord application.
 */
export function ProjectDiscordSection({ projectId }: { projectId: string }) {
  const t = useTranslations("Settings");
  const tc = useTranslations("Common");
  const format = useFormatter();
  const queryClient = useQueryClient();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const { data, isPending } = useQuery({
    queryKey: projectDiscordQueryKey(projectId),
    queryFn: () => fetchProjectDiscordApi(projectId),
  });
  const [connecting, setConnecting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmDisconnect, setConfirmDisconnect] = useState(false);

  // Return from Discord: ?discord=connected (or discord=error).
  const handledCallback = useRef(false);
  useEffect(() => {
    if (handledCallback.current) return;
    const status = searchParams.get("discord");
    if (!status) return;
    handledCallback.current = true;
    if (status === "connected") toast.success(t("discordConnectedToast"));
    else if (status === "error") toast.error(t("discordConnectError"));
    const next = new URLSearchParams(searchParams);
    next.delete("discord");
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }, [searchParams, pathname, router, t]);

  if (!isPending && !data?.configured) return null;

  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: projectDiscordQueryKey(projectId) });

  const handleConnect = async () => {
    setConnecting(true);
    try {
      const { url } = await startDiscordConnectApi(projectId);
      window.location.href = url;
    } catch (err) {
      toast.error((err as Error).message);
      setConnecting(false);
    }
  };

  const save = async (patch: Parameters<typeof updateProjectDiscordApi>[1]) => {
    setSaving(true);
    try {
      await updateProjectDiscordApi(projectId, patch);
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      await refresh();
      setSaving(false);
    }
  };

  const handleDisconnect = async () => {
    try {
      await disconnectProjectDiscordApi(projectId);
      await refresh();
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  const connectButton = (
    <Button type="button" variant="outline" size="sm" onClick={handleConnect} disabled={connecting}>
      {connecting ? <Spinner /> : null}
      {t("discordConnect")}
    </Button>
  );

  const link = data?.link ?? null;
  return (
    <>
      <SettingsGroup title={t("discordTitle")} variant={link ? "rows" : "block"}>
        {isPending ? (
          <SettingsEmpty className="py-0">{t("gitLoading")}</SettingsEmpty>
        ) : link ? (
          <LinkedServer
            link={link}
            saving={saving}
            connectButton={connectButton}
            onSave={save}
            onDisconnect={() => setConfirmDisconnect(true)}
            lastPost={
              link.lastStatus === "ok" && link.lastAt
                ? t("discordLastOk", {
                    date: format.dateTime(new Date(link.lastAt), {
                      dateStyle: "medium",
                      timeStyle: "short",
                    }),
                  })
                : link.lastStatus === "failed"
                  ? t("discordLastFailed")
                  : link.lastStatus === "disconnected"
                    ? t("discordLastDisconnected")
                    : null
            }
          />
        ) : (
          <SettingsRow
            className="py-0"
            label={t("discordServerLabel")}
            hint={t("discordConnectHint")}
            control={connectButton}
          />
        )}
      </SettingsGroup>

      <ConfirmDeleteDialog
        open={confirmDisconnect}
        onOpenChange={setConfirmDisconnect}
        title={t("discordDisconnectTitle")}
        description={t("discordDisconnectDescription")}
        confirmLabel={t("discordDisconnect")}
        cancelLabel={tc("cancel")}
        onConfirm={handleDisconnect}
      />
    </>
  );
}

function LinkedServer({
  link,
  saving,
  connectButton,
  lastPost,
  onSave,
  onDisconnect,
}: {
  link: DiscordLinkView;
  saving: boolean;
  connectButton: React.ReactNode;
  lastPost: string | null;
  onSave: (patch: { channel_id?: string | null; events?: DiscordFeedEvent[] }) => void;
  onDisconnect: () => void;
}) {
  const t = useTranslations("Settings");
  const channel = link.channels.find((c) => c.id === link.channelId) ?? null;
  const toggle = (event: DiscordFeedEvent, on: boolean) =>
    onSave({
      events: on
        ? [...new Set([...link.events, event])]
        : link.events.filter((e) => e !== event),
    });

  return (
    <>
      <SettingsListRow
        title={link.guildName || t("discordServerLabel")}
        subtitle={
          link.reach === "gone"
            ? t("discordGone")
            : link.reach === "unavailable"
              ? t("discordUnavailable")
              : lastPost
        }
        truncateSubtitle={false}
        action={
          <div className="flex items-center gap-2">
            {link.reach === "gone" ? connectButton : null}
            <Button type="button" variant="outline" size="sm" onClick={onDisconnect}>
              <AppIcon icon={Link2Off} className="size-4" />
              {t("discordDisconnect")}
            </Button>
          </div>
        }
      />
      {link.reach === "ok" && (
        <>
          <SettingsRow
            label={t("discordChannelLabel")}
            hint={
              link.channels.length === 0
                ? t("discordNoChannels")
                : t("discordChannelHint")
            }
            control={
              <SearchSelect
                value={link.channelId}
                onChange={(value) => value && onSave({ channel_id: value })}
                options={link.channels.map((c) => ({ value: c.id, label: `#${c.name}` }))}
                searchPlaceholder={t("discordChannelSearch")}
                emptyText={t("discordChannelEmpty")}
                align="end"
                trigger={
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={saving || link.channels.length === 0}
                  >
                    <span className="max-w-48 truncate">
                      {channel ? `#${channel.name}` : t("discordChannelChoose")}
                    </span>
                    <AppIcon icon={ChevronDown} className="size-4" />
                  </Button>
                }
              />
            }
          />
          <SettingsRow
            htmlFor="discord-event-created"
            label={t("discordEventCreated")}
            control={
              <Switch
                id="discord-event-created"
                checked={link.events.includes("issue.created")}
                onCheckedChange={(on) => toggle("issue.created", on)}
                disabled={saving}
              />
            }
          />
          <SettingsRow
            htmlFor="discord-event-status"
            label={t("discordEventStatus")}
            control={
              <Switch
                id="discord-event-status"
                checked={link.events.includes("issue.status_changed")}
                onCheckedChange={(on) => toggle("issue.status_changed", on)}
                disabled={saving}
              />
            }
          />
        </>
      )}
    </>
  );
}
