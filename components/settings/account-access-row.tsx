"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useQueryClient } from "@tanstack/react-query";
import { Unlink04Icon } from "@hugeicons/core-free-icons";
import { SettingsRow } from "@/components/settings/settings-ui";
import { Button } from "@/components/ui/button";
import { ConfirmDeleteDialog } from "@/components/ui/confirm-delete-dialog";
import { hasAccountAccess } from "@/lib/account-access";
import { CODE_DEVICES_KEY } from "@/lib/query-keys";
import {
  accountAccessQueryKey, useAccountAccessList, useAccountAccessQuery, useDisconnectAccountAccess,
} from "@/lib/use-account-access";
import { oauthGrantsQueryKey } from "@/lib/use-oauth-grants-query";

/**
 * Settings → Security → Sessions: disconnects at once what signing out the
 * other devices leaves connected (MIN-1282), as the end of a password reset
 * offers. Off when nothing is; available when it could not be counted.
 */
export function AccountAccessRow() {
  const t = useTranslations("AccountSecurity");
  const tAuth = useTranslations("Auth");
  const tc = useTranslations("Common");
  const queryClient = useQueryClient();
  const { access } = useAccountAccessQuery();
  const list = useAccountAccessList();
  const disconnect = useDisconnectAccountAccess();
  const [open, setOpen] = useState(false);

  const none = access !== null && !hasAccountAccess(access);
  const connected = access && !none ? list(access) : null;

  const confirm = async () => {
    if (await disconnect()) setOpen(false);
    // Even after a failure: part of it may be cut.
    for (const queryKey of [accountAccessQueryKey, oauthGrantsQueryKey, CODE_DEVICES_KEY, ["integrations"]]) {
      void queryClient.invalidateQueries({ queryKey });
    }
  };

  return (
    <>
      <SettingsRow
        label={t("accessLabel")}
        hint={none ? t("accessNone") : connected ? t("accessConnected", { list: connected }) : t("accessHint")}
        control={
          <Button variant="destructive" size="sm" disabled={none} onClick={() => setOpen(true)}>
            {tAuth("resetAccessConfirm")}
          </Button>
        }
      />
      <ConfirmDeleteDialog
        icon={Unlink04Icon}
        open={open}
        onOpenChange={setOpen}
        title={t("accessConfirmTitle")}
        description={connected ? t("accessConfirmBody", { list: connected }) : t("accessConfirmBodyUncounted")}
        confirmLabel={tAuth("resetAccessConfirm")}
        cancelLabel={tc("cancel")}
        closeOnConfirm={false}
        onConfirm={confirm}
      />
    </>
  );
}
