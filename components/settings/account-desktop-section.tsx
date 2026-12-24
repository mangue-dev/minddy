"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import { Download01Icon } from "@hugeicons/core-free-icons";
import {useEffect, useState} from "react";
import {useTranslations} from "next-intl";

import { Button } from "@/components/ui/button";

import {getDesktopBridge} from "@/lib/desktop/bridge";
import type {DesktopBridge} from "@/lib/desktop/bridge";
import Link from "@/components/app-link";
import {SettingsGroup, SettingsRow} from "@/components/settings/settings-ui";
import {SETTINGS_SECTIONS} from "@/lib/settings-sections";
import {useAnalytics} from "@/lib/use-analytics";
import { useMobileLayout } from "@/lib/use-mobile-layout";
import { useNativeMobile } from "@/lib/native-app";
import { forgetThisDeviceOnServer } from "@/lib/push/client";
import { useOptionalRuntimeConfig } from "@/lib/runtime-config-provider";

/**
 * Account → Preferences: the desktop app, in ONE card everywhere (MIN-737).
 *
 * In the app it carries the server and the version: the origin that serves this page is the server, so there is no
 * round trip and no second state to keep in sync with the loaded URL. It also
 * leads back to minddy Cloud from another server and, from the instance this
 * app installed, to its removal (MIN-1297). On the
 * web it carries the download link (MIN-292), which used to sit in the profile
 * card. The card therefore exists in every context, which is what lets it
 * hold a catalog anchor that ⌘K can land on.
 *
 * The download row is FIXED, without a button to dismiss it: this is the
 * place people come back to after dismissing the welcome banner. It stays
 * visible on Windows and Linux, where its label says the app is for macOS.
 */
export function AccountDesktopSection() {
  const ta = useTranslations("Account");
  // `null` until mounting: the bridge and origin exist only in the client.
  // Rendering the card on the first pass would make it flash in browsers.
  const [desktop, setDesktop] = useState<{
    bridge: DesktopBridge;
    origin: string;
  } | null>(null);
  const [checking, setChecking] = useState(false);
  const [leaving, setLeaving] = useState(false);
  // Whether the bridge was looked for: before that, rendering the download
  // row would make it flash inside the app.
  const [mounted, setMounted] = useState(false);
  // The app manages an instance installed on this computer: only it can say.
  const [managesLocal, setManagesLocal] = useState(false);
  const selfHosted = useOptionalRuntimeConfig()?.edition === "self-hosted";
  const { track } = useAnalytics();
  // The mobile app also hides it when the display is wide (iPhone Duo open):
  // a phone has no use for the desktop app, and its download page is the
  // public site, which the app does not show (MIN-907).
  const mobileLayout = useMobileLayout() === true;
  const nativeMobile = useNativeMobile();
  const mobile = mobileLayout || nativeMobile;

  useEffect(() => {
    setMounted(true);
    const bridge = getDesktopBridge();
    if (!bridge) return;
    setDesktop({ bridge, origin: window.location.origin });
    let current = true;
    void bridge.managesLocalInstance?.().then(
      (managed) => current && setManagesLocal(managed),
      () => {}, // An app that cannot answer offers no removal.
    );
    return () => {
      current = false;
    };
  }, []);

  if (!desktop) {
    // A phone has no use for the desktop app's download.
    if (!mounted || mobile) return null;
    return (
      <SettingsGroup
        anchor={SETTINGS_SECTIONS.accountDesktop}
        title={ta("desktopSectionTitle")}
      >
        <SettingsRow
          label={ta("desktopAppLabel")}
          hint={ta("desktopAppHint")}
          control={
            <Button asChild variant="outline" size="sm">
              <Link
                href="/download"
                onClick={() =>
                  track("desktop_install_prompt_clicked", { surface: "settings" })
                }
              >
                <HugeiconsIcon icon={Download01Icon} />
                {ta("desktopAppCta")}
              </Link>
            </Button>
          }
        />
      </SettingsGroup>
    );
  }

  const checkForUpdates = async () => {
    if (!desktop.bridge.checkForUpdates || checking) return;
    setChecking(true);
    try {
      await desktop.bridge.checkForUpdates();
    } finally {
      setChecking(false);
    }
  };

  /**
   * Leaves this server's page. It stops pushing to a computer about to show
   * another one (MIN-1025); coming back reloads its page, which registers the
   * device again.
   */
  const leave = async (go: () => void) => {
    setLeaving(true);
    await forgetThisDeviceOnServer();
    go();
    setLeaving(false);
  };

  return (
    <SettingsGroup
      anchor={SETTINGS_SECTIONS.accountDesktop}
      title={ta("desktopSectionTitle")}
    >
      <SettingsRow
        label={ta("desktopServerLabel")}
        hint={desktop.origin}
        control={
          desktop.bridge.openServerPicker ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={leaving}
              onClick={() => void leave(() => desktop.bridge.openServerPicker?.())}
            >
              {ta("desktopServerChange")}
            </Button>
          ) : undefined
        }
      />
      {selfHosted && desktop.bridge.useCloud && (
        <SettingsRow
          label={ta("desktopCloudLabel")}
          hint={ta("desktopCloudHint")}
          control={
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={leaving}
              onClick={() => void leave(() => desktop.bridge.useCloud?.())}
            >
              {ta("desktopCloudAction")}
            </Button>
          }
        />
      )}
      <SettingsRow
        label={ta("desktopVersionLabel")}
        hint={ta("desktopVersionValue", { version: desktop.bridge.version })}
        control={
          desktop.bridge.checkForUpdates ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={checking}
              onClick={() => void checkForUpdates()}
            >
              {ta(checking ? "desktopUpdateChecking" : "desktopUpdateCheck")}
            </Button>
          ) : undefined
        }
      />
      {managesLocal && desktop.bridge.openLocalRemoval && (
        <SettingsRow
          label={ta("desktopLocalRemoveLabel")}
          hint={ta("desktopLocalRemoveHint")}
          control={
            // The app's own page takes over: it explains and confirms.
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={leaving}
              onClick={() => void leave(() => desktop.bridge.openLocalRemoval?.())}
            >
              {ta("desktopLocalRemoveAction")}
            </Button>
          }
        />
      )}
    </SettingsGroup>
  );
}
