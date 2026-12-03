"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useFormatter, useTranslations } from "next-intl";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { SettingsGroup, SettingsRow } from "@/components/settings/settings-ui";
import { Button } from "@/components/ui/button";
import { ConfirmDeleteDialog } from "@/components/ui/confirm-delete-dialog";
import {
  DISCORD_ACCOUNT_LINK_URL,
  discordAccountQueryKey,
  fetchDiscordAccountApi,
  unlinkDiscordAccountApi,
} from "@/lib/discord-api";
import { SETTINGS_SECTIONS } from "@/lib/settings-sections";

/**
 * Discord card of the account's Numo tab (MIN-948): link the Discord account
 * Numo answers as this minddy account, or unlink it. Renders nothing on an
 * instance without a Discord application.
 */
export function AccountDiscordSection() {
  const t = useTranslations("Account");
  const tc = useTranslations("Common");
  const format = useFormatter();
  const queryClient = useQueryClient();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [confirmUnlink, setConfirmUnlink] = useState(false);

  const { data } = useQuery({
    queryKey: discordAccountQueryKey,
    queryFn: fetchDiscordAccountApi,
  });

  // Return from Discord: ?discord=linked (or discord=error).
  const handledCallback = useRef(false);
  useEffect(() => {
    if (handledCallback.current) return;
    const status = searchParams.get("discord");
    if (!status) return;
    handledCallback.current = true;
    if (status === "linked") toast.success(t("discordAccountLinkedToast"));
    else if (status === "error") toast.error(t("discordAccountLinkError"));
    const next = new URLSearchParams(searchParams);
    next.delete("discord");
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }, [searchParams, pathname, router, t]);

  if (!data?.configured) return null;

  const handleUnlink = async () => {
    try {
      await unlinkDiscordAccountApi();
      await queryClient.invalidateQueries({ queryKey: discordAccountQueryKey });
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  return (
    <>
      <SettingsGroup
        anchor={SETTINGS_SECTIONS.accountDiscord}
        title={t("discordAccountTitle")}
        variant="block"
      >
        <SettingsRow
          className="py-0"
          label={t("discordAccountLabel")}
          hint={
            data.linked && data.linkedAt
              ? t("discordAccountLinkedHint", {
                  date: format.dateTime(new Date(data.linkedAt), { dateStyle: "medium" }),
                })
              : t("discordAccountHint")
          }
          control={
            data.linked ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setConfirmUnlink(true)}
              >
                {t("discordAccountUnlink")}
              </Button>
            ) : (
              <Button asChild variant="outline" size="sm">
                <a href={DISCORD_ACCOUNT_LINK_URL}>{t("discordAccountLink")}</a>
              </Button>
            )
          }
        />
      </SettingsGroup>

      <ConfirmDeleteDialog
        open={confirmUnlink}
        onOpenChange={setConfirmUnlink}
        title={t("discordAccountUnlinkTitle")}
        description={t("discordAccountUnlinkDescription")}
        confirmLabel={t("discordAccountUnlink")}
        cancelLabel={tc("cancel")}
        onConfirm={handleUnlink}
      />
    </>
  );
}
