/**
 * The words of the desktop shell's dialogs, in the app's language: recovery
 * (MIN-1179), the removal of the local instance, the reason macOS gives with
 * its password window (MIN-1297) and the command of an agent added to this
 * computer (MIN-1281).
 *
 * These dialogs belong to the main process, which has no next-intl: it reads
 * the `DesktopRecovery` namespace of each catalog directly. The named JSON
 * imports let esbuild keep only that namespace in `desktop/dist/main.js`,
 * whose size `scripts/build-desktop.mjs` caps.
 */
import { DesktopRecovery as de } from "@/messages/de.json";
import { DesktopRecovery as en } from "@/messages/en.json";
import { DesktopRecovery as es } from "@/messages/es.json";
import { DesktopRecovery as fr } from "@/messages/fr.json";
import { DesktopRecovery as it } from "@/messages/it.json";
import { DesktopRecovery as ptBR } from "@/messages/pt-BR.json";
import { supportedLocaleForTag, type Locale } from "@/i18n/config";
import { resolveServerChoiceLocale } from "./server-choice";
import type { WindowStall } from "./window-stall-recovery";

export type DesktopRecoveryMessages = typeof en;

const CATALOG: Record<Locale, DesktopRecoveryMessages> = { en, fr, de, es, it, "pt-BR": ptBR };

/**
 * The language of the window: the interface language the page saved in its
 * `NEXT_LOCALE` cookie, else the first system language minddy supports.
 */
export function desktopRecoveryLocale(
  cookieLocale: string | null | undefined,
  systemLanguages: readonly string[],
): Locale {
  return supportedLocaleForTag(cookieLocale) ?? resolveServerChoiceLocale(systemLanguages);
}

export function desktopRecoveryMessages(locale: Locale): DesktopRecoveryMessages {
  return CATALOG[locale];
}

/** What `dialog.showMessageBox` shows when a window stalls. */
export function stallPromptCopy(reason: WindowStall, messages: DesktopRecoveryMessages) {
  return {
    title: messages.title,
    message: reason === "loading" ? messages.loading : messages.unresponsive,
    detail: messages.detail,
    buttons: [messages.wait, messages.recover],
  };
}

/** What `dialog.showMessageBox` shows when the window could not restart. */
export function restartFailedCopy(messages: DesktopRecoveryMessages) {
  return {
    message: messages.failedMessage,
    detail: messages.failedDetail,
    buttons: [messages.close],
  };
}

/** Why macOS asks for the password, in the system's own window. */
export function dockerPasswordCopy(messages: DesktopRecoveryMessages): string {
  return messages.dockerPasswordPrompt;
}

/** What `dialog.showMessageBox` asks before an agent is added to this computer (MIN-1281): cancel, add it. */
export function addAgentCopy(messages: DesktopRecoveryMessages, name: string, command: string) {
  return {
    message: messages.addAgentMessage.replace("{name}", () => name),
    detail: `${command}\n\n${messages.addAgentDetail}`,
    buttons: [messages.addAgentCancel, messages.addAgentConfirm],
  };
}

/** What `dialog.showMessageBox` asks before the local instance is removed: cancel, keep the data, delete it. */
export function uninstallCopy(messages: DesktopRecoveryMessages) {
  return {
    message: messages.uninstallMessage,
    detail: messages.uninstallDetail,
    buttons: [messages.uninstallCancel, messages.uninstallKeep, messages.uninstallDelete],
  };
}
