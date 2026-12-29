"use client";

import { ComputerIcon, SmartPhone01Icon, Logout03Icon, SecurityLockIcon, RefreshIcon } from "@hugeicons/core-free-icons";
import {useState} from "react";
import {useFormatter, useTranslations} from "next-intl";
import {useQueryClient} from "@tanstack/react-query";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "sonner";
import {useAuth} from "@/lib/auth-context";
import {SettingsGroup, SettingsEmpty, SettingsListRow, SettingsRow} from "@/components/settings/settings-ui";
import {SETTINGS_SECTIONS} from "@/lib/settings-sections";
import {useMfaStatusQuery, useSecondFactorWaived} from "@/lib/use-mfa-status";
import { reloadTwoFactorStatus, TwoFactorSetupStages, TwoFactorSignInAgain, useTwoFactorSetup } from "@/components/settings/two-factor-setup";
import {isMobileDeviceLabel} from "@/lib/device-label";
import {authSessionsQueryKey, revokeAuthSessionApi, useAuthSessionsQuery} from "@/lib/use-auth-sessions-query";
import type {AuthSessionSummary} from "@/lib/types";
import { ConfirmDeleteDialog } from "@/components/ui/confirm-delete-dialog";
import { TextLinesSkeleton, RowsSkeleton } from "@/components/loading-skeletons";
import { MetaList } from "@/components/ui/meta-list";
import { AccountAccessRow } from "@/components/settings/account-access-row";
import { LocalAccountPasswordGroup } from "@/components/settings/local-account-password";

/**
 * Account settings → “Second factor” (MIN-132).
 *
 * Optional, and available to everyone — including Google and GitHub accounts:
 * “signed in with Google” is only a second factor if the person has enabled it
 * at Google, which we cannot know from here. A note says it, the choice remains
 * to her.
 *
 * Enrollment and the recovery codes live in `two-factor-setup.tsx`, shared
 * with an administrator's onboarding (MIN-1223).
 *
 * ## Why an insert and not one more setting
 *
 * Rendered like the other settings lines, this choice also read anodine
 * than a time zone. It is not: this account opens the related Git repositories
 * WRITING, via the code agent. As long as 2FA is inactive, the
 * section therefore carries an insert which says what is really at stake — and the
 * settings page places a sticker on the tab, so that the recommendation exists
 * also when you have not come to get it. Once activated, the insert is silent:
 * it notes, it does not congratulate.
 *
 * ## Sessions
 *
 * A session lasts up to a year while it is used, and signing out only ends the
 * session of this device (`scope: "local"`). The “Sessions” group lists the
 * account's live sessions (`/api/account/sessions`). Each other session can be
 * ended on its own, and one explicit gesture ends every other one at once,
 * apart from the automatic cut when two-factor authentication is turned on. This device stays signed in:
 * `scope: "others"` keeps the current refresh token. What does not depend on a
 * session (runners, connected apps, project API keys) has its own row,
 * `account-access-row.tsx` (MIN-1282).
 */

export function AccountSecuritySection() {
  const t = useTranslations("AccountSecurity");
  const tc = useTranslations("Common");
  const format = useFormatter();
  const { user, refreshUser, signOutOtherSessions } = useAuth();
  const queryClient = useQueryClient();

  const { status } = useMfaStatusQuery();
  // The desktop app's local instance offers no second factor (MIN-1164); an
  // account that turned one on before keeps the card, to turn it off.
  const offersTwoFactor = !useSecondFactorWaived() || status?.enabled === true;
  const setup = useTwoFactorSetup();
  const [busy, setBusy] = useState(false);

  const [disableOpen, setDisableOpen] = useState(false);
  const [regenerateOpen, setRegenerateOpen] = useState(false);

  const [signOutOthersOpen, setSignOutOthersOpen] = useState(false);
  const [toRevoke, setToRevoke] = useState<AuthSessionSummary | null>(null);
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [signingOutOthers, setSigningOutOthers] = useState(false);
  const [signOutOthersError, setSignOutOthersError] = useState<string | null>(null);
  const {
    sessions,
    loading: sessionsLoading,
    failed: sessionsFailed,
  } = useAuthSessionsQuery();

  const provider = (user?.app_metadata?.provider as string | undefined) ?? "email";
  const providerLabel =
    provider === "google" ? "Google" : provider === "github" ? "GitHub" : provider === "apple" ? "Apple" : null;

  // The tab's badge reads the same cache: invalidating it updates both.
  const reloadStatus = () => reloadTwoFactorStatus(queryClient);

  const regenerate = async () => {
    setBusy(true);
    try {
      const response = await fetch("/api/account/mfa/recovery-codes", { method: "POST" });
      if (!response.ok) {
        const body = (await response.json().catch(() => ({}))) as { error?: string };
        throw new Error(body.error ?? t("genericError"));
      }
      const { recoveryCodes: codes } = (await response.json()) as { recoveryCodes: string[] };
      setup.showCodes(codes);
      reloadStatus();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const disable = async () => {
    setBusy(true);
    try {
      const response = await fetch("/api/account/mfa", { method: "DELETE" });
      if (!response.ok) {
        const body = (await response.json().catch(() => ({}))) as { error?: string };
        throw new Error(body.error ?? t("genericError"));
      }
      await refreshUser();
      toast.success(t("disabledToast"));
      reloadStatus();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  // Only the list proves there is nothing to end; while it loads or fails,
  // the gesture stays available.
  const noOtherSession =
    !sessionsLoading && !sessionsFailed && sessions.every((session) => session.current);

  const sessionName = (session: AuthSessionSummary) =>
    session.browser && session.platform
      ? t("sessionDevice", { browser: session.browser, platform: session.platform })
      : (session.browser ?? session.platform ?? t("sessionUnknownDevice"));

  const sessionSubtitle = (session: AuthSessionSummary) => {
    const signedIn = t("sessionSignedIn", {
      date: format.dateTime(new Date(session.created_at), { dateStyle: "medium" }),
    });
    const activity = session.current
      ? t("sessionCurrent")
      : t("sessionLastActive", {
          date: format.dateTime(new Date(session.last_active_at), {
            dateStyle: "medium",
            timeStyle: "short",
          }),
        });
    return <MetaList items={[activity, signedIn]} />;
  };

  const revokeSession = async (session: AuthSessionSummary) => {
    setRevokingId(session.id);
    try {
      await revokeAuthSessionApi(session.id);
      toast.success(t("signOutSessionToast", { device: sessionName(session) }));
    } catch (e) {
      // 404: the session ended in the meantime, which is the outcome asked for.
      if ((e as Error).message === "revoke_404") {
        toast.success(t("signOutSessionToast", { device: sessionName(session) }));
      } else {
        toast.error(t("signOutSessionError"));
      }
    } finally {
      setRevokingId(null);
      void queryClient.invalidateQueries({ queryKey: authSessionsQueryKey });
    }
  };

  const signOutOthers = async () => {
    setSigningOutOthers(true);
    setSignOutOthersError(null);
    try {
      await signOutOtherSessions();
      toast.success(t("signOutOthersToast"));
      void queryClient.invalidateQueries({ queryKey: authSessionsQueryKey });
    } catch {
      // GoTrue's message is English and technical; the row keeps a localized
      // failure in place so the person knows the other devices are still open.
      setSignOutOthersError(t("signOutOthersError"));
    } finally {
      setSigningOutOthers(false);
    }
  };

  return (
    <>
      {/* `variant="block"`: The three states (recommendation, enrollment, codes)
 are a stack WIZARD, not key/value rows. The front-bordered
 inserts have lost their frame — they are IN the card, and the double-bordered
 was part of the noise. */}
      {offersTwoFactor && (
        <SettingsGroup
          anchor={SETTINGS_SECTIONS.accountSecurity}
          title={t("title")}
          variant="block"
        >
          {status === null ? (
            <TextLinesSkeleton lines={2} />
          ) : setup.stage !== "idle" ? (
            <TwoFactorSetupStages setup={setup} />
          ) : status.enabled ? (
            /* Enabled: the same block, but silent. He notes the state and
   gives the two maintenance gestures — he does not congratulate anyone. */
            <div className="space-y-3">
              <div className="space-y-1">
                <p className="text-sm font-medium">{t("enabledCardTitle")}</p>
                <p className="text-xs text-muted-foreground">
                  {t("recoveryCodesLeft", { count: status.unusedRecoveryCodes })}
                </p>
                {status.unusedRecoveryCodes === 0 && (
                  <p role="status" className="text-xs text-destructive">{t("noRecoveryCodesLeft")}</p>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={busy}
                  onClick={() => setRegenerateOpen(true)}
                >
                  {t("regenerateCodes")}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={busy}
                  onClick={() => setDisableOpen(true)}
                >
                  {t("disableButton")}
                </Button>
              </div>
            </div>
          ) : (
            /* Inactive: the recommendation. The title names what is at stake —
   not the functionality, which is already written just above. */
            <div className="space-y-3">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-medium">{t("recommendTitle")}</p>
                  <Badge variant="secondary" className="border-primary/30 text-primary">
                    {t("recommendedBadge")}
                  </Badge>
                </div>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {t("recommendBody")}
                </p>
                {providerLabel && (
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {t("oauthNote", { provider: providerLabel })}
                  </p>
                )}
              </div>
              <TwoFactorSignInAgain setup={setup} />
              <Button size="sm" disabled={setup.busy} onClick={() => void setup.start()}>
                {setup.busy && <Spinner />}
                {t("enableButton")}
              </Button>
            </div>
          )}
        </SettingsGroup>
      )}

      <LocalAccountPasswordGroup />

      <SettingsGroup
        anchor={SETTINGS_SECTIONS.accountSessions}
        title={t("sessionsTitle")}
      >
        <SettingsRow
          label={t("signOutOthersLabel")}
          hint={t("signOutOthersHint")}
          control={
            <Button
              variant="destructive"
              size="sm"
              disabled={signingOutOthers || noOtherSession}
              onClick={() => setSignOutOthersOpen(true)}
            >
              {signingOutOthers && <Spinner />}
              {t("signOutOthersButton")}
            </Button>
          }
        >
          {signOutOthersError && (
            <p role="alert" className="text-sm text-destructive">
              {signOutOthersError}
            </p>
          )}
        </SettingsRow>
        <AccountAccessRow />
        {sessionsLoading ? (
          <RowsSkeleton rows={2} leading="avatar" secondLine rowClassName="py-3" />
        ) : sessionsFailed ? (
          <SettingsEmpty>{t("sessionsLoadError")}</SettingsEmpty>
        ) : (
          sessions.map((session) => (
            <SettingsListRow
              key={session.id}
              icon={isMobileDeviceLabel(session.platform) ? SmartPhone01Icon : ComputerIcon}
              title={sessionName(session)}
              subtitle={sessionSubtitle(session)}
              action={
                !session.current && (
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={revokingId === session.id}
                    onClick={() => setToRevoke(session)}
                  >
                    {revokingId === session.id && <Spinner />}
                    {t("signOutSessionButton")}
                  </Button>
                )
              }
            />
          ))
        )}
      </SettingsGroup>

      <ConfirmDeleteDialog icon={Logout03Icon}
        open={toRevoke !== null}
        onOpenChange={(open) => {
          if (!open) setToRevoke(null);
        }}
        title={t("signOutSessionConfirmTitle", {
          device: toRevoke ? sessionName(toRevoke) : "",
        })}
        description={t("signOutSessionConfirmDescription")}
        confirmLabel={t("signOutSessionButton")}
        cancelLabel={tc("cancel")}
        onConfirm={() => {
          const session = toRevoke;
          setToRevoke(null);
          if (session) void revokeSession(session);
        }}
      />

      <ConfirmDeleteDialog icon={Logout03Icon}
        open={signOutOthersOpen}
        onOpenChange={setSignOutOthersOpen}
        title={t("signOutOthersConfirmTitle")}
        description={t("signOutOthersConfirmDescription")}
        confirmLabel={t("signOutOthersButton")}
        cancelLabel={tc("cancel")}
        isLoading={signingOutOthers}
        onConfirm={() => {
          setSignOutOthersOpen(false);
          void signOutOthers();
        }}
      />

      <ConfirmDeleteDialog icon={SecurityLockIcon}
        open={disableOpen}
        onOpenChange={setDisableOpen}
        title={t("disableConfirmTitle")}
        description={t("disableConfirmDescription")}
        confirmLabel={t("disableButton")}
        cancelLabel={tc("cancel")}
        isLoading={busy}
        onConfirm={() => {
          setDisableOpen(false);
          void disable();
        }}
      />

      <AlertDialog open={regenerateOpen} onOpenChange={setRegenerateOpen}>
        <AlertDialogContent>
          <AlertDialogHeader icon={RefreshIcon}>
            <AlertDialogTitle>{t("regenerateConfirmTitle")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("regenerateConfirmDescription")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>{tc("cancel")}</AlertDialogCancel>
            <AlertDialogAction
              disabled={busy}
              onClick={(e) => {
                e.preventDefault();
                setRegenerateOpen(false);
                void regenerate();
              }}
            >
              {t("regenerateCodes")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
